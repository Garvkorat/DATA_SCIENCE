import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
export const hashSessionId = value => crypto.createHash("sha256").update(value).digest("hex");
export function createAccessToken(userId, sessionId) {
 return jwt.sign({ sub: String(userId), sid: sessionId }, env.jwtSecret, { algorithm: "HS256", expiresIn: env.jwtExpiresIn, issuer: "marketpulse-api", audience: "marketpulse-web" });
}
export function verifyAccessToken(token) {
 return jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"], issuer: "marketpulse-api", audience: "marketpulse-web" });
}
export function createCsrfToken() {
 const issuedAt = Date.now().toString();
 const nonce = crypto.randomBytes(32).toString("hex");
 const payload = `${issuedAt}.${nonce}`;
 const signature = crypto.createHmac("sha256", env.jwtSecret).update(payload).digest("hex");
 return `${payload}.${signature}`;
}
export function verifyCsrfToken(token) {
 if (typeof token !== "string") return false;
 const parts = token.split(".");
 if (parts.length !== 3 || !/^\\d{13}$/.test(parts[0]) || !/^[a-f0-9]{64}$/.test(parts[1]) || !/^[a-f0-9]{64}$/.test(parts[2])) return false;
 const issuedAt = Number(parts[0]);
 if (!Number.isSafeInteger(issuedAt) || Date.now() - issuedAt < 0 || Date.now() - issuedAt > 2 * 60 * 60 * 1000) return false;
 const payload = `${parts[0]}.${parts[1]}`;
 const expected = crypto.createHmac("sha256", env.jwtSecret).update(payload).digest("hex");
 return safeEqual(expected, parts[2]);
}
export function safeEqual(a, b) {
 if (typeof a !== "string" || typeof b !== "string") return false;
 const left = Buffer.from(a), right = Buffer.from(b);
 return left.length === right.length && crypto.timingSafeEqual(left, right);
}