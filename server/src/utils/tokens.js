import jwt from "jsonwebtoken";
import crypto from "crypto";
import { env, isProd } from "../config/env.js";
import { db } from "../db/index.js";
import { nanoid } from "nanoid";

export function signAccessToken(payload) {
  return jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtAccessSecret);
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function parseDurationToMs(str) {
  // supports s, m, h, d
  const m = String(str).match(/^(\d+)([smhd])$/);
  if (!m) return 7 * 24 * 60 * 60 * 1000;
  const n = Number(m[1]);
  const unit = m[2];
  const mult = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[unit];
  return n * mult;
}

export function createRefreshToken({ userType, userId, userAgent, ip }) {
  const token = nanoid(64);
  const tokenHash = hashToken(token);
  const id = nanoid(16);
  const expiresAt = new Date(Date.now() + parseDurationToMs(env.jwtRefreshExpiresIn)).toISOString();
  db.prepare(
    `INSERT INTO refresh_tokens (id, user_type, user_id, token_hash, expires_at, user_agent, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, userType, userId, tokenHash, expiresAt, userAgent || null, ip || null);
  return { token, expiresAt };
}

export function rotateRefreshToken(oldToken, meta) {
  const oldHash = hashToken(oldToken);
  const row = db.prepare(
    `SELECT * FROM refresh_tokens WHERE token_hash = ? AND revoked_at IS NULL`
  ).get(oldHash);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare("UPDATE refresh_tokens SET revoked_at = datetime('now') WHERE id = ?").run(row.id);
    return null;
  }
  // revoke old and issue new
  const tx = db.transaction(() => {
    db.prepare("UPDATE refresh_tokens SET revoked_at = datetime('now') WHERE id = ?").run(row.id);
    return createRefreshToken({
      userType: row.user_type,
      userId: row.user_id,
      userAgent: meta.userAgent,
      ip: meta.ip,
    });
  });
  const next = tx();
  return { userType: row.user_type, userId: row.user_id, refreshToken: next.token, refreshExpiresAt: next.expiresAt };
}

export function revokeRefreshToken(token) {
  const tokenHash = hashToken(token);
  db.prepare("UPDATE refresh_tokens SET revoked_at = datetime('now') WHERE token_hash = ? AND revoked_at IS NULL").run(tokenHash);
}

export function revokeAllUserRefreshTokens(userType, userId) {
  db.prepare("UPDATE refresh_tokens SET revoked_at = datetime('now') WHERE user_type = ? AND user_id = ? AND revoked_at IS NULL")
    .run(userType, userId);
}

export function setAuthCookies(res, { accessToken, refreshToken, refreshExpiresAt }) {
  const base = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "strict" : "lax",
    path: "/",
  };
  res.cookie("arcadia_access", accessToken, {
    ...base,
    maxAge: parseDurationToMs(env.jwtAccessExpiresIn),
  });
  res.cookie("arcadia_refresh", refreshToken, {
    ...base,
    // limit refresh cookie to auth paths for slightly tighter scope
    path: "/api/auth",
    maxAge: parseDurationToMs(env.jwtRefreshExpiresIn),
    expires: refreshExpiresAt ? new Date(refreshExpiresAt) : undefined,
  });
}

export function clearAuthCookies(res) {
  const base = { httpOnly: true, secure: isProd, sameSite: isProd ? "strict" : "lax" };
  res.clearCookie("arcadia_access", { ...base, path: "/" });
  res.clearCookie("arcadia_refresh", { ...base, path: "/api/auth" });
}
