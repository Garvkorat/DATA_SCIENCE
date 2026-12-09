import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";
import app from "./app.js";
async function startServer() { try { await connectDatabase(); app.listen(env.port, () => console.log(`MarketPulse API listening on http://localhost:${env.port}`)); } catch (error) { console.error("Failed to start MarketPulse:", error.message); process.exit(1); } }
startServer();
