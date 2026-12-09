import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validateActivityBody, validateActivityQuery } from "../middleware/validateActivity.js";
import { createActivity, listActivities } from "../controllers/activityController.js";

const router = Router();
const ingestionLimiter = rateLimit({
 windowMs: 15 * 60 * 1000,
 limit: 60,
 standardHeaders: "draft-8",
 legacyHeaders: false,
 message: { success: false, message: "Too many website events. Please try again later." }
});

// Public, narrowly scoped ingestion: no private company data is returned.
router.post("/", ingestionLimiter, validateActivityBody, createActivity);

// Activity history is private and scoped to the signed-in user's permitted companies.
router.get("/", authenticate, authorize("Admin", "Sales Manager", "Sales Representative"), validateActivityQuery, listActivities);

export default router;
