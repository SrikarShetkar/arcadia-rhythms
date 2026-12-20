
import { useState } from "react";
import {
  LayoutDashboard,
  UserPlus,
  Ticket,
  QrCode,
  RefreshCcw,
  Clock3,
  LogOut,
  Search,
  ShieldCheck,
  Users,
  IndianRupee,
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
  UserRound,
  LockKeyhole,
} from "lucide-react";
import "./AdminDashboard.css";

const menuItems = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "register", label: "Register Admin", icon: UserPlus },
  { id: "tickets", label: "Tickets Booked", icon: Ticket },
  { id: "scanner", label: "QR Scanner", icon: QrCode },
  { id: "refunds", label: "Refunds", icon: RefreshCcw },
  { id: "pending", label: "Pending Payments", icon: Clock3 },
];

export default function AdminDashboard({
  onLogout,
  admin,
  adminAccounts = [],
  onAddAdmin,
  bookings = [],
  onUpdateBookingStatus,
  onCheckInBooking,
}) {
  const [activePage, setActivePage] = useState("overview");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedShow, setSelectedShow] = useState("All Shows");
  const [qrValue, setQrValue] = useState("");
  const [scanMessage, setScanMessage] = useState("");

  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminUsername, setNewAdminUsername] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [adminMessage, setAdminMessage] = useState("");
  const [adminMessageType, setAdminMessageType] = useState("success");

  const pageTitles = {
    overview: "Dashboard Overview",
    register: "Register Admin",
    tickets: "Tickets Booked",
    scanner: "Ticket QR Scanner",
    refunds: "Refund Management",
    pending: "Pending Payments",
  };

  const changePage = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
    setSearch("");
    setScanMessage("");
    setAdminMessage("");
  };

const handleAddAdmin = (event) => {
  event.preventDefault();

  const newAdmin = {
    name: newAdminName.trim(),
    username: newAdminUsername.trim(),
    password: newAdminPassword,
  };

  if (!newAdmin.name || !newAdmin.username || !newAdmin.password) {
    setAdminMessage("Please fill in all fields.");
    setAdminMessageType("error");
    return;
  }

  const result = onAddAdmin?.(newAdmin);

  if (!result?.success) {
    setAdminMessage(result?.message || "Unable to create admin.");
    setAdminMessageType("error");
    return;
  }

  setAdminMessage("Admin account created successfully!");
  setAdminMessageType("success");
  setNewAdminName("");
  setNewAdminUsername("");
  setNewAdminPassword("");
};

const handleScan = (event) => {
  event.preventDefault();

  const value = qrValue.trim();

  const booking = bookings.find(
    (item) => item.id === value || item.qrValue === value
  );

  if (!booking) {
    setScanMessage("Booking not found.");
    return;
  }

  const result = onCheckInBooking?.(booking.id);

  setScanMessage(
    result?.success
      ? `Ticket verified! Seats: ${booking.seats?.join(", ")}`
      : result?.message || "Ticket verification failed."
  );
};


  const filteredBookings = bookings.filter((booking) => {
  const matchesShow =
    selectedShow === "All Shows" ||
    booking.showTime === selectedShow;

  const searchTerm = search.toLowerCase();

  const matchesSearch =
    !searchTerm ||
    booking.studentName?.toLowerCase().includes(searchTerm) ||
    booking.email?.toLowerCase().includes(searchTerm) ||
    booking.id?.toLowerCase().includes(searchTerm) ||
    booking.seats?.join(", ").toLowerCase().includes(searchTerm);

  return matchesShow && matchesSearch;
});

const paidBookings = filteredBookings.filter(
  (booking) => booking.paymentStatus === "Paid"
);

const pendingBookings = filteredBookings.filter(
  (booking) => booking.paymentStatus === "Pending"
);

