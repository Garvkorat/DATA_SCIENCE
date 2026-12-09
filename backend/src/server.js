import { createServer } from "node:http";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";
import app from "./app.js";
import { initializeSocketServer } from "./config/socket.js";
import { startTaskReminderWorker } from "./services/taskReminderService.js";
async function startServer() {
 try {
  await connectDatabase();
  const httpServer = createServer(app);
  initializeSocketServer(httpServer);
  startTaskReminderWorker();
  httpServer.listen(env.port, () => console.log("MarketPulse API and Socket.IO listening on http://localhost:" + env.port));
 } catch (error) { console.error("Failed to start MarketPulse:", error.message); process.exit(1); }
}
startServer();
