import { env } from "../config/env.js";
import { createCsrfToken } from "../utils/auth.js";
import { httpError } from "../utils/httpError.js";
import { createUser, login, revokeSession, changePassword, updateProfile, publicUser } from "../services/authService.js";
import User, { ROLES } from "../models/User.js";
import AuthSession from "../models/AuthSession.js";
import Team from "../models/Team.js";
import { validateEmail, validatePassword } from "../middleware/validate.js";
import { disconnectUserSession, disconnectUserSockets } from "../config/socket.js";

// Render hosts the web app and API on separate subdomains. In production,
// SameSite=None is required for the browser to send the API cookies on
// credentialed cross-origin requests. Secure is mandatory with SameSite=None.
const cookieBase = {
 httpOnly: true,
 secure: env.nodeEnv === "production",
 sameSite: env.nodeEnv === "production" ? "none" : "strict",
 path: "/"
};
function setAuthCookies(res, token) { res.cookie("mp_access", token, { ...cookieBase, maxAge: env.jwtExpiresInMs }); }
function clearAuthCookies(res) { res.clearCookie("mp_access", cookieBase); res.clearCookie("mp_csrf", { ...cookieBase, httpOnly: false }); }
function checkCredentials(body, allowedKeys) {
 if (!body || Object.keys(body).some(key => !allowedKeys.includes(key)) || typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 80 || !validateEmail(body.email) || !validatePassword(body.password)) throw httpError(400, "Provide only permitted fields, a valid name/email, and a password of 12–72 bytes.");
}
export function issueCsrf(_req, res) { const token = createCsrfToken(); res.cookie("mp_csrf", token, { ...cookieBase, httpOnly: false, maxAge: 2 * 60 * 60 * 1000 }); res.json({ success: true, data: { csrfToken: token } }); }
export async function register(req, res) {
 if (!env.publicRegistrationEnabled) throw httpError(403, "Public registration is disabled. Ask an administrator to create your account.");
 checkCredentials(req.body, ["name", "email", "password"]);
 const user = await createUser({ name: req.body.name, email: req.body.email, password: req.body.password, role: "Sales Representative" });
 res.status(201).json({ success: true, data: { user }, message: "Account created. Please log in." });
}
export async function loginUser(req, res) {
 if (!req.body || Object.keys(req.body).some(key => !["email", "password"].includes(key)) || !validateEmail(req.body.email) || typeof req.body.password !== "string" || !req.body.password.length || Buffer.byteLength(req.body.password, "utf8") > 72) throw httpError(400, "Provide a valid email and password.");
 const result = await login(req.body);
 setAuthCookies(res, result.token);
 res.json({ success: true, data: { user: result.user, expiresAt: result.expiresAt } });
}
export async function logout(req, res) { await revokeSession(req.session); disconnectUserSession(req.session._id); clearAuthCookies(res); res.json({ success: true, message: "Logged out successfully." }); }
export function getMe(req, res) { res.json({ success: true, data: { user: publicUser(req.user) } }); }
export async function updateMe(req, res) {
 if (!req.body || Object.keys(req.body).some(key => !["name", "email"].includes(key)) || typeof req.body.name !== "string" || req.body.name.trim().length < 2 || req.body.name.trim().length > 80 || !validateEmail(req.body.email)) throw httpError(400, "Only a valid name and email can be updated.");
 const user = await updateProfile(req.user._id, req.body);
 res.json({ success: true, data: { user } });
}
export async function updateMyPassword(req, res) {
 const { currentPassword, newPassword } = req.body || {};
 if (Object.keys(req.body || {}).some(key => !["currentPassword", "newPassword"].includes(key)) || typeof currentPassword !== "string" || !validatePassword(newPassword)) throw httpError(400, "Provide the current password and a new password of 12–72 bytes.");
 await changePassword(req.user, currentPassword, newPassword);
 disconnectUserSockets(req.user._id);
 clearAuthCookies(res);
 res.json({ success: true, message: "Password changed. Please log in again on all devices." });
}
export async function listUsers(req, res) {
 const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
 const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
 const [users, total] = await Promise.all([User.find().select("name email role isActive teamId createdAt").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), User.countDocuments()]);
 res.json({ success: true, data: { users: users.map(publicUser), page, limit, total } });
}
export async function adminCreateUser(req, res) {
 checkCredentials(req.body, ["name", "email", "password", "role"]);
 if (!ROLES.includes(req.body.role)) throw httpError(400, "A valid role is required.");
 const user = await createUser(req.body);
 res.status(201).json({ success: true, data: { user } });
}
export async function adminUpdateUser(req, res) {
 const { role, isActive } = req.body || {};
 if (Object.keys(req.body || {}).some(key => !["role", "isActive"].includes(key)) || (role !== undefined && !ROLES.includes(role)) || (isActive !== undefined && typeof isActive !== "boolean")) throw httpError(400, "Only a valid role and/or account status can be changed.");
 const target = await User.findById(req.params.userId);
 if (!target) throw httpError(404, "User not found.");
 if (String(target._id) === String(req.user._id) && (role && role !== "Admin" || isActive === false)) throw httpError(400, "You cannot demote or deactivate your own admin account.");
 if (target.role === "Admin" && (role && role !== "Admin" || isActive === false)) {
  const activeAdmins = await User.countDocuments({ role: "Admin", isActive: true });
  if (activeAdmins <= 1) throw httpError(409, "The last active administrator cannot be demoted or deactivated.");
 }
 if (role !== undefined) target.role = role;
 if (isActive !== undefined) target.isActive = isActive;
 if (!["Sales Manager", "Sales Representative"].includes(target.role)) {
  target.teamId = null;
 } else if (target.isActive && target.teamId && !await Team.exists({ _id: target.teamId, isActive: true })) {
  target.teamId = null;
 }
 await target.save();
 if (!target.isActive || role !== undefined) { await AuthSession.updateMany({ user: target._id, revokedAt: null }, { $set: { revokedAt: new Date() } }); disconnectUserSockets(target._id); }
 res.json({ success: true, data: { user: publicUser(target) } });
}
