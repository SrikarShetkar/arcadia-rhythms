import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../middleware/error.js";
import { requireAuth, requireRole, attachCurrentUser } from "../middleware/auth.js";
import { getRazorpay, verifyRazorpaySignature, verifyRazorpayWebhookSignature } from "../utils/razorpay.js";
import { env } from "../config/env.js";

export const paymentsRouter = Router();

function getBookingById(id) {
  return db.prepare(
    `SELECT b.*, s.time as show_time
     FROM bookings b JOIN shows s ON s.id = b.show_id
     WHERE b.id = ?`
  ).get(id);
}

function shapeBooking(b) {
  const seats = db.prepare("SELECT seat_label FROM booking_seats WHERE booking_id = ? ORDER BY seat_label ASC").all(b.id).map(r => r.seat_label);
  return {
    id: b.id,
    userId: b.user_id,
    showId: b.show_id,
    showTime: b.show_time,
    studentName: b.student_name,
    email: b.email,
    phone: b.phone,
    seats,
    ticketCount: seats.length,
    amount: b.amount,
    currency: b.currency,
    paymentStatus: b.payment_status,
    checkedIn: !!b.checked_in,
    qrValue: b.qr_value,
    razorpayOrderId: b.razorpay_order_id,
    razorpayPaymentId: b.razorpay_payment_id,
    createdAt: b.created_at,
  };
}

const createOrderSchema = z.object({
  body: z.object({
    bookingId: z.string().min(1),
  }),
});

// Create Razorpay order for a pending booking (owner only)
paymentsRouter.post(
  "/create-order",
  requireAuth,
  requireRole("user"),
  attachCurrentUser,
  validate(createOrderSchema),
  asyncHandler(async (req, res) => {
    const { bookingId } = req.validated.body;
    const booking = getBookingById(bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found." });
    if (booking.user_id !== req.currentUser.id) {
      return res.status(403).json({ message: "Access denied." });
    }
    if (booking.payment_status === "Paid") {
      return res.status(400).json({ message: "This booking is already paid." });
    }
    if (booking.payment_status === "Refunded") {
      return res.status(400).json({ message: "This booking has been refunded." });
    }

    // If we already created an order for this booking, reuse it (idempotent)
    if (booking.razorpay_order_id) {
      return res.json({
        keyId: env.razorpayKeyId,
        order: {
          id: booking.razorpay_order_id,
          amount: booking.amount * 100,
          currency: booking.currency,
          receipt: booking.id,
        },
        booking: shapeBooking(booking),
      });
    }

    const razorpay = getRazorpay();

    let order;
    try {
      order = await razorpay.orders.create({
        amount: booking.amount * 100, // paise
        currency: booking.currency || "INR",
        receipt: booking.id,
        notes: {
          bookingId: booking.id,
          showId: booking.show_id,
          userId: booking.user_id,
          email: booking.email,
        },
      });
    } catch (err) {
      const desc = err?.error?.description || err?.message || "Payment gateway error.";
      const gatewayError = new Error(
        `Razorpay could not create the order: ${desc}. Check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.`
      );
      gatewayError.status = 502;
      throw gatewayError;
    }

    db.prepare("UPDATE bookings SET razorpay_order_id = ?, updated_at = datetime('now') WHERE id = ?")
      .run(order.id, booking.id);

    const updated = getBookingById(booking.id);
    res.json({
      keyId: env.razorpayKeyId,
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        receipt: order.receipt,
      },
      booking: shapeBooking(updated),
    });
  })
);

const verifySchema = z.object({
  body: z.object({
    bookingId: z.string().min(1),
    razorpay_order_id: z.string().min(1),
    razorpay_payment_id: z.string().min(1),
    razorpay_signature: z.string().min(1),
  }),
});

