
import { useState, useEffect } from "react";
import AdminDashboard from "./components/AdminDashboard";
import CinemaBackground from "./components/CinemaBackground";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
  Phone,
  Hash,
  GraduationCap,
  Ticket,
  ShieldCheck,
  KeyRound,
  Clock,
} from "lucide-react";
import SeatSelection from "./components/SeatSelection";

const initialForm = {
  name: "",
  rollNumber: "",
  email: "",
  phone: "",
  college: "",
  password: "",
  confirmPassword: "",
};

const shows = [
  { id: "show-10", time: "10:00 AM", label: "MORNING SHOW" },
  { id: "show-12", time: "11:50 AM", label: "NOON SHOW" },
  { id: "show-2", time: "1:40 PM", label: "AFTERNOON SHOW" },
];

function App() {
  const [screen, setScreen] = useState("login");
  const [activeTab, setActiveTab] = useState("user");
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminRecoveryEmail, setAdminRecoveryEmail] = useState("");
  const [message, setMessage] = useState("");
  const [selectedShow, setSelectedShow] = useState(null);
const [adminAccounts, setAdminAccounts] = useState(() => {
  const savedAdmins = localStorage.getItem("arcadia_admin_accounts");
  return savedAdmins ? JSON.parse(savedAdmins) : [];
});
const [loggedInAdmin, setLoggedInAdmin] = useState(null);

const [bookings, setBookings] = useState(() => {
  try {
    return JSON.parse(
      localStorage.getItem("arcadia_bookings")
    ) || [];
  } catch {
    return [];
  }
});

const handleNewBooking = (booking) => {
  setBookings((previous) => {
    const exists = previous.some((item) => item.id === booking.id);

    return exists
      ? previous.map((item) =>
          item.id === booking.id ? booking : item
        )
      : [...previous, booking];
  });
};

const updateBookingStatus = (id, status) => {
  setBookings((previous) =>
    previous.map((booking) =>
      booking.id === id
        ? { ...booking, paymentStatus: status }
        : booking
    )
  );
};

const checkInBooking = (id) => {
  const booking = bookings.find((item) => item.id === id);

  if (!booking) {
    return { success: false, message: "Booking not found." };
  }

  if (booking.paymentStatus !== "Paid") {
    return { success: false, message: "Payment is not confirmed." };
  }

  if (booking.checkedIn) {
    return { success: false, message: "Ticket already scanned." };
  }

  setBookings((previous) =>
    previous.map((item) =>
      item.id === id ? { ...item, checkedIn: true } : item
    )
  );

  return { success: true };
};

useEffect(() => {
  localStorage.setItem(
    "arcadia_bookings",
    JSON.stringify(bookings)
  );
}, [bookings]);

useEffect(() => {
  localStorage.setItem(
    "arcadia_admin_accounts",
    JSON.stringify(adminAccounts)
  );
}, [adminAccounts]);

