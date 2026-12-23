# Arcadia Rhythms – Rangasthalam Screening

A full-stack cinema booking app (React + Vite frontend, Node/Express backend) with real authentication, seat reservation, Razorpay payments, admin dashboard, and production-oriented security.

## Features

- **User auth**: register/login/logout with bcrypt password hashing + JWT (httpOnly cookies, refresh token rotation).
- **Admin auth**: separate admin login, admin account creation (admin-only), session management.
- **Seat booking**: live reserved-seat map, atomic seat reservation (DB constraint prevents double booking), max 6 seats.
- **Razorpay payments**: server-side order creation, signature verification, webhook handler (`payment.captured` / `payment.failed` / `refund.processed`).
- **Admin dashboard**: bookings, pending payments, refunds, ticket check-in (QR/booking ID verification), live stats.
- **Security**: Helmet, CORS allowlist, rate limiting, Zod input validation, parameterized SQL (better-sqlite3), hpp, cookie hardening, no secret leaks, safe error handling.
- **Persistence**: SQLite (WAL mode) for zero-config local run; schema auto-migrates on boot.

## Project structure

```text
arcadia-rhythms/
  src/                 # React frontend
  server/              # Express API
    src/
      config/          # env config
      db/              # sqlite + migrations
      middleware/      # auth, validation, errors
      routes/          # auth, admin, shows, bookings, payments
      utils/           # jwt/refresh tokens, razorpay helpers
    .env.example
```

## Local setup

### 1) Frontend

```bash
npm install
```

### 2) Backend

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env`:

- Set strong `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
- Set Razorpay keys:
  - `RAZORPAY_KEY_ID`
  - `RAZORPAY_KEY_SECRET`
  - `RAZORPAY_WEBHOOK_SECRET` (for webhook verification)
- Optionally change the bootstrap admin credentials (`BOOTSTRAP_ADMIN_*`). The bootstrap admin is created automatically on first server start when no admins exist.

### 3) Run (development)

Terminal 1 (backend):

```bash
cd server
npm run dev
```

Terminal 2 (frontend):

```bash
npm run dev
```

Frontend: http://localhost:5173  
API: http://localhost:4000 (Vite proxies `/api` to the backend)

## Razorpay setup

1. Create a Razorpay account and get **Test** keys from Dashboard → Settings → API Keys.
2. Put them in `server/.env`.
3. For local webhook testing, expose the server (e.g. ngrok) and configure webhook URL:
   - `https://<your-public-host>/api/payments/webhook`
   - Secret must match `RAZORPAY_WEBHOOK_SECRET`
   - Enable events: `payment.captured`, `payment.failed`, `refund.processed`

> The backend verifies payment signatures server-side (`/api/payments/verify`) and also accepts verified webhooks as a source of truth.

## API overview

- `POST /api/auth/register` – user registration
- `POST /api/auth/login` – user login
- `POST /api/auth/logout` – logout
- `POST /api/auth/refresh` – refresh session
- `GET /api/auth/session` – non-erroring session probe used on boot
- `GET /api/auth/me` – current user
- `POST /api/auth/forgot-password` – safe reset stub (no account enumeration)
- `POST /api/admin/login` – admin login
- `GET /api/admin/me` – current admin
- `GET /api/admin/admins` – list admins (admin only)
- `POST /api/admin/admins` – create admin (admin only)
- `GET /api/shows` – list shows
- `GET /api/shows/:id/seats` – reserved seats for show
- `POST /api/bookings` – create pending booking (auth user, atomic seat lock)
- `GET /api/bookings/mine` – my bookings
- `GET /api/bookings` – all bookings (admin)
- `PATCH /api/bookings/:id/status` – update booking status (admin)
- `POST /api/bookings/:id/check-in` – verify/check-in ticket (admin)
- `POST /api/payments/create-order` – create Razorpay order
- `POST /api/payments/verify` – verify Razorpay signature & mark paid
- `POST /api/payments/webhook` – Razorpay webhook (raw-body signature verified)

## Production notes

- Set `NODE_ENV=production` and strong random JWT secrets.
- Use HTTPS (required for secure cookies in production).
- Set `CLIENT_ORIGIN` to your real frontend origin(s), comma-separated.
- Run behind a reverse proxy (Nginx/Caddy) and keep `trust proxy` enabled.
- Back up the SQLite DB (`server/data/arcadia.db`) or migrate to a managed DB for multi-instance deployments.
- Configure real email delivery for forgot-password flow (the endpoint is intentionally non-enumerating and stubbed).
- Review rate limits and CSP for your deployment.
- Do **not** commit `.env` files or secrets.

## Build

```bash
npm run build
```

To serve the built frontend from the backend in production, build the frontend (`dist/`) and run the server with `NODE_ENV=production` from `server/` (it will serve `../dist` automatically when present).
