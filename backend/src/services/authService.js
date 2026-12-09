import crypto from "node:crypto";
import User from "../models/User.js";
import AuthSession from "../models/AuthSession.js";
import { ROLES } from "../models/User.js";
import { createAccessToken, hashSessionId } from "../utils/auth.js";
import { httpError } from "../utils/httpError.js";
import { env } from "../config/env.js";
const publicUser = user => ({ id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive, teamId: user.teamId });
export async function createUser({ name, email, password, role = "Sales Representative" }) {
 if (!ROLES.includes(role)) throw httpError(400, "Invalid role.");
 const normalizedEmail = email.trim().toLowerCase();
 if (await User.exists({ email: normalizedEmail })) throw httpError(409, "An account with this email already exists.");
 const passwordHash = await User.hashPassword(password);
 const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash, role, isActive: true });
 return publicUser(user);
}
export async function login({ email, password }) {
 const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
 const valid = user ? await user.comparePassword(password) : await User.hashPassword(password).then(() => false);
 if (!user || !valid || !user.isActive) throw httpError(401, "Email or password is incorrect.");
 const sessionId = crypto.randomUUID();
 const expiresAt = new Date(Date.now() + env.jwtExpiresInMs);
 await AuthSession.create({ user: user._id, sessionIdHash: hashSessionId(sessionId), expiresAt });
 return { token: createAccessToken(user._id, sessionId), user: publicUser(user), expiresAt };
}
export async function revokeSession(session) { if (session) await AuthSession.updateOne({ _id: session._id, revokedAt: null }, { $set: { revokedAt: new Date() } }); }
export async function revokeAllSessions(userId) { await AuthSession.updateMany({ user: userId, revokedAt: null }, { $set: { revokedAt: new Date() } }); }
export async function changePassword(user, currentPassword, newPassword) {
 const record = await User.findById(user._id).select("+passwordHash");
 if (!record || !(await record.comparePassword(currentPassword))) throw httpError(401, "Current password is incorrect.");
 record.passwordHash = await User.hashPassword(newPassword);
 await record.save();
 await revokeAllSessions(user._id);
}
export async function updateProfile(userId, { name, email }) {
 const normalizedEmail = email.trim().toLowerCase();
 const conflict = await User.exists({ email: normalizedEmail, _id: { $ne: userId } });
 if (conflict) throw httpError(409, "An account with this email already exists.");
 const user = await User.findByIdAndUpdate(userId, { $set: { name: name.trim(), email: normalizedEmail } }, { new: true, runValidators: true });
 return publicUser(user);
}
export async function bootstrapAdmin() {
 const { bootstrapAdminEmail, bootstrapAdminPassword, bootstrapAdminName } = env;
 if (!bootstrapAdminEmail || !bootstrapAdminPassword || !bootstrapAdminName) throw httpError(400, "Set BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_EMAIL, and BOOTSTRAP_ADMIN_PASSWORD for one-time setup.");
 if (bootstrapAdminPassword.length < 12 || Buffer.byteLength(bootstrapAdminPassword, "utf8") > 72) throw httpError(400, "Bootstrap password must be 12–72 bytes.");
 if (!await User.exists({ role: "Admin" })) await createUser({ name: bootstrapAdminName, email: bootstrapAdminEmail, password: bootstrapAdminPassword, role: "Admin" });
}
export { publicUser };