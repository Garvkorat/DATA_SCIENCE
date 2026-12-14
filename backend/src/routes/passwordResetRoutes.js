import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requestResetCode, resetPasswordWithCode } from "../controllers/passwordResetController.js";
import { requireCsrf } from "../middleware/csrf.js";

const router = Router();
const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many password reset attempts. Try again in 15 minutes." }
});
router.post("/request-code", resetLimiter, requireCsrf, requestResetCode);
router.post("/verify-and-reset", resetLimiter, requireCsrf, resetPasswordWithCode);
export default router;