// Verify payment signature and mark booking paid
paymentsRouter.post(
  "/verify",
  requireAuth,
  requireRole("user"),
  attachCurrentUser,
  validate(verifySchema),
  asyncHandler(async (req, res) => {
    const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.validated.body;
    const booking = getBookingById(bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found." });
    if (booking.user_id !== req.currentUser.id) {
      return res.status(403).json({ message: "Access denied." });
    }

    if (booking.payment_status === "Paid") {
      return res.json({ message: "Payment already verified.", booking: shapeBooking(booking) });
    }

    if (booking.razorpay_order_id && booking.razorpay_order_id !== razorpay_order_id) {
      return res.status(400).json({ message: "Order ID does not match this booking." });
    }

    const valid = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!valid) {
      db.prepare(
        "UPDATE bookings SET payment_status = 'Failed', updated_at = datetime('now') WHERE id = ? AND payment_status = 'Pending'"
      ).run(booking.id);
      return res.status(400).json({ message: "Payment signature verification failed." });
    }

    // Mark paid. Keep seats reserved.
    db.prepare(
      `UPDATE bookings
       SET payment_status = 'Paid',
           razorpay_order_id = ?,
           razorpay_payment_id = ?,
           razorpay_signature = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(razorpay_order_id, razorpay_payment_id, razorpay_signature, booking.id);

    const updated = getBookingById(booking.id);
    res.json({ message: "Payment verified successfully.", booking: shapeBooking(updated) });
  })
);

// Razorpay webhook (source of truth). Must use raw body for signature verification.
// Mounted specially in index.js with express.raw.
export async function razorpayWebhookHandler(req, res) {
  const signature = req.headers["x-razorpay-signature"];
  const rawBody = req.body; // Buffer (because of express.raw)

  if (!signature || !Buffer.isBuffer(rawBody)) {
    return res.status(400).json({ message: "Invalid webhook request." });
  }

  const valid = verifyRazorpayWebhookSignature(rawBody, signature);
  if (!valid) {
    return res.status(400).json({ message: "Invalid webhook signature." });
  }

  let event;
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return res.status(400).json({ message: "Invalid JSON payload." });
  }

  const eventType = event.event;
  try {
    if (eventType === "payment.captured") {
      const payment = event.payload?.payment?.entity;
      const orderId = payment?.order_id;
      const paymentId = payment?.id;
      if (orderId) {
        db.prepare(
          `UPDATE bookings
           SET payment_status = 'Paid',
               razorpay_payment_id = COALESCE(razorpay_payment_id, ?),
               updated_at = datetime('now')
           WHERE razorpay_order_id = ? AND payment_status != 'Refunded'`
        ).run(paymentId || null, orderId);
      }
    } else if (eventType === "payment.failed") {
      const payment = event.payload?.payment?.entity;
      const orderId = payment?.order_id;
      if (orderId) {
        // Only mark failed if still pending
        const b = db.prepare("SELECT id, payment_status FROM bookings WHERE razorpay_order_id = ?").get(orderId);
        if (b && b.payment_status === "Pending") {
          const tx = db.transaction(() => {
            db.prepare("UPDATE bookings SET payment_status = 'Failed', updated_at = datetime('now') WHERE id = ?").run(b.id);
            db.prepare("DELETE FROM booking_seats WHERE booking_id = ?").run(b.id);
          });
          tx();
        }
      }
    } else if (eventType === "refund.processed") {
      const refund = event.payload?.refund?.entity;
      const paymentId = refund?.payment_id;
      if (paymentId) {
        const b = db.prepare("SELECT id FROM bookings WHERE razorpay_payment_id = ?").get(paymentId);
        if (b) {
          const tx = db.transaction(() => {
            db.prepare("UPDATE bookings SET payment_status = 'Refunded', updated_at = datetime('now') WHERE id = ?").run(b.id);
            db.prepare("DELETE FROM booking_seats WHERE booking_id = ?").run(b.id);
          });
          tx();
        }
      }
    }
  } catch (err) {
    console.error("[webhook] handler error", err);
    // Return 200 to avoid endless retries for app-side bugs; log for investigation.
  }

  // Always acknowledge receipt quickly
  res.json({ received: true });
}

export default paymentsRouter;
