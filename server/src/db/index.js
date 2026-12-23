import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { env } from "../config/env.js";

const dbPath = path.resolve(process.cwd(), env.databasePath);
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("synchronous = NORMAL");
db.pragma("busy_timeout = 5000");

export function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      roll_number TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      college TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      email TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id TEXT PRIMARY KEY,
      user_type TEXT NOT NULL CHECK (user_type IN ('user', 'admin')),
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      user_agent TEXT,
      ip TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_type, user_id);

    CREATE TABLE IF NOT EXISTS shows (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      time TEXT NOT NULL,
      starts_at TEXT,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      show_id TEXT NOT NULL,
      student_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      payment_status TEXT NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending','Paid','Failed','Refund Requested','Refunded')),
      checked_in INTEGER NOT NULL DEFAULT 0,
      checked_in_at TEXT,
      qr_value TEXT NOT NULL UNIQUE,
      razorpay_order_id TEXT,
      razorpay_payment_id TEXT,
      razorpay_signature TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (show_id) REFERENCES shows(id)
    );
    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_show ON bookings(show_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_order ON bookings(razorpay_order_id);

    CREATE TABLE IF NOT EXISTS booking_seats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id TEXT NOT NULL,
      show_id TEXT NOT NULL,
      seat_label TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
      FOREIGN KEY (show_id) REFERENCES shows(id),
      UNIQUE(show_id, seat_label)
    );
    CREATE INDEX IF NOT EXISTS idx_booking_seats_booking ON booking_seats(booking_id);
  `);

  // Seed shows (idempotent)
  const existing = db.prepare("SELECT COUNT(*) as c FROM shows").get().c;
  if (existing === 0) {
    const insert = db.prepare("INSERT INTO shows (id, label, time, starts_at, active) VALUES (?, ?, ?, ?, 1)");
    const seed = db.transaction(() => {
      insert.run("show-10", "MORNING SHOW", "10:00 AM", null);
      insert.run("show-12", "NOON SHOW", "11:50 AM", null);
      insert.run("show-2", "AFTERNOON SHOW", "1:40 PM", null);
    });
    seed();
  }
}

export function nowIso() {
  return new Date().toISOString();
}
