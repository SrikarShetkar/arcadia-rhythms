import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import PaymentScreen from "./PaymentScreen";
import BookingConfetti from "./BookingConfetti";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Check,
  Ticket,
} from "lucide-react";

const ROWS = "ABCDEFGHIJKLMNOPQRST".split("");
const SEATS_PER_ROW = 15;
const MAX_SEATS = 6;
const TICKET_PRICE = 70;
const BLOCKED_ROWS = ["D", "E", "F"];

export default function SeatSelection({
  show,
  onBack,
  studentEmail,
  onBookingCreated,
}) {
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [bookingMessage, setBookingMessage] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [bookingId, setBookingId] = useState("");
  const [showPayment, setShowPayment] = useState(false);
const [paymentCompleted, setPaymentCompleted] = useState(false);
  const demoQrValue = bookingId;

  const totalAmount = selectedSeats.length * TICKET_PRICE;

  const isBlocked = (row) => BLOCKED_ROWS.includes(row);

  const toggleSeat = (seatId, row) => {
    if (isBlocked(row)) return;

    setBookingMessage("");

    setSelectedSeats((previous) => {
      if (previous.includes(seatId)) {
        return previous.filter((seat) => seat !== seatId);
      }

      if (previous.length >= MAX_SEATS) {
        return previous;
      }

      return [...previous, seatId];
    });

    if (selectedSeats.length >= MAX_SEATS && !selectedSeats.includes(seatId)) {
      setBookingMessage("You can select a maximum of 6 seats per booking.");
    }
  };

const handleContinue = () => {
  if (selectedSeats.length === 0) {
    setBookingMessage("Please select at least one seat to continue.");
    return;
  }

  setBookingMessage("");
  setPaymentCompleted(false);
  setShowPayment(true);
};

  const handlePreviewTicket = () => {
  const id =
    bookingId ||
    `AR-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase()}`;

  const booking = {
    id,
    studentName: studentEmail?.split("@")[0] || "Student",
    email: studentEmail || "Not provided",
    showTime: show.time,
    seats: [...selectedSeats],
    ticketCount: selectedSeats.length,
    amount: totalAmount,
    paymentStatus: paymentCompleted ? "Paid" : "Pending",
    checkedIn: false,
    qrValue: id,
    createdAt: new Date().toISOString(),
  };

  onBookingCreated?.(booking);
  setBookingId(id);
  setShowTicket(true);
};

if (showPayment) {
  return (
    <PaymentScreen
      show={show}
      seats={selectedSeats}
      totalAmount={totalAmount}
      onBack={() => {
        setShowPayment(false);
        setPaymentCompleted(false);
      }}
      onPaymentSuccess={() => {
        setPaymentCompleted(true);
        setShowPayment(false);
        setShowConfirmation(true);
      }}
    />
  );
}
    // DIGITAL E-TICKET SCREEN
  if (showTicket) {
    return (
      <section className="digital-ticket-page">\n        <BookingConfetti />
        <div className="digital-ticket-success">
          <div className="success-icon">
            <Check size={30} />
          </div>

          <span className="digital-eyebrow">ARCADIA RHYTHMS</span>
          <h1>Your Ticket Is Ready!</h1>
          <p>
            Keep this ticket ready. Show your QR code at the entrance.
          </p>
        </div>

        <div className="digital-ticket">
          <div className="digital-ticket-header">
            <div>
              <span className="digital-label">MOVIE EXPERIENCE</span>
              <h2>RANGASTHALAM</h2>
            </div>
            <span className="digital-admit">E-TICKET</span>
          </div>

          <div className="digital-ticket-body">
            <div className="digital-qr">
              <QRCodeSVG
                value={demoQrValue}
                size={190}
                level="H"
                includeMargin
              />
              <span>SCAN AT THE ENTRANCE</span>
            </div>

            <div className="digital-ticket-details">
              <div>
                <span>SHOW TIME</span>
                <strong>{show.time}</strong>
              </div>

              <div>
                <span>YOUR SEATS</span>
                <strong>{selectedSeats.join(", ")}</strong>
              </div>

              <div>
                <span>NUMBER OF TICKETS</span>
                <strong>{selectedSeats.length}</strong>
              </div>

              <div>
                <span>AMOUNT</span>
                <strong>₹{totalAmount}</strong>
              </div>
            </div>
          </div>

          <div className="digital-ticket-footer">
            <span>TEAM ARCADIA</span>
            <span>THANK YOU FOR BOOKING!</span>
          </div>
        </div>

        <div className="digital-ticket-note">
          <Ticket size={18} />
          <p>
            Keep your QR code safe. Each valid booking QR code will be
            verified by the admin at the entrance.
          </p>
        </div>

        <button
          className="back-button"
          onClick={() => setShowTicket(false)}
        >
          <ArrowLeft size={17} />
          Back to booking confirmation
        </button>

        <p className="demo-ticket-note">
          Frontend preview only — payment verification and live QR
          validation will be connected to the backend.
        </p>
      </section>
    );
  }

  // CONFIRMATION SCREEN
  if (showConfirmation) {
    return (
      <section className="confirmation-page">
        <div className="confirmation-heading">
          <span>ARCADIA RHYTHMS PRESENTS</span>
          <h1>Your Cinema Ticket</h1>
          <p>Your seats are ready for confirmation!</p>
        </div>

        <div className="retro-ticket">
          <div className="ticket-top">
            <span className="ticket-brand">✦ ARCADIA RHYTHMS ✦</span>
            <span className="ticket-admit">ADMIT ONE</span>
          </div>

          <div className="ticket-main">
            <p className="ticket-small">YOU ARE WATCHING</p>
            <h2>RANGASTHALAM</h2>
            <p className="ticket-tagline">
              A STORY. A VILLAGE. A LEGEND.
            </p>

            <div className="ticket-divider" />

            <div className="ticket-details">
              <div>
                <span>MOVIE</span>
                <strong>Rangasthalam</strong>
              </div>

              <div>
                <span>SHOW TIME</span>
                <strong>{show.time}</strong>
              </div>

              <div>
                <span>SEATS</span>
                <strong>{selectedSeats.join(", ")}</strong>
              </div>

              <div>
                <span>TICKETS</span>
                <strong>{selectedSeats.length}</strong>
              </div>

              <div>
                <span>PRICE PER TICKET</span>
                <strong>₹70</strong>
              </div>
            </div>

            <div className="ticket-total">
              <span>TOTAL AMOUNT</span>
              <strong>₹{totalAmount}</strong>
            </div>
          </div>

          <div className="ticket-bottom">
            <span>TEAM ARCADIA</span>
            <span>THANK YOU FOR JOINING US!</span>
          </div>
        </div>

        <div className="confirmation-actions">
          <button
            className="back-button"
            onClick={() => {
              setShowConfirmation(false);
              setPaymentCompleted(false);
              setBookingId("");
              setBookingMessage("");
            }}
          >
            <ArrowLeft size={17} /> Edit Seats
          </button>

          <button
            className="primary-button"
            onClick={handlePreviewTicket}
          >
            Preview E-Ticket <ArrowRight size={17} />
          </button>
        </div>

        {bookingMessage && (
          <div className="form-message" role="status">
            {bookingMessage}
          </div>
        )}
      </section>
    );
  }

  // SEAT SELECTION SCREEN
  return (
    <section className="seat-page">
      <div className="seat-topline">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={16} />
          Back to shows
        </button>

        <div className="selected-show-info">
          <strong>Rangasthalam</strong>
          <span>
            <Clock
              size={13}
              style={{
                display: "inline",
                verticalAlign: "middle",
                marginRight: 5,
              }}
            />
            {show.time}
          </span>
        </div>
      </div>

      <div className="seat-heading">
        <h1>Select Your Seats</h1>
        <p>Choose up to 6 seats for your screening.</p>
      </div>

      <div className="seat-map-card">
        <div className="screen-area">
          <div className="screen" />
          <span className="screen-label">SCREEN THIS WAY</span>
        </div>

        <div className="seat-legend">
          <div className="legend-item">
            <span className="legend-seat" />
            Available
          </div>

          <div className="legend-item">
            <span className="legend-seat selected" />
            Selected
          </div>

          <div className="legend-item">
            <span className="legend-seat unavailable" />
            Unavailable
          </div>
        </div>

        <div className="seat-grid">
          {ROWS.map((row) => (
            <div className="seat-row" key={row}>
              <span className="row-label">{row}</span>

              {Array.from({ length: SEATS_PER_ROW }, (_, index) => {
                const seatNumber = index + 1;
                const seatId = `${row}${seatNumber}`;
                const blocked = isBlocked(row);
                const selected = selectedSeats.includes(seatId);

                return (
                  <button
                    key={seatId}
                    type="button"
                    className={[
                      "seat",
                      selected ? "selected" : "",
                      blocked ? "unavailable" : "",
                      seatNumber === 6 || seatNumber === 11
                        ? "aisle-gap"
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    disabled={blocked}
                    aria-label={
                      blocked
                        ? `Seat ${seatId} unavailable`
                        : `Seat ${seatId}${selected ? " selected" : ""}`
                    }
                    onClick={() => toggleSeat(seatId, row)}
                  >
                    {blocked ? (
                      "×"
                    ) : selected ? (
                     <img
  src="/rhythms-logo.jpeg"
  alt="Arcadia Rhythms"
  className="selected-seat-logo"
/>
                    ) : (
                      seatNumber
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="seat-summary">
          <div className="summary-details">
            <h3>
              <Ticket
                size={17}
                style={{
                  display: "inline",
                  verticalAlign: "middle",
                  marginRight: 7,
                }}
              />
              Booking Summary
            </h3>

            <p>
              Show: Rangasthalam · {show.time}
              <br />
              Selected seats:{" "}
              {selectedSeats.length > 0
                ? selectedSeats.join(", ")
                : "None selected"}
              <br />
              Ticket price: ₹{TICKET_PRICE} × {selectedSeats.length}
            </p>

            <div className="total-amount">
              <span>Total Amount</span>
              <strong>₹{totalAmount}</strong>
            </div>
          </div>

          <div className="summary-action">
            <button
              className="primary-button"
              onClick={handleContinue}
            >
              Continue <ArrowRight size={17} />
            </button>
          </div>
        </div>

        {bookingMessage && (
          <div
            className="form-message"
            role="status"
            style={{ marginTop: 16 }}
          >
            {bookingMessage}
          </div>
        )}

        <p className="seat-limit-note">
          Maximum 6 seats per booking · Rows D, E and F are unavailable.
        </p>
      </div>
    </section>
  );
}
