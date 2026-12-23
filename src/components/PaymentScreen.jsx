import { useState } from "react";
import { ArrowLeft, CreditCard, ShieldCheck, CheckCircle2, Smartphone, Ticket } from "lucide-react";
import "./PaymentScreen.css";
import { api } from "../lib/api";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PaymentScreen({
  show,
  booking,
  currentUser,
  onBack,
  onPaymentSuccess,
}) {
  const [method, setMethod] = useState("UPI");
  const [paid, setPaid] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paidBooking, setPaidBooking] = useState(null);

  const amount = booking?.amount ?? 0;
  const seats = booking?.seats ?? [];

  const handlePay = async () => {
    setError("");
    setLoading(true);
    try {
      // 1. Create Razorpay order on server
      const orderData = await api.post("/api/payments/create-order", {
        bookingId: booking.id,
      });

      // 2. Load Razorpay checkout
      const ok = await loadRazorpayScript();
      if (!ok) {
        throw new Error("Could not load Razorpay checkout. Check your internet connection.");
      }

      // 3. Open Razorpay
      const options = {
        key: orderData.keyId,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: "Arcadia Rhythms",
        description: `Rangasthalam - ${show.time} (${seats.join(", ")})`,
        order_id: orderData.order.id,
        prefill: {
          name: currentUser?.name || "",
          email: currentUser?.email || "",
          contact: currentUser?.phone || "",
        },
        notes: {
          bookingId: booking.id,
          showId: show.id,
        },
        theme: {
          color: "#7a2e1a",
        },
        method: {
          upi: method === "UPI",
          card: method === "Card",
          netbanking: true,
          wallet: false,
        },
        handler: async function (response) {
          try {
            setLoading(true);
            const verifyData = await api.post("/api/payments/verify", {
              bookingId: booking.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setPaidBooking(verifyData.booking);
            setPaid(true);
          } catch (err) {
            setError(err.message || "Payment verification failed. If money was deducted, contact support with your booking ID.");
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
            setError("Payment was not completed. You can try again.");
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        setLoading(false);
        setError(resp?.error?.description || "Payment failed. Please try again.");
      });
      rzp.open();
      // loading will be cleared by handler/dismiss/failure
    } catch (err) {
      setError(err.message || "Unable to start payment.");
      setLoading(false);
    }
  };

  return (
    <div className="ar-payment-page">
      <button className="ar-pay-back" onClick={onBack} disabled={loading}>
        <ArrowLeft size={18} /> Back to Seats
      </button>

      <div className="ar-payment-card">
        <div className="ar-pay-icon">
          <CreditCard size={28} />
        </div>

        <h2>{paid ? "Payment Successful" : "Payment Details"}</h2>
        <p className="ar-pay-subtitle">
          {paid
            ? "Your payment is confirmed."
            : "Review your booking before continuing."}
        </p>

        <div className="ar-pay-summary">
          <h3><Ticket size={18} /> Booking Summary</h3>
          <div><span>Booking ID</span><strong style={{ fontSize: "0.85em" }}>{booking.id}</strong></div>
          <div><span>Movie</span><strong>Rangasthalam</strong></div>
          <div><span>Show Time</span><strong>{show.time}</strong></div>
          <div><span>Seats</span><strong>{seats.join(", ")}</strong></div>
          <div><span>Tickets</span><strong>{seats.length}</strong></div>
          <div className="ar-pay-total">
            <span>Total Amount</span>
            <strong>₹{amount}</strong>
          </div>
        </div>

        {error && (
          <div className="form-message" role="alert" style={{ marginTop: 12, marginBottom: 12 }}>
            {error}
          </div>
        )}

        {!paid ? (
          <>
            <h3>Payment Method</h3>
            <div className="ar-pay-methods">
              {["UPI", "Card"].map((item) => (
                <button
                  key={item}
                  className={method === item ? "ar-method-active" : ""}
                  onClick={() => setMethod(item)}
                  type="button"
                >
                  {item === "UPI" ? <Smartphone size={20} /> : <CreditCard size={20} />}
                  {item}
                </button>
              ))}
            </div>

            <button className="ar-pay-action" onClick={handlePay} disabled={loading}>
              {loading ? "Processing..." : `Pay Securely · ₹${amount}`}
            </button>

            <p className="ar-pay-note">
              <ShieldCheck size={16} />
              Secured by Razorpay. Your payment details are never stored on our servers.
            </p>
          </>
        ) : (
          <button className="ar-pay-action" onClick={() => onPaymentSuccess(paidBooking)} disabled={loading}>
            <CheckCircle2 size={20} /> View Your Ticket
          </button>
        )}
      </div>
    </div>
  );
}
