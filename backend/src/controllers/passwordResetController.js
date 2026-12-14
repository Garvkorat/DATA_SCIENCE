import { validateEmail, validatePassword } from "../middleware/validate.js";
import { httpError } from "../utils/httpError.js";
import { requestPasswordReset, verifyCodeAndResetPassword } from "../services/passwordResetService.js";

export async function requestResetCode(req, res) {
  const { email } = req.body || {};
  if (Object.keys(req.body || {}).some(key => key !== "email") || !validateEmail(email)) {
    throw httpError(400, "Enter a valid email address.");
  }
  await requestPasswordReset(email);
  res.json({ success: true, message: "If an active account exists for that email, a 6-digit verification code has been sent." });
}

export async function resetPasswordWithCode(req, res) {
  const { email, code, newPassword } = req.body || {};
  if (Object.keys(req.body || {}).some(key => !["email", "code", "newPassword"].includes(key)) ||
      !validateEmail(email) || typeof code !== "string" || !/^\d{6}$/.test(code) || !validatePassword(newPassword)) {
    throw httpError(400, "Enter a valid email, 6-digit verification code, and a password of at least 8 characters.");
  }
  await verifyCodeAndResetPassword({ email, code, newPassword });
  res.json({ success: true, message: "Password reset successfully. Please sign in with your new password." });
}
