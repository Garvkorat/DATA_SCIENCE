import crypto from "node:crypto";
import nodemailer from "nodemailer";
import User from "../models/User.js";
import PasswordReset from "../models/PasswordReset.js";
import AuthSession from "../models/AuthSession.js";
import { env } from "../config/env.js";
import { httpError } from "../utils/httpError.js";

const digest = value => crypto.createHmac("sha256", env.jwtSecret).update(value).digest("hex");
const safeEqual = (a, b) => {
  const left = Buffer.from(a, "hex"), right = Buffer.from(b, "hex");
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};
const mailConfigured = () => Boolean(env.smtpHost && env.smtpUser && env.smtpPass && env.smtpFrom);

async function sendCode(email, code) {
  if (!mailConfigured()) throw httpError(503, "Password reset email is not configured yet. Please contact the administrator.");
  const transporter = nodemailer.createTransport({
    host: env.smtpHost, port: env.smtpPort, secure: env.smtpSecure,
    auth: { user: env.smtpUser, pass: env.smtpPass }
  });
  await transporter.sendMail({
    from: env.smtpFrom, to: email,
    subject: "Your MarketPulse password reset code",
    text: `Your MarketPulse verification code is ${code}. It expires in 10 minutes. If you did not request this, ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;color:#17243a"><h2>Reset your MarketPulse password</h2><p>Use this 6-digit verification code to reset your password:</p><div style="font-size:32px;font-weight:700;letter-spacing:9px;padding:18px;background:#f1f5ff;border-radius:12px;text-align:center">${code}</div><p>This code expires in 10 minutes. You have up to 5 attempts.</p><p>If you did not request this, you can safely ignore this email.</p></div>`
  });
}

export async function requestPasswordReset(emailInput) {
  const email = emailInput.trim().toLowerCase();
  const user = await User.findOne({ email, isActive: true }).select("_id email");
  // Do not reveal whether an account exists.
  if (!user) return;
  const code = crypto.randomInt(0, 1000000).toString().padStart(6, "0");
  await PasswordReset.deleteMany({ email });
  const record = await PasswordReset.create({
    email, codeHash: digest(`${email}:${code}`),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000), attempts: 0
  });
  try {
    await sendCode(email, code);
  } catch (error) {
    await PasswordReset.deleteOne({ _id: record._id });
    throw error;
  }
}

export async function verifyCodeAndResetPassword({ email: emailInput, code, newPassword }) {
  const email = emailInput.trim().toLowerCase();
  const record = await PasswordReset.findOne({ email }).select("+codeHash");
  if (!record || record.expiresAt <= new Date() || record.attempts >= 5) {
    throw httpError(400, "The verification code is invalid or expired. Request a new code.");
  }
  const candidate = digest(`${email}:${code}`);
  if (!safeEqual(record.codeHash, candidate)) {
    record.attempts += 1;
    await record.save();
    throw httpError(400, "The verification code is incorrect.");
  }
  const user = await User.findOne({ email, isActive: true }).select("+passwordHash");
  if (!user) {
    await PasswordReset.deleteMany({ email });
    throw httpError(400, "The verification code is invalid or expired. Request a new code.");
  }
  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();
  await Promise.all([
    PasswordReset.deleteMany({ email }),
    AuthSession.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } })
  ]);
}
