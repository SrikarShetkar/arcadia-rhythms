import { Router } from "express";
import { z } from "zod";
import { nanoid } from "nanoid";
import { db } from "../db/index.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../middleware/error.js";
import { requireAuth, requireRole, attachCurrentUser, optionalAuth } from "../middleware/auth.js";
import { isValidSeat, normalizeSeat } from "./shows.js";

export const bookingsRouter = Router();

const TICKET_PRICE = 70;
const MAX_SEATS = 6;

function shapeBooking(b) {
  const seats = db.prepare("SELECT seat_label FROM booking_seats WHERE booking_id = ? ORDER BY seat_label ASC").all(b.id).map(r => r.seat_label);
  return {
    id: b.id,
    userId: b.user_id,
    showId: b.show_id,
    showTime: b.show_time || b.showTime,
    studentName: b.student_name,
    email: b.email,
    phone: b.phone,
    seats,
    ticketCount: seats.length,
    amount: b.amount,
    currency: b.currency,
    paymentStatus: b.payment_status,
    checkedIn: !!b.checked_in,
    checkedInAt: b.checked_in_at,
    qrValue: b.qr_value,
    razorpayOrderId: b.razorpay_order_id,
    razorpayPaymentId: b.razorpay_payment_id,
    createdAt: b.created_at,
    updatedAt: b.updated_at,
  };
}

function getBookingById(id) {
  return db.prepare(
    `SELECT b.*, s.time as show_time
     FROM bookings b JOIN shows s ON s.id = b.show_id
     WHERE b.id = ?`
  ).get(id);
}

function releaseSeatsForBooking(bookingId) {
  db.prepare("DELETE FROM booking_seats WHERE booking_id = ?").run(bookingId);
}

const createSchema = z.object({
  body: z.object({
    showId: z.string().min(1),
    seats: z.array(z.string().min(2).max(4)).min(1).max(MAX_SEATS),
  }),
});

// Create a pending booking (reserves seats). Auth required (user).
bookingsRouter.post(
  "/",
  requireAuth,
  requireRole("user"),
  attachCurrentUser,
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const { showId, seats } = req.validated.body;
    const user = req.currentUser;

    const show = db.prepare("SELECT * FROM shows WHERE id = ? AND active = 1").get(showId);
    if (!show) return res.status(404).json({ message: "Show not found." });

    // Normalize and validate seats
    const normalized = [];
    const seen = new Set();
    for (const s of seats) {
      const n = normalizeSeat(s);
      if (!n || !isValidSeat(n)) {
        return res.status(400).json({ message: `Invalid seat: ${s}` });
      }
      if (seen.has(n)) return res.status(400).json({ message: `Duplicate seat: ${n}` });
      seen.add(n);
      normalized.push(n);
    }
    normalized.sort();

    // Clean up stale pending bookings for this show (>15 min) before reserving
    const stale = db.prepare(
      `SELECT id FROM bookings WHERE show_id = ? AND payment_status = 'Pending' AND created_at <= datetime('now', '-15 minutes')`
    ).all(showId);

    const bookingId = `AR-${Date.now()}-${nanoid(6).toUpperCase()}`;
    const amount = normalized.length * TICKET_PRICE;

    try {
      const create = db.transaction(() => {
        // release stale
        for (const b of stale) {
          db.prepare("DELETE FROM booking_seats WHERE booking_id = ?").run(b.id);
          db.prepare("UPDATE bookings SET payment_status = 'Failed', updated_at = datetime('now') WHERE id = ?").run(b.id);
        }

        db.prepare(
          `INSERT INTO bookings (id, user_id, show_id, student_name, email, phone, amount, currency, payment_status, qr_value)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'INR', 'Pending', ?)`
        ).run(bookingId, user.id, show.id, user.name, user.email, user.phone, amount, bookingId);

        const insertSeat = db.prepare(
          "INSERT INTO booking_seats (booking_id, show_id, seat_label) VALUES (?, ?, ?)"
        );
        for (const seat of normalized) {
          insertSeat.run(bookingId, show.id, seat);
        }
      });
      create();
    } catch (err) {
      if (err && err.code === "SQLITE_CONSTRAINT_UNIQUE") {
        // find which seats conflict
        const conflicts = db.prepare(
          `SELECT bs.seat_label FROM booking_seats bs
           JOIN bookings b ON b.id = bs.booking_id
           WHERE bs.show_id = ? AND bs.seat_label IN (${normalized.map(() => "?").join(",")})
             AND b.payment_status IN ('Pending','Paid')`
        ).all(showId, ...normalized).map(r => r.seat_label);
        return res.status(409).json({
          message: "Some selected seats were just booked. Please pick different seats.",
          conflicts,
        });
      }
      throw err;
    }

    const booking = getBookingById(bookingId);
    res.status(201).json({ booking: shapeBooking(booking) });
  })
);

