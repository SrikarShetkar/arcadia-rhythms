import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { nanoid } from "nanoid";
import { db } from "../db/index.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../middleware/error.js";
import { requireAuth, requireRole, attachCurrentUser } from "../middleware/auth.js";
import { signAccessToken, createRefreshToken, setAuthCookies, clearAuthCookies, revokeRefreshToken } from "../utils/tokens.js";
import { env } from "../config/env.js";

export const adminRouter = Router();

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128)
  .regex(/[A-Za-z]/, "Password must contain a letter.")
  .regex(/[0-9]/, "Password must contain a number.");

function safeAdmin(a) {
  return {
    id: a.id,
    name: a.name,
    username: a.username,
    email: a.email,
    role: a.role,
    createdAt: a.created_at,
  };
}

function issueAdminSession(res, req, admin) {
  const accessToken = signAccessToken({ sub: admin.id, type: "admin", role: admin.role });
  const { token: refreshToken, expiresAt } = createRefreshToken({
    userType: "admin",
    userId: admin.id,
    userAgent: req.headers["user-agent"],
    ip: req.ip,
  });
  setAuthCookies(res, { accessToken, refreshToken, refreshExpiresAt: expiresAt });
}

const loginSchema = z.object({
  body: z.object({
    username: z.string().trim().min(1).max(80),
    password: z.string().min(1).max(128),
  }),
});

adminRouter.post(
  "/login",
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { username, password } = req.validated.body;
    const admin = db.prepare("SELECT * FROM admins WHERE username = ?").get(username);

    const dummyHash = "$2a$12$K8qjT2YQm0bQz7gZ6mYl0u9mZpQnS6v1e5bFQy7mVwJqf8Hk8rY2S";
    const ok = await bcrypt.compare(password, admin ? admin.password_hash : dummyHash);
    if (!admin || !ok) {
      return res.status(401).json({ message: "Invalid admin username or password." });
    }

    issueAdminSession(res, req, admin);
    res.json({ message: "Logged in.", admin: safeAdmin(admin) });
  })
);

adminRouter.post(
  "/logout",
  asyncHandler(async (req, res) => {
    const token = req.cookies?.arcadia_refresh;
    if (token) revokeRefreshToken(token);
    clearAuthCookies(res);
    res.json({ message: "Logged out." });
  })
);

adminRouter.get(
  "/me",
  requireAuth,
  requireRole("admin"),
  attachCurrentUser,
  (req, res) => {
    res.json({ admin: safeAdmin(req.currentAdmin) });
  }
);

adminRouter.get(
  "/admins",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (_req, res) => {
    const admins = db.prepare("SELECT id, name, username, email, role, created_at FROM admins ORDER BY created_at ASC").all();
    res.json({ admins: admins.map(safeAdmin) });
  })
);

const createAdminSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(80),
    username: z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9._-]+$/, "Username can contain letters, numbers, dot, underscore, hyphen."),
    password: passwordSchema,
    email: z.string().trim().email().max(120).optional().or(z.literal("")),
  }),
});

adminRouter.post(
  "/admins",
  requireAuth,
  requireRole("admin"),
  validate(createAdminSchema),
  asyncHandler(async (req, res) => {
    const { name, username, password, email } = req.validated.body;
    const exists = db.prepare("SELECT id FROM admins WHERE username = ?").get(username);
    if (exists) return res.status(409).json({ message: "This username already exists." });

    const id = `adm_${nanoid(16)}`;
    const passwordHash = await bcrypt.hash(password, 12);
    db.prepare(
      "INSERT INTO admins (id, name, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?, 'admin')"
    ).run(id, name, username, email || null, passwordHash);

    const admin = db.prepare("SELECT * FROM admins WHERE id = ?").get(id);
    res.status(201).json({ message: "Admin account created successfully.", admin: safeAdmin(admin) });
  })
);

const forgotSchema = z.object({
  body: z.object({ email: z.string().trim().email().transform((v) => v.toLowerCase()) }),
});

adminRouter.post(
  "/forgot-password",
  validate(forgotSchema),
  asyncHandler(async (req, res) => {
    console.info(`[admin-password-reset] requested for ${req.validated.body.email} (no-op stub)`);
    res.json({ message: "If this email is registered, password recovery instructions will be sent." });
  })
);

// Bootstrap helper called from server start
export async function bootstrapAdmin() {
  const count = db.prepare("SELECT COUNT(*) as c FROM admins").get().c;
  if (count > 0) return;
  const { name, username, password, email } = env.bootstrapAdmin;
  const passwordHash = await bcrypt.hash(password, 12);
  const id = `adm_${nanoid(16)}`;
  db.prepare(
    "INSERT INTO admins (id, name, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?, 'admin')"
  ).run(id, name, username, email || null, passwordHash);
  console.log(`[bootstrap] Created initial admin '${username}'. Change BOOTSTRAP_ADMIN_PASSWORD in production.`);
}

export default adminRouter;
