import "dotenv/config";
const required = ["MONGODB_URI", "JWT_SECRET", "CLIENT_ORIGIN"];
for (const key of required) if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
if (process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith("replace_")) throw new Error("JWT_SECRET must be a private random value of at least 32 characters.");
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || "15m";
const ttlMatch = /^(\\d+)(s|m|h|d)$/.exec(jwtExpiresIn);
if (!ttlMatch) throw new Error("JWT_EXPIRES_IN must use a value such as 15m, 1h, or 1d.");
const unitMs = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
export const env = Object.freeze({
 nodeEnv: process.env.NODE_ENV || "development",
 port: Number(process.env.PORT) || 5000,
 mongoUri: process.env.MONGODB_URI,
 jwtSecret: process.env.JWT_SECRET,
 jwtExpiresIn,
 jwtExpiresInMs: Number(ttlMatch[1]) * unitMs[ttlMatch[2]],
 clientOrigin: process.env.CLIENT_ORIGIN,
 publicRegistrationEnabled: process.env.PUBLIC_REGISTRATION_ENABLED === "true",
 bootstrapAdminName: process.env.BOOTSTRAP_ADMIN_NAME || "",
 bootstrapAdminEmail: process.env.BOOTSTRAP_ADMIN_EMAIL || "",
 bootstrapAdminPassword: process.env.BOOTSTRAP_ADMIN_PASSWORD || "",
 resendApiKey: process.env.RESEND_API_KEY || "",
 resendFrom: process.env.RESEND_FROM || "MarketPulse <onboarding@resend.dev>",
 smtpHost: process.env.SMTP_HOST || "",
 smtpPort: Number(process.env.SMTP_PORT) || 587,
 smtpSecure: process.env.SMTP_SECURE === "true",
 smtpUser: process.env.SMTP_USER || "",
 smtpPass: process.env.SMTP_PASS || "",
 smtpFrom: process.env.SMTP_FROM || process.env.SMTP_USER || ""
});
