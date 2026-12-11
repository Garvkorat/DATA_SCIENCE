import "dotenv/config";
const hasVercelHost = Boolean(process.env.VERCEL || process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL);
const required = hasVercelHost ? ["MONGODB_URI", "JWT_SECRET"] : ["MONGODB_URI", "JWT_SECRET", "CLIENT_ORIGIN"];
for (const key of required) if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
if (process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith("replace_")) throw new Error("JWT_SECRET must be a private random value of at least 32 characters.");
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || "15m";
const ttlMatch = /^(\d+)(s|m|h|d)$/.exec(jwtExpiresIn);
if (!ttlMatch) throw new Error("JWT_EXPIRES_IN must use a value such as 15m, 1h, or 1d.");
const unitMs = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
const clientOrigins = (process.env.CLIENT_ORIGIN || "").split(",").map(origin => origin.trim()).filter(Boolean);
if (!clientOrigins.length && !hasVercelHost) throw new Error("CLIENT_ORIGIN must contain at least one allowed origin.");
const cookieSameSite = (process.env.COOKIE_SAME_SITE || "strict").toLowerCase();
if (!["strict", "lax", "none"].includes(cookieSameSite)) throw new Error("COOKIE_SAME_SITE must be one of: strict, lax, none.");
const trustProxyRaw = process.env.TRUST_PROXY;
const trustProxy = trustProxyRaw !== undefined ? (trustProxyRaw === "true" ? 1 : trustProxyRaw === "false" ? false : Number(trustProxyRaw) || false) : (process.env.NODE_ENV === "production" ? 1 : false);
export const env = Object.freeze({
 nodeEnv: process.env.NODE_ENV || "development",
 port: Number(process.env.PORT) || 5000,
 mongoUri: process.env.MONGODB_URI,
 jwtSecret: process.env.JWT_SECRET,
 jwtExpiresIn,
 jwtExpiresInMs: Number(ttlMatch[1]) * unitMs[ttlMatch[2]],
 clientOrigin: clientOrigins.length <= 1 ? (clientOrigins[0] || "") : clientOrigins,
 cookieSameSite,
 trustProxy,
 publicRegistrationEnabled: process.env.PUBLIC_REGISTRATION_ENABLED === "true",
 bootstrapAdminName: process.env.BOOTSTRAP_ADMIN_NAME || "",
 bootstrapAdminEmail: process.env.BOOTSTRAP_ADMIN_EMAIL || "",
 bootstrapAdminPassword: process.env.BOOTSTRAP_ADMIN_PASSWORD || ""
});