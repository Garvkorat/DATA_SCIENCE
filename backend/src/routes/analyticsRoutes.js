import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { validateAnalyticsQuery } from "../middleware/validateAnalytics.js";
import { dashboard } from "../controllers/analyticsController.js";

const router = Router();
router.use(authenticate);
router.get("/dashboard", validateAnalyticsQuery, dashboard);
export default router;
