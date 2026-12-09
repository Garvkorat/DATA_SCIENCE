import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { requireCsrf } from "../middleware/csrf.js";
import { validateCompanyBody, validateCompanyQuery } from "../middleware/validateCompany.js";
import { listAssignableOwners, listCompanies, createCompany, getCompany, updateCompany, archiveCompany, restoreCompany } from "../controllers/companyController.js";

const router = Router();
router.use(authenticate);
router.get("/", validateCompanyQuery, listCompanies);
router.get("/owners", authorize("Admin", "Sales Manager"), listAssignableOwners);
router.post("/", authorize("Admin", "Sales Manager", "Sales Representative"), requireCsrf, validateCompanyBody, createCompany);
router.get("/:companyId", getCompany);
router.put("/:companyId", authorize("Admin", "Sales Manager", "Sales Representative"), requireCsrf, validateCompanyBody, updateCompany);
router.delete("/:companyId", authorize("Admin", "Sales Manager", "Sales Representative"), requireCsrf, archiveCompany);
router.post("/:companyId/restore", authorize("Admin", "Sales Manager"), requireCsrf, restoreCompany);
export default router;
