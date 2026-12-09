import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { requireCsrf } from "../middleware/csrf.js";
import { recalculateCompanyIntent } from "../controllers/intentController.js";

const router = Router();
router.use(authenticate);
router.post("/companies/:companyId/recalculate", authorize("Admin", "Sales Manager", "Sales Representative"), requireCsrf, recalculateCompanyIntent);
export default router;
