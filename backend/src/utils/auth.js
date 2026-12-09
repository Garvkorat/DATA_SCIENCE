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
export function createCsrfToken() { return crypto.randomBytes(32).toString("hex"); }
export function safeEqual(a, b) {
 if (typeof a !== "string" || typeof b !== "string") return false;
 const left = Buffer.from(a), right = Buffer.from(b);
 return left.length === right.length && crypto.timingSafeEqual(left, right);
}