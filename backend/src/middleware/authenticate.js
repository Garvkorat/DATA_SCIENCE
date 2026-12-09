import AuthSession from "../models/AuthSession.js";
import User from "../models/User.js";
import { verifyAccessToken, hashSessionId } from "../utils/auth.js";
import { httpError } from "../utils/httpError.js";
import { env } from "../config/env.js";
export async function authenticate(req, _res, next) {
 try {
  const token = req.cookies?.mp_access;
  if (!token) throw httpError(401, "Authentication required.");
  const payload = verifyAccessToken(token);
  if (!payload.sub || !payload.sid) throw httpError(401, "Invalid session.");
  const session = await AuthSession.findOne({ user: payload.sub, sessionIdHash: hashSessionId(payload.sid), revokedAt: null, expiresAt: { $gt: new Date() } });
  if (!session) throw httpError(401, "Session has expired or been revoked.");
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw httpError(401, "Account is unavailable.");
  req.user = user;
  req.session = session;
  next();
 } catch (error) {
  next(error.name === "TokenExpiredError" || error.name === "JsonWebTokenError" ? httpError(401, "Invalid or expired session.") : error);
 }
}