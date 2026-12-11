import { env } from "../config/env.js";
import { verifyCsrfToken } from "../utils/auth.js";
import { httpError } from "../utils/httpError.js";
const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
const allowedOrigin = new URL(env.clientOrigin).origin;
export function requireCsrf(req, _res, next) {
 if (safeMethods.has(req.method)) return next();
 const origin = req.get("origin");
 const token = req.get("x-csrf-token");
 if (!origin || origin !== allowedOrigin || !verifyCsrfToken(token)) {
  return next(httpError(403, "CSRF token is missing or invalid. Refresh the page and try again."));
 }
 next();
}