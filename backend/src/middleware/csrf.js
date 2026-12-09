import { safeEqual } from "../utils/auth.js";
import { httpError } from "../utils/httpError.js";
const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
export function requireCsrf(req, _res, next) {
 if (safeMethods.has(req.method)) return next();
 const cookie = req.cookies?.mp_csrf;
 const header = req.get("x-csrf-token");
 if (!cookie || !header || !safeEqual(cookie, header)) return next(httpError(403, "CSRF token is missing or invalid."));
 next();
}