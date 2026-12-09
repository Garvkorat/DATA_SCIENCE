import { httpError } from "../utils/httpError.js";
export function validateBody(required, allowed = required) {
 return (req, _res, next) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) return next(httpError(400, "A valid JSON body is required."));
  const unknown = Object.keys(req.body).filter(key => !allowed.includes(key));
  if (unknown.length) return next(httpError(400, `Unexpected field: ${unknown[0]}`));
  for (const key of required) if (typeof req.body[key] !== "string" || !req.body[key].trim()) return next(httpError(400, `${key} is required.`));
  next();
 };
}
export function validateEmail(email) { return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254; }
export function validatePassword(password) { return typeof password === "string" && password.length >= 12 && Buffer.byteLength(password, "utf8") <= 72; }