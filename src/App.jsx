import { useState, useEffect, useCallback } from "react";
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
import { api } from "./lib/api";

const initialForm = {
  name: "",
  rollNumber: "",
  email: "",
  phone: "",
  college: "",
  password: "",
  confirmPassword: "",
};

const fallbackShows = [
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
  const [messageType, setMessageType] = useState("info");
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(true);
  const [selectedShow, setSelectedShow] = useState(null);

  const [currentUser, setCurrentUser] = useState(null);
  const [loggedInAdmin, setLoggedInAdmin] = useState(null);
  const [adminAccounts, setAdminAccounts] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [shows, setShows] = useState(fallbackShows);

  const showMsg = (msg, type = "info") => {
    setMessage(msg);
    setMessageType(type);
  };

  const loadShows = useCallback(async () => {
    try {
      const data = await api.get("/api/shows");
      if (data?.shows?.length) setShows(data.shows);
    } catch {
      // keep fallback shows
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    try {
      const [adminsRes, bookingsRes] = await Promise.all([
        api.get("/api/admin/admins"),
        api.get("/api/bookings"),
      ]);
      setAdminAccounts(adminsRes.admins || []);
      setBookings((bookingsRes.bookings || []).map(normalizeBooking));
    } catch (err) {
      console.error("Failed to load admin data", err);
    }
  }, []);

  const refreshBookings = useCallback(async () => {
    if (loggedInAdmin) {
      try {
        const res = await api.get("/api/bookings");
        setBookings((res.bookings || []).map(normalizeBooking));
      } catch (err) {
        console.error("Failed to refresh bookings", err);
      }
    }
  }, [loggedInAdmin]);

  // Restore sessions on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadShows();
      } catch { /* ignore */ }

      // Single non-erroring session probe (no 401/403 console noise on boot)
      try {
        const session = await api.get("/api/auth/session");
        if (cancelled || !session?.authenticated) return;

        if (session.type === "admin" && session.admin) {
          setLoggedInAdmin(session.admin);
          setActiveTab("admin");
          setScreen("adminDashboard");
          const [adminsRes, bookingsRes] = await Promise.all([
            api.get("/api/admin/admins"),
            api.get("/api/bookings"),
          ]);
          if (!cancelled) {
            setAdminAccounts(adminsRes.admins || []);
            setBookings((bookingsRes.bookings || []).map(normalizeBooking));
          }
          return;
        }

        if (session.type === "user" && session.user) {
          setCurrentUser(session.user);
          setLoginEmail(session.user.email || "");
          setScreen("shows");
        }
      } catch { /* no session */ }
    })().finally(() => { if (!cancelled) setBooting(false); });
    return () => { cancelled = true; };
  }, [loadShows]);

  function normalizeBooking(b) {
    // Ensure frontend fields match what AdminDashboard expects
    return {
      ...b,
      studentName: b.studentName || b.student_name || "Student",
      showTime: b.showTime || b.show_time || "",
      seats: Array.isArray(b.seats) ? b.seats : [],
      ticketCount: b.ticketCount ?? (b.seats?.length || 0),
      amount: b.amount ?? 0,
      paymentStatus: b.paymentStatus || b.payment_status || "Pending",
      checkedIn: !!b.checkedIn || !!b.checked_in,
    };
  }

  const updateForm = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const goTo = (nextScreen) => {
    setMessage("");
    setShowPassword(false);
    setScreen(nextScreen);
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setMessage("");
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      showMsg("Password must be at least 8 characters and include a letter and a number.", "error");
      return;
    }
    if (form.password !== form.confirmPassword) {
      showMsg("Your passwords do not match.", "error");
      return;
    }
    setLoading(true);
    try {
      const data = await api.post("/api/auth/register", form);
      setCurrentUser(data.user);
      setLoginEmail(data.user.email || "");
      setForm(initialForm);
      showMsg("Account created! You're logged in.", "success");
      setScreen("shows");
    } catch (err) {
      showMsg(err.message || "Registration failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleUserLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const data = await api.post("/api/auth/login", {
        email: loginEmail,
        password: loginPassword,
      });
      setCurrentUser(data.user);
      setLoginEmail(data.user.email || "");
      setLoginPassword("");
      setScreen("shows");
    } catch (err) {
      showMsg(err.message || "Login failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const data = await api.post("/api/admin/login", {
        username: adminUsername,
        password: adminPassword,
      });
      setLoggedInAdmin(data.admin);
      setAdminPassword("");
      await loadAdminData();
      setScreen("adminDashboard");
    } catch (err) {
      showMsg(err.message || "Admin login failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAddAdmin = async (newAdmin) => {
    try {
      const data = await api.post("/api/admin/admins", newAdmin);
      setAdminAccounts((prev) => [...prev, data.admin]);
      return { success: true, message: data.message };
    } catch (err) {
      return { success: false, message: err.message || "Unable to create admin." };
    }
  };

  const handleForgotPassword = async (event) => {
    event.preventDefault();
    if (!loginEmail.trim()) {
      showMsg("Please enter your registered email address first.", "error");
      return;
    }
    setLoading(true);
    try {
      const data = await api.post("/api/auth/forgot-password", { email: loginEmail });
      showMsg(data.message, "success");
    } catch (err) {
      showMsg(err.message || "Something went wrong.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAdminForgotPassword = async (event) => {
    event.preventDefault();
    if (!adminRecoveryEmail.trim()) {
      showMsg("Please enter your registered admin recovery email.", "error");
      return;
    }
    setLoading(true);
    try {
      const data = await api.post("/api/admin/forgot-password", { email: adminRecoveryEmail });
      showMsg(data.message, "success");
    } catch (err) {
      showMsg(err.message || "Something went wrong.", "error");
    } finally {
      setLoading(false);
    }
  };

  const openShow = (show) => {
    if (!currentUser) {
      showMsg("Please log in to reserve seats.", "error");
      goTo("login");
      return;
    }
    setSelectedShow(show);
    setMessage("");
    setScreen("seats");
  };

  const backToShows = () => {
    setMessage("");
    setScreen("shows");
    refreshBookings();
  };

  const handleBookingCreated = (booking) => {
    // Refresh admin/user booking state as needed
    if (loggedInAdmin) refreshBookings();
    // also keep local copy for immediate UI if needed
    setBookings((prev) => {
      const exists = prev.some((b) => b.id === booking.id);
      const norm = normalizeBooking(booking);
      return exists ? prev.map((b) => (b.id === booking.id ? norm : b)) : [...prev, norm];
    });
  };

  const updateBookingStatus = async (id, status) => {
    try {
      const data = await api.patch(`/api/bookings/${id}/status`, { status });
      const norm = normalizeBooking(data.booking);
      setBookings((prev) => prev.map((b) => (b.id === id ? norm : b)));
      return { success: true };
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  const checkInBooking = async (id) => {
    try {
      const data = await api.post(`/api/bookings/${id}/check-in`, {});
      const norm = normalizeBooking(data.booking);
      setBookings((prev) => prev.map((b) => (b.id === id ? norm : b)));
      return { success: true, message: data.message };
    } catch (err) {
      return { success: false, message: err.message || "Check-in failed." };
    }
  };

  const handleUserLogout = async () => {
    try { await api.post("/api/auth/logout", {}); } catch { /* ignore */ }
    setCurrentUser(null);
    setLoginPassword("");
    goTo("login");
  };

  const handleAdminLogout = async () => {
    try { await api.post("/api/admin/logout", {}); } catch { /* ignore */ }
    setLoggedInAdmin(null);
    setAdminUsername("");
    setAdminPassword("");
    setActiveTab("admin");
    goTo("login");
  };

  const inputClass = "retro-input";

  if (booting) {
    return (
      <main className="app-shell cinema-shell">
        <CinemaBackground />
        <div style={{ minHeight: "60vh", display: "grid", placeItems: "center", color: "#f5e6c8" }}>
          <p>Loading Arcadia Rhythms...</p>
        </div>
      </main>
    );
  }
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
              goTo(currentUser ? "shows" : "login");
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

        <div className="header-note" style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          {currentUser && screen !== "adminDashboard" && (
            <>
              <span style={{ opacity: 0.85 }}>Hi, {currentUser.name?.split(" ")[0] || "there"}</span>
              <button className="back-button" style={{ padding: "6px 10px" }} onClick={handleUserLogout}>
                Logout
              </button>
            </>
          )}
          {!currentUser && <span>Stories worth remembering</span>}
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
                  onClick={() => { setActiveTab("user"); setMessage(""); }}
                >
                  <UserRound size={17} /> User
                </button>
                <button
                  className={activeTab === "admin" ? "active active-admin" : ""}
                  onClick={() => { setActiveTab("admin"); setMessage(""); }}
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
                          onChange={(e) => setLoginEmail(e.target.value)}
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
                          onChange={(e) => setLoginPassword(e.target.value)}
                          required
                        />
                        <button type="button" aria-label="Toggle password visibility" onClick={() => setShowPassword(!showPassword)}>
                          {showPassword ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>

                    <div className="forgot-row">
                      <button type="button" onClick={() => goTo("forgot")}>Forgot password?</button>
                    </div>

                    <button className="primary-button" type="submit" disabled={loading}>
                      {loading ? "Signing in..." : "Login"} <ArrowRight size={18} />
                    </button>
                  </form>

                  <div className="form-bottom">
                    Don't have an account?
                    <button onClick={() => goTo("register")}>Register here</button>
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
                          onChange={(e) => setAdminUsername(e.target.value)}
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
                          onChange={(e) => setAdminPassword(e.target.value)}
                          required
                        />
                        <button type="button" aria-label="Toggle password visibility" onClick={() => setShowPassword(!showPassword)}>
                          {showPassword ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>

                    <div className="forgot-row">
                      <button type="button" onClick={() => { setMessage(""); setAdminRecoveryEmail(""); goTo("adminForgot"); }}>
                        Forgot admin password?
                      </button>
                    </div>

                    <button className="primary-button" type="submit" disabled={loading}>
                      {loading ? "Signing in..." : "Login as Admin"} <ShieldCheck size={18} />
                    </button>
                  </form>

                  <div className="form-bottom">
                    <button onClick={() => { setActiveTab("user"); setMessage(""); }}>
                      <ArrowLeft size={14} /> Back to user login
                    </button>
                  </div>
                </div>
              )}

              {message && (
                <div className="form-message" role="status" style={messageType === "error" ? { borderColor: "#c0392b" } : undefined}>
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
            <p>Create your account and get ready for the Rangasthalam screening experience.</p>
            <div className="intro-decoration" />
          </aside>

          <section className="auth-panel">
            <div className="auth-card">
              <div className="form-content">
                <button className="back-button" onClick={() => goTo("login")}>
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
                      <input id="full-name" className={inputClass} placeholder="Your name" value={form.name} onChange={(e) => updateForm("name", e.target.value)} required />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="roll-number">Roll number</label>
                    <div className="input-wrap">
                      <Hash />
                      <input id="roll-number" className={inputClass} placeholder="Roll number" value={form.rollNumber} onChange={(e) => updateForm("rollNumber", e.target.value)} required />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="register-email">Email address</label>
                    <div className="input-wrap">
                      <Mail />
                      <input id="register-email" className={inputClass} type="email" placeholder="you@example.com" value={form.email} onChange={(e) => updateForm("email", e.target.value)} required />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="phone">Phone number</label>
                    <div className="input-wrap">
                      <Phone />
                      <input id="phone" className={inputClass} type="tel" placeholder="Phone number" value={form.phone} onChange={(e) => updateForm("phone", e.target.value)} required />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="college">College</label>
                    <div className="input-wrap">
                      <GraduationCap />
                      <input id="college" className={inputClass} placeholder="College name" value={form.college} onChange={(e) => updateForm("college", e.target.value)} required />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="register-password">Password</label>
                    <div className="input-wrap">
                      <LockKeyhole />
                      <input id="register-password" className={inputClass} type={showPassword ? "text" : "password"} placeholder="Minimum 8 characters (letter + number)" value={form.password} onChange={(e) => updateForm("password", e.target.value)} required />
                      <button type="button" aria-label="Toggle password visibility" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff /> : <Eye />}
                      </button>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="confirm-password">Confirm password</label>
                    <div className="input-wrap">
                      <KeyRound />
                      <input id="confirm-password" className={inputClass} type={showPassword ? "text" : "password"} placeholder="Repeat password" value={form.confirmPassword} onChange={(e) => updateForm("confirmPassword", e.target.value)} required />
                    </div>
                  </div>

                  <button className="primary-button" type="submit" disabled={loading}>
                    {loading ? "Creating account..." : "Create account"} <ArrowRight size={18} />
                  </button>
                </form>

                {message && <div className="form-message">{message}</div>}

                <div className="form-bottom">
                  Already have an account?
                  <button onClick={() => goTo("login")}>Login here</button>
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
            <p>Enter your registered email address to begin the password recovery process.</p>
            <div className="intro-decoration" />
          </aside>

          <section className="auth-panel">
            <div className="auth-card">
              <div className="form-content">
                <button className="back-button" onClick={() => goTo("login")}>
                  <ArrowLeft size={17} /> Back to login
                </button>

                <div className="form-heading">
                  <h2>Forgot password?</h2>
                  <p>Enter your registered email address and we'll send reset instructions if an account exists.</p>
                </div>

                <form onSubmit={handleForgotPassword}>
                  <div className="form-group">
                    <label htmlFor="forgot-email">Email address</label>
                    <div className="input-wrap">
                      <Mail />
                      <input id="forgot-email" className={inputClass} type="email" placeholder="you@example.com" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required />
                    </div>
                  </div>

                  <button className="primary-button" type="submit" disabled={loading}>
                    {loading ? "Sending..." : "Continue"} <ArrowRight size={18} />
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
                Recover your administrator account securely to continue managing the screening.
              </p>
            </div>
          </aside>

          <section className="auth-panel">
            <div className="auth-card">
              <div className="form-content">
                <button className="back-button" onClick={() => { setActiveTab("admin"); goTo("login"); }}>
                  <ArrowLeft size={17} /> Back to admin login
                </button>

                <div className="form-heading">
                  <h2>Forgot password?</h2>
                  <p>Enter the recovery email registered with your administrator account.</p>
                </div>

                <form onSubmit={handleAdminForgotPassword}>
                  <div className="form-group">
                    <label htmlFor="admin-recovery-email">Admin recovery email</label>
                    <div className="input-wrap">
                      <Mail />
                      <input id="admin-recovery-email" className="retro-input" type="email" placeholder="Admin registered email" value={adminRecoveryEmail} onChange={(e) => setAdminRecoveryEmail(e.target.value)} required />
                    </div>
                  </div>

                  <button className="primary-button" type="submit" disabled={loading}>
                    {loading ? "Sending..." : "Recover admin account"} <ArrowRight size={18} />
                  </button>
                </form>

                {message && <div className="form-message" role="status">{message}</div>}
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

            <p className="festival-subtitle">An unforgettable big-screen experience awaits.</p>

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
              <article className={`festival-card festival-card-${index + 1}`} key={show.id}>
                <div className="festival-poster">
                  <div className="poster-ornament poster-ornament-top">✦ ✧ ✦ ✧ ✦</div>
                  <div className="poster-corner poster-corner-tl" />
                  <div className="poster-corner poster-corner-tr" />
                  <div className="poster-corner poster-corner-bl" />
                  <div className="poster-corner poster-corner-br" />
                  <div className="poster-number">SHOW 0{index + 1}</div>
                  <div className="poster-sunburst"><span>✦</span></div>
                  <div className="poster-center">
                    <span className="poster-presents">ARCADIA RHYTHMS</span>
                    <div className="poster-small-rule">━━━━━ ✦ ━━━━━</div>
                    <h2>RANGASTHALAM </h2>
                    <span className="poster-show-label">{show.label}</span>
                    <div className="poster-small-rule">━━━━━ ✦ ━━━━━</div>
                    <span className="poster-tagline">A STORY. A LEGEND.</span>
                  </div>
                  <div className="poster-ornament poster-ornament-bottom">✦ ✧ ✦ ✧ ✦</div>
                  <div className="poster-side-text">A GRAND CINEMATIC EXPERIENCE</div>
                </div>

                <div className="festival-card-info">
                  <div className="card-show-number">
                    <span>SCREENING 0{index + 1}</span>
                    <span className="card-star">✳</span>
                  </div>

                  <h3>Rangasthalam</h3>
                  <p className="card-description">Join us for a special cinematic celebration.</p>

                  <div className="card-time-row">
                    <div className="time-icon"><Clock size={17} /></div>
                    <div>
                      <span>SHOWTIME</span>
                      <strong>{show.time}</strong>
                    </div>
                  </div>

                  <button className="festival-book-button" onClick={() => openShow(show)}>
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

      {screen === "seats" && selectedShow && currentUser && (
        <SeatSelection
          key={selectedShow.id}
          show={selectedShow}
          currentUser={currentUser}
          onBookingCreated={handleBookingCreated}
          onBack={backToShows}
        />
      )}

      {screen === "adminDashboard" && loggedInAdmin && (
        <AdminDashboard
          admin={loggedInAdmin}
          adminAccounts={adminAccounts}
          onAddAdmin={handleAddAdmin}
          bookings={bookings}
          onUpdateBookingStatus={updateBookingStatus}
          onCheckInBooking={checkInBooking}
          onRefresh={loadAdminData}
          onLogout={handleAdminLogout}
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
