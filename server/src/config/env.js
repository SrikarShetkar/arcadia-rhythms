import dotenv from "dotenv";

dotenv.config();

const requiredInProd = [
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "RAZORPAY_KEY_ID",
  "RAZORPAY_KEY_SECRET",
];

function requireEnv(name, fallback = undefined) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === "") {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`Missing required environment variable: ${name}`);
    }
    return fallback;
  }
  return value;
}

// In production, fail fast on missing critical secrets.
if (process.env.NODE_ENV === "production") {
  for (const name of requiredInProd) {
    if (!process.env[name]) {
      throw new Error(`Missing required environment variable: ${name}`);
    }
  }
  // Prevent accidental default secrets in prod.
  const badDefaults = ["replace-with-a-long-random-access-secret", "replace-with-a-long-random-refresh-secret"];
  if (badDefaults.includes(process.env.JWT_ACCESS_SECRET) || badDefaults.includes(process.env.JWT_REFRESH_SECRET)) {
    throw new Error("JWT secrets must be set to strong random values in production.");
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  jwtAccessSecret: requireEnv("JWT_ACCESS_SECRET", "dev-access-secret-change-me"),
  jwtRefreshSecret: requireEnv("JWT_REFRESH_SECRET", "dev-refresh-secret-change-me"),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  databasePath: process.env.DATABASE_PATH || "./data/arcadia.db",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || "",
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  bootstrapAdmin: {
    name: process.env.BOOTSTRAP_ADMIN_NAME || "Arcadia Admin",
    username: process.env.BOOTSTRAP_ADMIN_USERNAME || "admin",
    password: process.env.BOOTSTRAP_ADMIN_PASSWORD || "ChangeMe@123",
    email: process.env.BOOTSTRAP_ADMIN_EMAIL || "admin@arcadia.local",
  },
};

export const isProd = env.nodeEnv === "production";
