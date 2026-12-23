import { isProd } from "../config/env.js";

export function notFound(_req, res) {
  res.status(404).json({ message: "Route not found." });
}

export function errorHandler(err, _req, res, _next) {
  // Only honor explicit HTTP status set by our own code.
  // Upstream SDKs (e.g. Razorpay) include a `statusCode` (401/400) that must
  // never be forwarded as an auth failure of our own API.
  const isOurHttpError = Number.isInteger(err.status) && err.status >= 400 && err.status <= 599;
  const status = isOurHttpError ? err.status : 500;
  const message = status >= 500 && isProd
    ? "Something went wrong. Please try again."
    : (err.message || "Something went wrong.");

  if (!isProd || status >= 500) {
    console.error("[error]", err);
  }

  res.status(status).json({
    message,
    ...( !isProd && status >= 500 ? { stack: err.stack } : {}),
  });
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
