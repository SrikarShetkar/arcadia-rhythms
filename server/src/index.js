import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import hpp from "hpp";
import path from "path";
import fs from "fs";

import { env, isProd } from "./config/env.js";
import { migrate } from "./db/index.js";
import { notFound, errorHandler } from "./middleware/error.js";
import authRouter from "./routes/auth.js";
import adminRouter, { bootstrapAdmin } from "./routes/admin.js";
import showsRouter from "./routes/shows.js";
import bookingsRouter from "./routes/bookings.js";
import paymentsRouter, { razorpayWebhookHandler } from "./routes/payments.js";

// --- DB init ---
migrate();
await bootstrapAdmin();

const app = express();

// If behind a proxy/load balancer in production (Render/Railway/Nginx/etc.)
if (isProd) {
  app.set("trust proxy", 1);
}

// --- Security headers ---
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));

// --- CORS ---
const allowedOrigins = env.clientOrigin
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, cb) {
    // Allow requests with no origin (mobile apps, curl, server-to-server)
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes(origin)) return cb(null, true);
    return cb(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

// --- Webhook MUST be before json parser (needs raw body) ---
app.post("/api/payments/webhook", express.raw({ type: "application/json", limit: "1mb" }), razorpayWebhookHandler);

// --- Parsers ---
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));
app.use(cookieParser());
app.use(hpp());

// --- Logging ---
app.use(morgan(isProd ? "combined" : "dev"));

// --- Rate limiting ---
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests. Please try again later." },
});
app.use("/api", apiLimiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again later." },
});
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/admin/login", authLimiter);
app.use("/api/auth/forgot-password", authLimiter);

// --- Health ---
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "arcadia-rhythms-api", time: new Date().toISOString() });
});

// --- Routes ---
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/shows", showsRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/payments", paymentsRouter);

// --- Static frontend (optional production serve) ---
const clientDist = path.resolve(process.cwd(), "../dist");
if (isProd && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

// --- Errors ---
app.use(notFound);
app.use(errorHandler);

const server = app.listen(env.port, () => {
  console.log(`Arcadia Rhythms API running on http://localhost:${env.port} (${env.nodeEnv})`);
});

// Graceful shutdown
function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down...`);
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
