import { Router } from "express";
import { db } from "../db/index.js";
import { asyncHandler } from "../middleware/error.js";

export const showsRouter = Router();

const BLOCKED_ROWS = new Set(["D", "E", "F"]);
const ROWS = "ABCDEFGHIJKLMNOPQRST".split("");
const SEATS_PER_ROW = 15;

export function isValidSeat(label) {
  const m = String(label).match(/^([A-T])(\d{1,2})$/);
  if (!m) return false;
  const row = m[1];
  const num = Number(m[2]);
  if (num < 1 || num > SEATS_PER_ROW) return false;
  if (BLOCKED_ROWS.has(row)) return false;
  return true;
}

export function normalizeSeat(label) {
  const m = String(label).trim().toUpperCase().match(/^([A-T])(\d{1,2})$/);
  if (!m) return null;
  return `${m[1]}${Number(m[2])}`;
}

showsRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const shows = db.prepare("SELECT id, label, time, starts_at, active FROM shows WHERE active = 1 ORDER BY rowid ASC").all();
    res.json({ shows });
  })
);

// Returns seat labels that are currently reserved (Paid or Pending)
showsRouter.get(
  "/:id/seats",
  asyncHandler(async (req, res) => {
    const show = db.prepare("SELECT id FROM shows WHERE id = ?").get(req.params.id);
    if (!show) return res.status(404).json({ message: "Show not found." });

    // Release stale pending bookings older than 15 minutes (and their seats)
    const stale = db.prepare(
      `SELECT id FROM bookings
       WHERE show_id = ? AND payment_status = 'Pending'
         AND created_at <= datetime('now', '-15 minutes')`
    ).all(req.params.id);
    if (stale.length > 0) {
      const release = db.transaction(() => {
        const delSeats = db.prepare("DELETE FROM booking_seats WHERE booking_id = ?");
        const mark = db.prepare("UPDATE bookings SET payment_status = 'Failed', updated_at = datetime('now') WHERE id = ?");
        for (const b of stale) { delSeats.run(b.id); mark.run(b.id); }
      });
      release();
    }

    const rows = db.prepare(
      `SELECT bs.seat_label, b.payment_status
       FROM booking_seats bs
       JOIN bookings b ON b.id = bs.booking_id
       WHERE bs.show_id = ? AND b.payment_status IN ('Paid', 'Pending')`
    ).all(req.params.id);

    res.json({
      showId: req.params.id,
      reservedSeats: rows.map((r) => r.seat_label),
      paidSeats: rows.filter((r) => r.payment_status === "Paid").map((r) => r.seat_label),
      pendingSeats: rows.filter((r) => r.payment_status === "Pending").map((r) => r.seat_label),
    });
  })
);

export default showsRouter;