const refundBookings = filteredBookings.filter(
  (booking) =>
    booking.paymentStatus === "Refund Requested" ||
    booking.paymentStatus === "Refunded"
);
  const renderContent = () => {
    switch (activePage) {
      case "overview":
        return (
          <>
            <div className="admin-welcome">
              <div>
                <span className="admin-eyebrow">ARCADIA RHYTHMS / CONTROL ROOM</span>
                <h2>Welcome back, {admin?.name || admin?.username || "Admin"}!</h2>
                <p>Manage your Rangasthalam screening from one place.</p>
              </div>
              <div className="admin-date">
                <ShieldCheck size={19} />
                Admin Control Panel.
              </div>
            </div>

            <div className="admin-stat-grid">
              <StatCard icon={Ticket} label="Tickets Booked" value="—" note="Booking data not connected" />
              <StatCard icon={Users} label="Registered Students" value="—" note="Student database not connected" />
              <StatCard icon={IndianRupee} label="Payments Received" value="—" note="Payment data not connected" />
              <StatCard icon={Clock3} label="Pending Payments" value="—" note="Payment data not connected" />
            </div>

            <div className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <h3>Screening Schedule</h3>
                  <p>Rangasthalam — today's shows</p>
                </div>
                <Ticket size={22} />
              </div>

              <div className="admin-show-grid">
                {["10:00 AM", "12:00 PM", "2:00 PM"].map((time, index) => (
                  <div className="admin-show-card" key={time}>
                    <span>SHOW {index + 1}</span>
                    <strong>{time}</strong>
                    <small>RANGASTHALAM</small>
                  </div>
                ))}
              </div>
            </div>

            <div className="admin-panel admin-notice">
              <AlertCircle size={21} />
              <div>
                <strong>Backend connection required</strong>
                <p>
                  Booking records, payment status, refunds and QR validation
                  will appear here once connected to the central database.
                </p>
              </div>
            </div>
          </>
        );

      case "register":
        return (
          <>
            <div className="admin-panel admin-account-panel">
              <div className="admin-panel-heading">
                <div>
                  <h3>Administrator Accounts</h3>
                  <p>Create and manage administrator accounts.</p>
                </div>
                <ShieldCheck size={25} />
              </div>

              <div className="admin-account-status">
                <CheckCircle2 size={25} />
                <div>
                  <p>{adminAccounts.length} admin accounts created</p>
                  <p>
                    Only an existing logged-in administrator can create the
                    administrator account.
                  </p>
                </div>
              </div>

              <h3 className="admin-section-title">Current administrators</h3>

              {adminAccounts.map((account, index) => (
                <div className="admin-detail-row" key={account.username}>
                  <span>
                    {account.name || account.username}
                    <small style={{ display: "block" }}>
                      {index === 0 ? "Primary Admin" : "Second Admin"}
                    </small>
                  </span>
                  <strong>{account.username}</strong>
                </div>
              ))}

              {true ? (
                <>
                  <h3 className="admin-section-title">Create admin</h3>
                  <form className="admin-scan-form" onSubmit={handleAddAdmin}>
                    <label htmlFor="new-admin-name">Admin full name</label>
                    <div className="input-wrap">
                      <UserRound />
                      <input
                        id="new-admin-name"
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        placeholder="Enter admin name"
                        required
                      />
                    </div>

                    <label htmlFor="new-admin-username">Admin username</label>
                    <div className="input-wrap">
                      <UserPlus />
                      <input
                        id="new-admin-username"
                        value={newAdminUsername}
                        onChange={(e) => setNewAdminUsername(e.target.value)}
                        placeholder="Create a username"
                        required
                      />
                    </div>

                    <label htmlFor="new-admin-password">Admin password</label>
                    <div className="input-wrap">
                      <LockKeyhole />
                      <input
                        id="new-admin-password"
                        type="password"
                        value={newAdminPassword}
                        onChange={(e) => setNewAdminPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        minLength={6}
                        required
                      />
                    </div>

                    <button type="submit">
                      <UserPlus size={17} /> Create administartor account
                    </button>
                  </form>
                </>
              ) : (
                <div className="admin-notice">
                  <ShieldCheck size={21} />
                </div>
              )}

              {adminMessage && (
                <div className="admin-notice" role="status">
                  {adminMessageType === "success" ? (
                    <CheckCircle2 size={20} />
                  ) : (
                    <AlertCircle size={20} />
                  )}
                  <p>{adminMessage}</p>
                </div>
              )}

              <p className="admin-small-note">
                This is currently a frontend demonstration. Secure account
                storage and password protection must be implemented in the backend.
              </p>
            </div>
          </>
        );

      case "tickets":
        return (
          <div className="admin-panel">
            <div className="admin-panel-heading admin-list-heading">
              <div>
                <h3>All Bookings</h3>
                <p>Student details and ticket information</p>
              </div>
              <div className="admin-search">
  <Search size={17} />
  <input
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    placeholder="Search name or email"
  />
</div>
<select
  value={selectedShow}
  onChange={(e) => setSelectedShow(e.target.value)}
  className="admin-show-filter"
>
  <option value="All Shows">All Shows</option>
  <option value="10:00 AM">10:00 AM</option>
  <option value="12:00 PM">12:00 PM</option>
  <option value="2:00 PM">2:00 PM</option>
</select>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Email ID</th>
                    <th>Show</th>
                    <th>Seats</th>
                    <th>Tickets</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
  {filteredBookings.length === 0 ? (
    <tr>
      <td colSpan="7" className="admin-empty">
        <Ticket size={25} />
        <strong>No booking records available</strong>
        <span>Bookings will appear here after students book tickets.</span>
      </td>
    </tr>
  ) : (
    filteredBookings.map((booking) => (
      <tr key={booking.id}>
        <td>{booking.studentName}</td>
        <td>{booking.email}</td>
        <td>{booking.showTime}</td>
        <td>{booking.seats?.join(", ")}</td>
        <td>{booking.ticketCount}</td>
        <td>₹{booking.amount}</td>
        <td>{booking.paymentStatus}</td>
      </tr>
    ))
  )}
</tbody>
              </table>
            </div>
          </div>
        );

      case "scanner":
        return (
          <div className="admin-panel admin-scanner-panel">
            <div className="admin-panel-heading">
              <div>
                <h3>Ticket Verification</h3>
                <p>Scan a student's ticket at the auditorium entrance.</p>
              </div>
              <QrCode size={25} />
            </div>

            <div className="admin-scanner-placeholder">
              <QrCode size={68} strokeWidth={1.2} />
              <strong>QR Scanner</strong>
              <span>Camera-based scanning will be connected to the backend.</span>
            </div>

            <form className="admin-scan-form" onSubmit={handleScan}>
              <label htmlFor="qr-value">Or enter ticket QR value</label>
              <input
                id="qr-value"
                value={qrValue}
                onChange={(e) => setQrValue(e.target.value)}
                placeholder="Enter ticket ID"
                required
              />
              <button type="submit">Verify Ticket</button>
            </form>

            {scanMessage && (
              <div className="admin-notice">
                <AlertCircle size={20} />
                <p>{scanMessage}</p>
              </div>
            )}

            <div className="admin-scanner-rule">
              <ShieldCheck size={20} />
              <p>
                A ticket must be verified against the server and marked as
                used only once. Group bookings will require all ticket holders
                to be present before entry approval.
              </p>
            </div>
          </div>
        );

      case "refunds":
        return (
          <div className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <h3>Refund Requests</h3>
                <p>Review refund requests from students.</p>
              </div>
              <RefreshCcw size={24} />
            </div>
           <div className="admin-table-wrap">
  <table className="admin-table">
    <thead>
      <tr>
        <th>Student</th>
        <th>Show</th>
        <th>Seats</th>
        <th>Amount</th>
        <th>Status</th>
        <th>Action</th>
      </tr>
    </thead>
    <tbody>
      {refundBookings.length === 0 ? (
        <tr>
          <td colSpan="6" className="admin-empty">
            No refund requests yet.
          </td>
        </tr>
      ) : (
        refundBookings.map((booking) => (
          <tr key={booking.id}>
            <td>{booking.studentName}</td>
            <td>{booking.showTime}</td>
            <td>{booking.seats?.join(", ")}</td>
            <td>₹{booking.amount}</td>
            <td>{booking.paymentStatus}</td>
            <td>
              {booking.paymentStatus === "Refund Requested" && (
                <button
                  onClick={() =>
                    onUpdateBookingStatus?.(booking.id, "Refunded")
                  }
                >
                  Mark Refunded
                </button>
              )}
            </td>
          </tr>
        ))
      )}
    </tbody>
  </table>
</div>
          </div>
        );

      case "pending":
        return (
          <div className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <h3>Pending Payments</h3>
                <p>Bookings waiting for payment confirmation.</p>
              </div>
              <Clock3 size={24} />
            </div>
           <div className="admin-table-wrap">
  <table className="admin-table">
    <thead>
      <tr>
        <th>Student</th>
        <th>Show</th>
        <th>Seats</th>
        <th>Amount</th>
        <th>Action</th>
      </tr>
    </thead>
    <tbody>
      {pendingBookings.length === 0 ? (
        <tr>
          <td colSpan="5" className="admin-empty">
            No pending payments.
          </td>
        </tr>
      ) : (
        pendingBookings.map((booking) => (
          <tr key={booking.id}>
            <td>{booking.studentName}</td>
            <td>{booking.showTime}</td>
            <td>{booking.seats?.join(", ")}</td>
            <td>₹{booking.amount}</td>
            <td>
              <button
                onClick={() =>
                  onUpdateBookingStatus?.(booking.id, "Paid")
                }
              >
                Mark Paid
              </button>
            </td>
          </tr>
        ))
      )}
    </tbody>
  </table>
</div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <main className="admin-dashboard">
      <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="admin-brand">
          <div className="admin-brand-mark">A</div>
          <div>
            <strong>ARCADIA</strong>
            <span>RHYTHMS ADMIN</span>
          </div>
          <button
            className="admin-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="admin-menu-label">MANAGEMENT</div>
        <nav className="admin-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={activePage === item.id ? "active" : ""}
                onClick={() => changePage(item.id)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">
              {(admin?.name || admin?.username || "A").charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{admin?.name || admin?.username || "Administrator"}</strong>
              <span>Administrator</span>
            </div>
          </div>
          <button className="admin-logout" onClick={onLogout}>
            <LogOut size={18} /> Log out
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      <section className="admin-main">
        <header className="admin-topbar">
          <button
            className="admin-menu-toggle"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
          <div>
            <span>ARCADIA RHYTHMS</span>
            <h1>{pageTitles[activePage]}</h1>
          </div>
          <div className="admin-topbar-user">
            <ShieldCheck size={20} />
            <span>{admin?.name || admin?.username || "Administrator"}</span>
          </div>
        </header>

        <div className="admin-content">{renderContent()}</div>
        <footer className="admin-footer">
          ARCADIA RHYTHMS · RANGASTHALAM SCREENING
        </footer>
      </section>
    </main>
  );
}

function StatCard({ icon: Icon, label, value, note }) {
  return (
    <div className="admin-stat-card">
      <div className="admin-stat-icon">
        <Icon size={21} />
      </div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}
