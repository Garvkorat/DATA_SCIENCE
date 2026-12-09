import "dotenv/config";
const required = ["MONGODB_URI", "JWT_SECRET", "CLIENT_ORIGIN"];
for (const key of required) if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
if (process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith("replace_")) throw new Error("JWT_SECRET must be a private random value of at least 32 characters.");
export const env = Object.freeze({
 nodeEnv: process.env.NODE_ENV || "development",
 port: Number(process.env.PORT) || 5000,
 mongoUri: process.env.MONGODB_URI,
 jwtSecret: process.env.JWT_SECRET,
 jwtExpiresIn: process.env.JWT_EXPIRES_IN || "15m",
 clientOrigin: process.env.CLIENT_ORIGIN,
 publicRegistrationEnabled: process.env.PUBLIC_REGISTRATION_ENABLED === "true",
 bootstrapAdminName: process.env.BOOTSTRAP_ADMIN_NAME || "",
 bootstrapAdminEmail: process.env.BOOTSTRAP_ADMIN_EMAIL || "",
 bootstrapAdminPassword: process.env.BOOTSTRAP_ADMIN_PASSWORD || ""
});