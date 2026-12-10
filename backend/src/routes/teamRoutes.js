import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { requireCsrf } from "../middleware/csrf.js";
import * as controller from "../controllers/teamController.js";

const router = Router();
router.use(authenticate, authorize("Admin"));
router.get("/", controller.list);
router.post("/", requireCsrf, controller.create);
router.patch("/:teamId", requireCsrf, controller.update);
router.put("/:teamId/members/:userId", requireCsrf, controller.assign);
router.delete("/:teamId/members/:userId", requireCsrf, controller.remove);
export default router;
