import { Router } from "express";
import { getDatabaseStatus } from "../config/database.js";
const router = Router();
router.get("/", (req, res) => res.status(200).json({ success: true, message: "MarketPulse API is running.", data: { application: "MarketPulse", status: "ok", database: getDatabaseStatus() } }));
export default router;
