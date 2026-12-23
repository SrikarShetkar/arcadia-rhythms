import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { nanoid } from "nanoid";
import { db } from "../db/index.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../middleware/error.js";
import { requireAuth, attachCurrentUser, requireRole, optionalAuth } from "../middleware/auth.js";
import {
  signAccessToken,
  createRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  setAuthCookies,
  clearAuthCookies,
} from "../utils/tokens.js";
import { env } from "../config/env.js";

export const authRouter = Router();

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128)
  .regex(/[A-Za-z]/, "Password must contain a letter.")
  .regex(/[0-9]/, "Password must contain a number.");

const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(80),
    rollNumber: z.string().trim().min(2).max(40),
    email: z.string().trim().email().max(120).transform((v) => v.toLowerCase()),
    phone: z.string().trim().regex(/^[0-9+\-\s]{8,15}$/, "Invalid phone number."),
    college: z.string().trim().min(2).max(120),
    password: passwordSchema,
    confirmPassword: z.string(),
  }).refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  }),
});

function safeUser(u) {
  return {
    id: u.id,
    name: u.name,
    rollNumber: u.roll_number,
    email: u.email,
    phone: u.phone,
    college: u.college,
    createdAt: u.created_at,
  };
}

function issueSession(res, req, { type, userId, role }) {
  const accessToken = signAccessToken({ sub: userId, type, role });
  const { token: refreshToken, expiresAt } = createRefreshToken({
    userType: type,
    userId,
    userAgent: req.headers["user-agent"],
    ip: req.ip,
  });
  setAuthCookies(res, { accessToken, refreshToken, refreshExpiresAt: expiresAt });
  return { accessToken };
}

authRouter.post(
  "/register",
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, rollNumber, email, phone, college, password } = req.validated.body;

    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const id = `usr_${nanoid(16)}`;

    db.prepare(
      `INSERT INTO users (id, name, roll_number, email, phone, college, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, name, rollNumber, email, phone, college, passwordHash);

    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    issueSession(res, req, { type: "user", userId: id });

    res.status(201).json({
      message: "Account created successfully.",
      user: safeUser(user),
    });
  })
);

const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email().transform((v) => v.toLowerCase()),
    password: z.string().min(1).max(128),
  }),
});

authRouter.post(
  "/login",
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.validated.body;
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);

    // Constant-time-ish behavior: always run bcrypt compare even if user missing
    const dummyHash = "$2a$12$K8qjT2YQm0bQz7gZ6mYl0u9mZpQnS6v1e5bFQy7mVwJqf8Hk8rY2S";
    const ok = await bcrypt.compare(password, user ? user.password_hash : dummyHash);

    if (!user || !ok) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    issueSession(res, req, { type: "user", userId: user.id });
    res.json({ message: "Logged in successfully.", user: safeUser(user) });
  })
);

authRouter.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const token = req.cookies?.arcadia_refresh;
    if (!token) return res.status(401).json({ message: "Session expired." });

    const rotated = rotateRefreshToken(token, {
      userAgent: req.headers["user-agent"],
      ip: req.ip,
    });
    if (!rotated) {
      clearAuthCookies(res);
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }

    // Load role if admin
    let role = undefined;
    if (rotated.userType === "admin") {
      const a = db.prepare("SELECT role FROM admins WHERE id = ?").get(rotated.userId);
      role = a?.role;
    }

    const accessToken = signAccessToken({ sub: rotated.userId, type: rotated.userType, role });
    setAuthCookies(res, {
      accessToken,
      refreshToken: rotated.refreshToken,
      refreshExpiresAt: rotated.refreshExpiresAt,
    });

    res.json({ message: "Session refreshed." });
  })
);

authRouter.post(
  "/logout",
  asyncHandler(async (req, res) => {
    const token = req.cookies?.arcadia_refresh;
    if (token) revokeRefreshToken(token);
    clearAuthCookies(res);
    res.json({ message: "Logged out." });
  })
);

// Non-erroring session probe for frontend boot (avoids noisy 401/403 on load)
authRouter.get(
  "/session",
  optionalAuth,
  (req, res) => {
    if (!req.auth) return res.json({ authenticated: false, type: null });
    if (req.auth.type === "admin") {
      const admin = db.prepare(
        "SELECT id, name, username, email, role, created_at FROM admins WHERE id = ?"
      ).get(req.auth.sub);
      if (admin) {
        return res.json({
          authenticated: true,
          type: "admin",
          admin: { id: admin.id, name: admin.name, username: admin.username, email: admin.email, role: admin.role, createdAt: admin.created_at },
        });
      }
    }
    if (req.auth.type === "user") {
      const user = db.prepare(
        "SELECT id, name, roll_number, email, phone, college, created_at FROM users WHERE id = ?"
      ).get(req.auth.sub);
      if (user) return res.json({ authenticated: true, type: "user", user: safeUser(user) });
    }
    return res.json({ authenticated: false, type: null });
  }
);

authRouter.get(
  "/me",
  requireAuth,
  requireRole("user"),
  attachCurrentUser,
  (req, res) => {
    res.json({ user: safeUser(req.currentUser) });
  }
);

const forgotSchema = z.object({
  body: z.object({
    email: z.string().trim().email().transform((v) => v.toLowerCase()),
  }),
});

// Safe stub: never reveal whether email exists. Real implementation would send a tokenized email.
authRouter.post(
  "/forgot-password",
  validate(forgotSchema),
  asyncHandler(async (req, res) => {
    const { email } = req.validated.body;
    // We intentionally do nothing that reveals account existence.
    // In production, generate a one-time token, store its hash with expiry, and email a reset link.
    // Hook point: enqueue email job here.
    console.info(`[password-reset] requested for ${email} (no-op stub)`);
    res.json({
      message: "If an account exists for that email, password reset instructions will be sent.",
    });
  })
);

export default authRouter;
