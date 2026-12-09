import { Server } from "socket.io";
import AuthSession from "../models/AuthSession.js";
import User from "../models/User.js";
import { verifyAccessToken, hashSessionId } from "../utils/auth.js";
import { env } from "./env.js";
let io;
function readAccessCookie(header = "") {
 const pair = header.split(";").map(value => value.trim()).find(value => value.startsWith("mp_access="));
 if (!pair) return null;
 try { return decodeURIComponent(pair.slice("mp_access=".length)); } catch { return null; }
}
export function initializeSocketServer(httpServer) {
 io = new Server(httpServer, { cors: { origin: env.clientOrigin, credentials: true }, transports: ["websocket", "polling"] });
 io.use(async (socket, next) => {
  try {
   const token = readAccessCookie(socket.handshake.headers.cookie);
   if (!token) return next(new Error("Authentication required."));
   const payload = verifyAccessToken(token);
   if (!payload.sub || !payload.sid) return next(new Error("Invalid session."));
   const session = await AuthSession.findOne({
    user: payload.sub, sessionIdHash: hashSessionId(payload.sid),
    revokedAt: null, expiresAt: { $gt: new Date() }
   }).select("_id user");
   if (!session) return next(new Error("Session expired or revoked."));
   const user = await User.findOne({ _id: payload.sub, isActive: true }).select("_id role teamId");
   if (!user) return next(new Error("Account unavailable."));
   socket.data.user = { id: String(user._id), role: user.role, teamId: user.teamId ? String(user.teamId) : null };
   socket.data.authSessionId = String(session._id);
   next();
  } catch { next(new Error("Socket authentication failed.")); }
 });
 io.on("connection", socket => {
  socket.join("user:" + socket.data.user.id);
  socket.join("session:" + socket.data.authSessionId);
  const sessionCheck = setInterval(async () => {
   try {
    const active = await AuthSession.exists({ _id: socket.data.authSessionId, user: socket.data.user.id, revokedAt: null, expiresAt: { $gt: new Date() } });
    if (!active) socket.disconnect(true);
   } catch { socket.disconnect(true); }
  }, 60000);
  sessionCheck.unref();
  socket.on("disconnect", () => clearInterval(sessionCheck));
 });
 return io;
}
export function emitNotificationToUser(userId, notification) {
 if (!io || !userId) return false;
 const payload = {
  id: String(notification._id || notification.id),
  type: notification.type,
  createdAt: notification.createdAt
 };
 io.to("user:" + String(userId)).emit("notification:new", payload);
 return true;
}
export function disconnectUserSession(sessionId) { if (io && sessionId) io.in("session:" + String(sessionId)).disconnectSockets(true); }
export function disconnectUserSockets(userId) { if (io && userId) io.in("user:" + String(userId)).disconnectSockets(true); }
export function getSocketServer() { return io || null; }