// Current user's bookings
bookingsRouter.get(
  "/mine",
  requireAuth,
  requireRole("user"),
  attachCurrentUser,
  asyncHandler(async (req, res) => {
    const rows = db.prepare(
      `SELECT b.*, s.time as show_time FROM bookings b JOIN shows s ON s.id = b.show_id
       WHERE b.user_id = ? ORDER BY b.created_at DESC`
    ).all(req.currentUser.id);
    res.json({ bookings: rows.map(shapeBooking) });
  })
);

// Admin: list all bookings
bookingsRouter.get(
  "/",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const { status, showId } = req.query;
    const conditions = [];
    const params = [];
    if (status) { conditions.push("b.payment_status = ?"); params.push(status); }
    if (showId) { conditions.push("b.show_id = ?"); params.push(showId); }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = db.prepare(
      `SELECT b.*, s.time as show_time FROM bookings b JOIN shows s ON s.id = b.show_id
       ${where} ORDER BY b.created_at DESC LIMIT 500`
    ).all(...params);
    res.json({ bookings: rows.map(shapeBooking) });
  })
);

// Get single booking (owner or admin)
bookingsRouter.get(
  "/:id",
  requireAuth,
  attachCurrentUser,
  asyncHandler(async (req, res) => {
    const b = getBookingById(req.params.id);
    if (!b) return res.status(404).json({ message: "Booking not found." });
    const isOwner = req.auth.type === "user" && b.user_id === req.auth.sub;
    const isAdmin = req.auth.type === "admin";
    if (!isOwner && !isAdmin) return res.status(403).json({ message: "Access denied." });
    res.json({ booking: shapeBooking(b) });
  })
);

// Admin: update status
const statusSchema = z.object({
  body: z.object({
    status: z.enum(["Pending", "Paid", "Failed", "Refund Requested", "Refunded"]),
  }),
});

bookingsRouter.patch(
  "/:id/status",
  requireAuth,
  requireRole("admin"),
  validate(statusSchema),
  asyncHandler(async (req, res) => {
    const b = getBookingById(req.params.id);
    if (!b) return res.status(404).json({ message: "Booking not found." });

    const { status } = req.validated.body;
    const tx = db.transaction(() => {
      db.prepare("UPDATE bookings SET payment_status = ?, updated_at = datetime('now') WHERE id = ?").run(status, b.id);
      // Release seats if failed/refunded so others can book
      if (status === "Failed" || status === "Refunded") {
        releaseSeatsForBooking(b.id);
      }
    });
    tx();

    res.json({ booking: shapeBooking(getBookingById(b.id)) });
  })
);

// Admin: check in
bookingsRouter.post(
  "/:id/check-in",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const b = getBookingById(req.params.id);
    if (!b) return res.status(404).json({ message: "Booking not found." });
    if (b.payment_status !== "Paid") {
      return res.status(400).json({ message: "Payment is not confirmed for this booking." });
    }
    if (b.checked_in) {
      return res.status(409).json({ message: "Ticket already scanned / checked in." });
    }
    db.prepare("UPDATE bookings SET checked_in = 1, checked_in_at = datetime('now'), updated_at = datetime('now') WHERE id = ?")
      .run(b.id);
    const updated = getBookingById(b.id);
    res.json({ message: "Ticket verified successfully.", booking: shapeBooking(updated) });
  })
);

export default bookingsRouter;
