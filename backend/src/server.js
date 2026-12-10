import { createServer } from "node:http";
import { env } from "./config/env.js";
import { connectDatabase, getDatabaseStatus } from "./config/database.js";
import app from "./app.js";
import { initializeSocketServer } from "./config/socket.js";
import { createDueSoonNotifications } from "./services/taskService.js";

async function startServer() {
  const httpServer = createServer(app);
  initializeSocketServer(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`MarketPulse API and Socket.IO listening on port ${env.port}`);
  });

  let databaseConnectionInProgress = false;

  async function connectDatabaseWhenAvailable() {
    if (databaseConnectionInProgress || getDatabaseStatus() === "connected") return;
    databaseConnectionInProgress = true;
    try {
      await connectDatabase();
      console.log("MarketPulse database readiness restored.");
      await createDueSoonNotifications().catch(error => {
        console.error("Initial due-soon notification scan failed:", error.message);
      });
    } catch (error) {
      console.error("MongoDB connection unavailable; API remains live and will retry:", error.message);
    } finally {
      databaseConnectionInProgress = false;
    }
  }

  await connectDatabaseWhenAvailable();

  const databaseRetryTimer = setInterval(() => {
    if (getDatabaseStatus() !== "connected") {
      void connectDatabaseWhenAvailable();
    }
  }, 30_000);
  databaseRetryTimer.unref();

  const reminderTimer = setInterval(() => {
    if (getDatabaseStatus() === "connected") {
      createDueSoonNotifications().catch(error => {
        console.error("Due-soon notification scan failed:", error.message);
      });
    }
  }, 60_000);
  reminderTimer.unref();
}

startServer().catch(error => {
  console.error("Unexpected MarketPulse startup failure:", error);
  process.exitCode = 1;
});
