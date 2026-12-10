import { Router } from "express";
import { getDatabaseStatus } from "../config/database.js";

const router = Router();

function databaseReadiness(res) {
  const database = getDatabaseStatus();
  const ready = database === "connected";
  return res.status(ready ? 200 : 503).json({
    success: ready,
    message: ready ? "MarketPulse API is ready." : "MarketPulse API is not ready.",
    data: { application: "MarketPulse", status: ready ? "ready" : "not_ready", database }
  });
}

router.get("/live", (_req, res) => {
  res.status(200).json({ success: true, data: { application: "MarketPulse", status: "alive" } });
});
router.get("/ready", (_req, res) => databaseReadiness(res));
router.get("/", (_req, res) => databaseReadiness(res));

export default router;