useEffect(() => {
  localStorage.setItem(
    "arcadia_bookings",
    JSON.stringify(bookings)
  );
}, [bookings]);




  const updateForm = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const goTo = (nextScreen) => {
    setMessage("");
    setShowPassword(false);
    setScreen(nextScreen);
  };

  const handleRegister = (event) => {
    event.preventDefault();

    if (form.password.length < 6) {
      setMessage("Your password must contain at least 6 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setMessage("Your passwords do not match.");
      return;
    }

    setMessage(
      "Your registration form is ready. Account creation will be enabled after backend integration."
    );
  };

  const handleUserLogin = (event) => {
    event.preventDefault();

    // Frontend demonstration only. Real authentication comes with the backend.
    setMessage("");
    setScreen("shows");
  };

const handleAdminLogin = (event) => {
  event.preventDefault();

  // First admin account: frontend demonstration setup.
  if (adminAccounts.length === 0) {
    const firstAdmin = {
      name: adminUsername,
      username: adminUsername,
      password: adminPassword,
    };

    setAdminAccounts([firstAdmin]);
    setLoggedInAdmin(firstAdmin);
    setMessage("");
    setScreen("adminDashboard");
    return;
  }

  const matchedAdmin = adminAccounts.find(
    (account) =>
      account.username === adminUsername &&
      account.password === adminPassword
  );

  if (!matchedAdmin) {
    setMessage("Invalid admin username or password.");
    return;
  }

  setLoggedInAdmin(matchedAdmin);
  setMessage("");
  setScreen("adminDashboard");
};

const handleAddAdmin = (newAdmin) => {
  const usernameExists = adminAccounts.some(
    (account) =>
      account.username.toLowerCase() ===
      newAdmin.username.toLowerCase()
  );

  if (usernameExists) {
    return {
      success: false,
      message: "This username already exists.",
    };
  }

  setAdminAccounts((previous) => [...previous, newAdmin]);

  return { success: true };
};

  const handleForgotPassword = (event) => {
    event.preventDefault();

    if (!loginEmail.trim()) {
      setMessage("Please enter your registered email address first.");
      return;
    }

    setMessage(
      "Password reset will be enabled after connecting the email and backend services."
    );
  };

  const handleAdminForgotPassword = (event) => {
  event.preventDefault();

  if (!adminRecoveryEmail.trim()) {
    setMessage("Please enter your registered admin recovery email.");
    return;
  }

  setMessage(
    "If this email is registered with the admin account, password recovery instructions will be sent after backend integration."
  );
};

  const openShow = (show) => {
    setSelectedShow(show);
    setMessage("");
    setScreen("seats");
  };

  const backToShows = () => {
    setMessage("");
    setScreen("shows");
  };

  const inputClass = "retro-input";

  return (
  <main className="app-shell cinema-shell">
    <CinemaBackground />

    <header className="topbar">
        <div className="brand">
          <a
            href="/"
            className="brand-logo"
            onClick={(event) => {
              event.preventDefault();
              goTo("login");
            }}
          >
            <img
              src="/rhythms-logo.jpeg"
              alt="GRIET RHYTHMS"
              className="brand-logo-image"
            />
          </a>

          <div className="brand-copy">
            <span className="brand-name">ARCADIA RHYTHMS</span>
            <span className="brand-tagline">THE CINEMA EXPERIENCE</span>
          </div>
        </div>

        <div className="header-note">
          Stories worth remembering
        </div>
      </header>

      {screen === "login" && (
        <section className="auth-layout">
          
<aside className="intro-panel">
  <div className="intro-stamp">A SPECIAL SCREENING</div>

  <div className="intro-content">
    <p className="eyebrow">ARCADIA RHYTHMS PRESENTS</p>

    <h1>
      THE MAGIC
      <br />
      OF THE
      <br />
      <span>BIG SCREEN.</span>
    </h1>

    <p className="intro-description">
      One auditorium. Three shows. Countless memories.
      Be part of a cinematic celebration with Rangasthalam.
    </p>

    <div className="ticket-decoration">
      <div className="ticket-icon">
        <Ticket size={29} />
      </div>

      <div className="ticket-copy">
        <strong>YOUR STORY STARTS HERE</strong>
        <span>Reserve your place in the audience.</span>
      </div>

      <ArrowRight size={22} />
    </div>
  </div>

  <div className="intro-bottom">
    <span>RETRO SOUL</span>
    <span className="intro-star">✳</span>
    <span>CINEMA MAGIC</span>
    <span className="intro-star">✳</span>
    <span>GOOD MEMORIES</span>
  </div>
</aside>


          <section className="auth-panel">
            <div className="auth-card">
              <div className="auth-tabs">
                <button
                  className={activeTab === "user" ? "active active-user" : ""}
                  onClick={() => {
                    setActiveTab("user");
                    setMessage("");
                  }}
                >
                  <UserRound size={17} /> User
                </button>

                <button
                  className={activeTab === "admin" ? "active active-admin" : ""}
                  onClick={() => {
                    setActiveTab("admin");
                    setMessage("");
                  }}
                >
                  <ShieldCheck size={17} /> Admin
                </button>
              </div>

              {activeTab === "user" ? (
                <div className="form-content">
                  <div className="form-heading">
                    <h2>Welcome back</h2>
                    <p>Sign in to continue your cinema experience.</p>
                  </div>

                  <form onSubmit={handleUserLogin}>
                    <div className="form-group">
                      <label htmlFor="login-email">Email address</label>
                      <div className="input-wrap">
                        <Mail />
                        <input
                          id="login-email"
                          className={inputClass}
                          type="email"
                          placeholder="you@example.com"
                          value={loginEmail}
                          onChange={(event) =>
                            setLoginEmail(event.target.value)
                          }
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="login-password">Password</label>
                      <div className="input-wrap">
                        <LockKeyhole />
                        <input
                          id="login-password"
                          className={inputClass}
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter your password"
                          value={loginPassword}
                          onChange={(event) =>
                            setLoginPassword(event.target.value)
                          }
                          required
                        />
                        <button
                          type="button"
                          aria-label="Toggle password visibility"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>

                    <div className="forgot-row">
                      <button
                        type="button"
                        onClick={() => goTo("forgot")}
                      >
                        Forgot password?
                      </button>
                    </div>

                    <button className="primary-button" type="submit">
                      Login <ArrowRight size={18} />
                    </button>
                  </form>

                  <div className="form-bottom">
                    Don't have an account?
                    <button onClick={() => goTo("register")}>
                      Register here
                    </button>
                  </div>
                </div>
              ) : (
                <div className="form-content">
                  <div className="form-heading">
                    <h2>Admin login</h2>
                    <p>Sign in to manage the screening experience.</p>
                  </div>

                  <form onSubmit={handleAdminLogin}>
                    <div className="form-group">
                      <label htmlFor="admin-username">Admin username</label>
                      <div className="input-wrap">
                        <UserRound />
                        <input
                          id="admin-username"
                          className={inputClass}
                          type="text"
                          placeholder="Enter admin username"
                          value={adminUsername}
                          onChange={(event) =>
                            setAdminUsername(event.target.value)
                          }
                          required
                        />
                      </div>
                    </div>
                    

                    <div className="form-group">
                      <label htmlFor="admin-password">Password</label>
                      <div className="input-wrap">
                        <LockKeyhole />
                        <input
                          id="admin-password"
                          className={inputClass}
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter admin password"
                          value={adminPassword}
                          onChange={(event) =>
                            setAdminPassword(event.target.value)
                          }
                          required
                        />
                        <button
                          type="button"
                          aria-label="Toggle password visibility"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>

                    <div className="forgot-row">
  <button
    type="button"
    onClick={() => {
      setMessage("");
      setAdminRecoveryEmail("");
      goTo("adminForgot");
    }}
  >
    Forgot admin password?
  </button>
</div>

                    <button className="primary-button" type="submit">
                      Login as Admin <ShieldCheck size={18} />
                    </button>
                  </form>

                  <div className="form-bottom">
                    <button
                      onClick={() => {
                        setActiveTab("user");
                        setMessage("");
                      }}
                    >
                      <ArrowLeft size={14} /> Back to user login
                    </button>
                  </div>
                </div>
              )}

              {message && (
                <div className="form-message" role="status">
                  {message}
                </div>
              )}
            </div>
          </section>
        </section>
      )}

      {screen === "register" && (
        <section className="auth-layout">
          <aside className="intro-panel">
            <div className="intro-eyebrow">JOIN THE AUDIENCE</div>
            <h1>
              YOUR NEXT
              <br />
              <span>MEMORY</span>
              <br />
              STARTS HERE.
            </h1>
            <p>
              Create your account and get ready for the Rangasthalam
              screening experience.
            </p>
            <div className="intro-decoration" />
          </aside>

          <section className="auth-panel">
            <div className="auth-card">
              <div className="form-content">
                <button
                  className="back-button"
                  onClick={() => goTo("login")}
                >
                  <ArrowLeft size={17} /> Back to login
                </button>

                <div className="form-heading">
                  <h2>Create account</h2>
                  <p>A few details and you're ready for the show.</p>
                </div>

                <form onSubmit={handleRegister}>
                  <div className="form-group">
                    <label htmlFor="full-name">Full name</label>
                    <div className="input-wrap">
                      <UserRound />
                      <input
                        id="full-name"
                        className={inputClass}
                        placeholder="Your name"
                        value={form.name}
                        onChange={(event) =>
                          updateForm("name", event.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="roll-number">Roll number</label>
                    <div className="input-wrap">
                      <Hash />
                      <input
                        id="roll-number"
                        className={inputClass}
                        placeholder="Roll number"
                        value={form.rollNumber}
                        onChange={(event) =>
                          updateForm("rollNumber", event.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="register-email">Email address</label>
                    <div className="input-wrap">
                      <Mail />
                      <input
                        id="register-email"
                        className={inputClass}
                        type="email"
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={(event) =>
                          updateForm("email", event.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="phone">Phone number</label>
                    <div className="input-wrap">
                      <Phone />
                      <input
                        id="phone"
                        className={inputClass}
                        type="tel"
                        placeholder="Phone number"
                        value={form.phone}
                        onChange={(event) =>
                          updateForm("phone", event.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="college">College</label>
                    <div className="input-wrap">
                      <GraduationCap />
                      <input
                        id="college"
                        className={inputClass}
                        placeholder="College name"
                        value={form.college}
                        onChange={(event) =>
                          updateForm("college", event.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="register-password">Password</label>
                    <div className="input-wrap">
                      <LockKeyhole />
                      <input
                        id="register-password"
                        className={inputClass}
                        type={showPassword ? "text" : "password"}
                        placeholder="Minimum 6 characters"
                        value={form.password}
                        onChange={(event) =>
                          updateForm("password", event.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="confirm-password">Confirm password</label>
                    <div className="input-wrap">
                      <KeyRound />
                      <input
                        id="confirm-password"
                        className={inputClass}
                        type={showPassword ? "text" : "password"}
                        placeholder="Repeat password"
                        value={form.confirmPassword}
                        onChange={(event) =>
                          updateForm("confirmPassword", event.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  <button className="primary-button" type="submit">
                    Create account <ArrowRight size={18} />
                  </button>
                </form>

                {message && <div className="form-message">{message}</div>}

                <div className="form-bottom">
                  Already have an account?
                  <button onClick={() => goTo("login")}>
                    Login here
                  </button>
                </div>
              </div>
            </div>
          </section>
        </section>
      )}

      {screen === "forgot" && (
        <section className="auth-layout">
          <aside className="intro-panel">
            <div className="intro-eyebrow">ACCOUNT RECOVERY</div>
            <h1>
              LET'S GET
              <br />
              YOU BACK
              <br />
              <span>IN.</span>
            </h1>
            <p>
              Enter your registered email address to begin the
              password recovery process.
            </p>
            <div className="intro-decoration" />
          </aside>

          <section className="auth-panel">
            <div className="auth-card">
              <div className="form-content">
                <button
                  className="back-button"
                  onClick={() => goTo("login")}
                >
                  <ArrowLeft size={17} /> Back to login
                </button>

                <div className="form-heading">
                  <h2>Forgot password?</h2>
                  <p>
                    Enter your registered email address. Password
                    reset will be enabled after backend integration.
                  </p>
                </div>

                <form onSubmit={handleForgotPassword}>
                  <div className="form-group">
                    <label htmlFor="forgot-email">Email address</label>
                    <div className="input-wrap">
                      <Mail />
                      <input
                        id="forgot-email"
                        className={inputClass}
                        type="email"
                        placeholder="you@example.com"
                        value={loginEmail}
                        onChange={(event) =>
                          setLoginEmail(event.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  <button className="primary-button" type="submit">
                    Continue <ArrowRight size={18} />
                  </button>
                </form>

                {message && <div className="form-message">{message}</div>}
              </div>
            </div>
          </section>
        </section>
      )}


{screen === "adminForgot" && (
  <section className="auth-layout">
    <aside className="intro-panel">
      <div className="intro-stamp">ADMIN ACCOUNT RECOVERY</div>

      <div className="intro-content">
        <p className="eyebrow">ARCADIA RHYTHMS</p>
        <h1>
          YOUR
          <br />
          CONTROL
          <br />
          <span>ROOM.</span>
        </h1>
        <p className="intro-description">
          Recover your administrator account securely
          to continue managing the screening.
        </p>
      </div>
    </aside>

    <section className="auth-panel">
      <div className="auth-card">
        <div className="form-content">
          <button
            className="back-button"
            onClick={() => {
              setActiveTab("admin");
              goTo("login");
            }}
          >
            <ArrowLeft size={17} /> Back to admin login
          </button>

          <div className="form-heading">
            <h2>Forgot password?</h2>
            <p>
              Enter the recovery email registered with
              your administrator account.
            </p>
          </div>

          <form onSubmit={handleAdminForgotPassword}>
            <div className="form-group">
              <label htmlFor="admin-recovery-email">
                Admin recovery email
              </label>

              <div className="input-wrap">
                <Mail />
                <input
                  id="admin-recovery-email"
                  className="retro-input"
                  type="email"
                  placeholder="Admin registered email"
                  value={adminRecoveryEmail}
                  onChange={(event) =>
                    setAdminRecoveryEmail(event.target.value)
                  }
                  required
                />
              </div>
            </div>

            <button className="primary-button" type="submit">
              Recover admin account <ArrowRight size={18} />
            </button>
          </form>

          {message && (
            <div className="form-message" role="status">
              {message}
            </div>
          )}
        </div>
      </div>
    </section>
  </section>
)}


      
{screen === "shows" && (
  <section className="festival-page">

    <div className="festival-heading">
      <div className="festival-kicker">
        <span>✦</span> ARCADIA RHYTHMS PRESENTS <span>✦</span>
      </div>

      <div className="festival-rule">
        <span />
        <span className="festival-diamond">✦</span>
        <span />
      </div>

      <h1>
        THE CINEMA
        <span>CELEBRATION</span>
      </h1>

      <p className="festival-subtitle">
        An unforgettable big-screen experience awaits.
      </p>

      <div className="festival-edition">
        <span>★</span> THE RANGASTHALAM SPECIAL SCREENING <span>★</span>
      </div>
    </div>

    <div className="festival-banner">
      <div className="banner-side">EST. ARCADIA</div>
      <div className="banner-main">
        <span>ONE FILM · THREE SHOWS · ENDLESS MEMORIES</span>
        <strong>PICTURE ABHI BAAKI HAI!</strong>
      </div>
      <div className="banner-side">CINEMA CLUB</div>
    </div>

    <div className="festival-show-grid">
      {shows.map((show, index) => (
        <article
          className={`festival-card festival-card-${index + 1}`}
          key={show.id}
        >
          <div className="festival-poster">

            <div className="poster-ornament poster-ornament-top">
              ✦ ✧ ✦ ✧ ✦
            </div>

            <div className="poster-corner poster-corner-tl" />
            <div className="poster-corner poster-corner-tr" />
            <div className="poster-corner poster-corner-bl" />
            <div className="poster-corner poster-corner-br" />

            <div className="poster-number">
              SHOW 0{index + 1}
            </div>

            <div className="poster-sunburst">
              <span>✦</span>
            </div>

            <div className="poster-center">
              <span className="poster-presents">
                ARCADIA RHYTHMS
              </span>

              <div className="poster-small-rule">
                ━━━━━ ✦ ━━━━━
              </div>

              <h2>RANGASTHALAM </h2>

              <span className="poster-show-label">
                {show.label}
              </span>

              <div className="poster-small-rule">
                ━━━━━ ✦ ━━━━━
              </div>

              <span className="poster-tagline">
                A STORY. A LEGEND.
              </span>
            </div>

            <div className="poster-ornament poster-ornament-bottom">
              ✦ ✧ ✦ ✧ ✦
            </div>

            <div className="poster-side-text">
              A GRAND CINEMATIC EXPERIENCE
            </div>
          </div>

          <div className="festival-card-info">
            <div className="card-show-number">
              <span>SCREENING 0{index + 1}</span>
              <span className="card-star">✳</span>
            </div>

            <h3>Rangasthalam</h3>

            <p className="card-description">
              Join us for a special cinematic celebration.
            </p>

            <div className="card-time-row">
              <div className="time-icon">
                <Clock size={17} />
              </div>

              <div>
                <span>SHOWTIME</span>
                <strong>{show.time}</strong>
              </div>
            </div>

            <button
              className="festival-book-button"
              onClick={() => openShow(show)}
            >
              <Ticket size={19} />
              <span>RESERVE YOUR SEAT</span>
              <ArrowRight size={18} />
            </button>

            <div className="card-bottom-note">
              <span>ARCADIA RHYTHMS</span>
              <span>✦</span>
              <span>TEAM ARCADIA</span>
            </div>
          </div>
        </article>
      ))}
    </div>

    <div className="festival-closing">
      <span>✦</span>
      <p>THE MAGIC OF CINEMA. THE JOY OF TOGETHERNESS.</p>
      <span>✦</span>
    </div>

  </section>
)}


{screen === "seats" && selectedShow && (
  <SeatSelection
    key={selectedShow.id}
    show={selectedShow}
    studentEmail={loginEmail}
    onBookingCreated={handleNewBooking}
    onBack={backToShows}
  />
)}
{screen === "adminDashboard" && (
  <AdminDashboard
    admin={loggedInAdmin}
    adminAccounts={adminAccounts}
    onAddAdmin={handleAddAdmin}
    bookings={bookings}
    onUpdateBookingStatus={updateBookingStatus}
    onCheckInBooking={checkInBooking}
    onLogout={() => {
      setLoggedInAdmin(null);
      setAdminUsername("");
      setAdminPassword("");
      setActiveTab("admin");
      goTo("login");
    }}
  />
)}


      <footer className="site-footer">
        <span>© 2026 ARCADIA RHYTHMS</span>
        <span>Made for the love of cinema</span>
        <strong>TEAM ARCADIA ✳</strong>
      </footer>
    </main>
  );
}

export default App;
