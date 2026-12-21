import { useState } from "react";
import {
  ArrowLeft,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Smartphone,
  Ticket,
} from "lucide-react";
import "./PaymentScreen.css";

export default function PaymentScreen({
  show,
  seats,
  totalAmount,
  onBack,
  onPaymentSuccess,
}) {
  const [method, setMethod] = useState("UPI");
  const [paid, setPaid] = useState(false);

  return (
    <div className="ar-payment-page">
      <button className="ar-pay-back" onClick={onBack}>
        <ArrowLeft size={18} /> Back to Seats
      </button>

      <div className="ar-payment-card">
        <div className="ar-pay-icon">
          <CreditCard size={28} />
        </div>

        <h2>{paid ? "Payment Successful" : "Payment Details"}</h2>
        <p className="ar-pay-subtitle">
          {paid
            ? "Your demo payment is complete."
            : "Review your booking before continuing."}
        </p>

        <div className="ar-pay-summary">
          <h3><Ticket size={18} /> Booking Summary</h3>

          <div><span>Movie</span><strong>Rangasthalam</strong></div>
          <div><span>Show Time</span><strong>{show.time}</strong></div>
          <div><span>Seats</span><strong>{seats.join(", ")}</strong></div>
          <div><span>Tickets</span><strong>{seats.length}</strong></div>

          <div className="ar-pay-total">
            <span>Total Amount</span>
            <strong>₹{totalAmount}</strong>
          </div>
        </div>

        {!paid ? (
          <>
            <h3>Payment Method</h3>

            <div className="ar-pay-methods">
              {["UPI", "Card"].map((item) => (
                <button
                  key={item}
                  className={method === item ? "ar-method-active" : ""}
                  onClick={() => setMethod(item)}
                >
                  {item === "UPI"
                    ? <Smartphone size={20} />
                    : <CreditCard size={20} />}
                  {item}
                </button>
              ))}
            </div>

            <button
              className="ar-pay-action"
              onClick={() => setPaid(true)}
            >
              Simulate Payment · ₹{totalAmount}
            </button>

            <p className="ar-pay-note">
              <ShieldCheck size={16} />
              Demo only — no money will be charged.
            </p>
          </>
        ) : (
          <button
            className="ar-pay-action"
            onClick={onPaymentSuccess}
          >
            <CheckCircle2 size={20} /> Confirm Booking
          </button>
        )}
      </div>
    </div>
  );
}