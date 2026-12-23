import { verifyAccessToken } from "../utils/tokens.js";
import { db } from "../db/index.js";

function getToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) return header.slice(7);
  if (req.cookies && req.cookies.arcadia_access) return req.cookies.arcadia_access;
  return null;
}

export function requireAuth(req, res, next) {
  try {
    const token = getToken(req);
    if (!token) {
      res.setHeader("X-Auth-Required", "1");
      return res.status(401).json({ message: "Authentication required." });
    }
    const payload = verifyAccessToken(token);
    req.auth = payload; // { sub, type, role? }
    next();
  } catch {
    res.setHeader("X-Auth-Required", "1");
    return res.status(401).json({ message: "Invalid or expired session." });
  }
}

export function requireRole(type) {
  return (req, res, next) => {
    if (!req.auth) return res.status(401).json({ message: "Authentication required." });
    if (req.auth.type !== type) {
      return res.status(403).json({ message: "You do not have permission to perform this action." });
    }
    next();
  };
}

export function optionalAuth(req, _res, next) {
  try {
    const token = getToken(req);
    if (token) req.auth = verifyAccessToken(token);
  } catch {
    // ignore invalid token for optional auth
  }
  next();
}

// Attach current user/admin record (sanitized)
export function attachCurrentUser(req, res, next) {
  if (!req.auth) return res.status(401).json({ message: "Authentication required." });
  if (req.auth.type === "user") {
    const user = db.prepare(
      "SELECT id, name, roll_number, email, phone, college, created_at FROM users WHERE id = ?"
    ).get(req.auth.sub);
    if (!user) return res.status(401).json({ message: "Account not found." });
    req.currentUser = user;
    return next();
  }
  if (req.auth.type === "admin") {
    const admin = db.prepare(
      "SELECT id, name, username, email, role, created_at FROM admins WHERE id = ?"
    ).get(req.auth.sub);
    if (!admin) return res.status(401).json({ message: "Admin account not found." });
    req.currentAdmin = admin;
    return next();
  }
  return res.status(401).json({ message: "Invalid session." });
}
