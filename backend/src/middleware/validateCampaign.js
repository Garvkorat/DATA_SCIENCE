import mongoose from "mongoose";
import { httpError } from "../utils/httpError.js";
import { CAMPAIGN_STATUSES } from "../models/Campaign.js";
const sizes = ["Startup", "Small", "Medium", "Large", "Enterprise"];
const accountStatuses = ["Prospect", "Active", "Customer", "Inactive", "Churned"];
const allowed = ["name", "description", "targetCriteria", "startsAt", "endsAt", "status"];
function date(value, field) { const d = new Date(value); if (!value || Number.isNaN(d.getTime())) throw httpError(400, field + " must be a valid date."); return d; }
function validateBody(req, _res, next) {
 try {
  const b = req.body;
  if (!b || typeof b !== "object" || Array.isArray(b)) throw httpError(400, "A valid JSON body is required.");
  const extra = Object.keys(b).find(k => !allowed.includes(k));
  if (extra) throw httpError(400, "Unexpected or protected field: " + extra + ".");
  const out = {};
  if (b.name !== undefined || req.method === "POST") {
   if (typeof b.name !== "string" || b.name.trim().length < 3 || b.name.trim().length > 120) throw httpError(400, "Campaign name must contain 3–120 characters.");
   out.name = b.name.trim();
  }
  if (b.description !== undefined) {
   if (typeof b.description !== "string" || b.description.length > 2000) throw httpError(400, "Description must be at most 2000 characters.");
   out.description = b.description.trim();
  }
  if (b.targetCriteria !== undefined || req.method === "POST") {
   const c = b.targetCriteria ?? {};
   if (!c || typeof c !== "object" || Array.isArray(c)) throw httpError(400, "targetCriteria must be an object.");
   const extraCriteria = Object.keys(c).find(k => !["industry", "location", "minIntentScore", "companySizes", "accountStatuses"].includes(k));
   if (extraCriteria) throw httpError(400, "Unsupported target criterion: " + extraCriteria + ".");
   const criteria = {};
   for (const k of ["industry", "location"]) {
    if (c[k] !== undefined) {
     if (typeof c[k] !== "string" || c[k].trim().length > (k === "industry" ? 80 : 120)) throw httpError(400, k + " must be valid text.");
     criteria[k] = c[k].trim();
    }
   }
   if (c.minIntentScore !== undefined) {
    const n = Number(c.minIntentScore);
    if (!Number.isInteger(n) || n < 0 || n > 100) throw httpError(400, "minIntentScore must be an integer from 0 to 100.");
    criteria.minIntentScore = n;
   }
   for (const [key, values] of [["companySizes", sizes], ["accountStatuses", accountStatuses]]) {
    if (c[key] !== undefined) {
     if (!Array.isArray(c[key]) || c[key].length > values.length || c[key].some(v => !values.includes(v)) || new Set(c[key]).size !== c[key].length) throw httpError(400, "Invalid " + key + ".");
     criteria[key] = c[key];
    }
   }
   out.targetCriteria = criteria;
  }
  if (b.startsAt !== undefined || req.method === "POST") out.startsAt = date(b.startsAt, "startsAt");
  if (b.endsAt !== undefined || req.method === "POST") out.endsAt = date(b.endsAt, "endsAt");
  if (out.startsAt && out.endsAt && out.endsAt <= out.startsAt) throw httpError(400, "endsAt must be later than startsAt.");
  if (b.status !== undefined) {
   if (!CAMPAIGN_STATUSES.includes(b.status)) throw httpError(400, "Invalid campaign status.");
   out.status = b.status;
  }
  req.validatedBody = out;
  next();
 } catch (error) { next(error); }
}
function validateId(req, _res, next) {
 if (!mongoose.isValidObjectId(req.params.campaignId)) return next(httpError(400, "Invalid campaign ID."));
 next();
}
function validateQuery(req, _res, next) {
 try {
  const extra = Object.keys(req.query).find(k => !["page", "limit", "status"].includes(k));
  if (extra) throw httpError(400, "Unsupported query parameter: " + extra + ".");
  const page = Number(req.query.page || 1), limit = Number(req.query.limit || 20);
  if (!Number.isInteger(page) || page < 1 || page > 10000 || !Number.isInteger(limit) || limit < 1 || limit > 100) throw httpError(400, "page must be 1–10000 and limit must be 1–100.");
  if (req.query.status && !CAMPAIGN_STATUSES.includes(req.query.status)) throw httpError(400, "Invalid campaign status.");
  req.validatedQuery = { page, limit, status: req.query.status };
  next();
 } catch (error) { next(error); }
}
export { validateBody as validateCampaignBody, validateId as validateCampaignId, validateQuery as validateCampaignQuery };

export function validateAttributionQuery(req, _res, next) {
 try {
  const extra = Object.keys(req.query).find(key => key !== "companyId");
  if (extra) throw httpError(400, "Unsupported query parameter: " + extra + ".");
  if (typeof req.query.companyId !== "string" || !mongoose.isValidObjectId(req.query.companyId)) throw httpError(400, "A valid companyId is required.");
  req.validatedQuery = { companyId: req.query.companyId };
  next();
 } catch (error) { next(error); }
}
