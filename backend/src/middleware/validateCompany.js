import mongoose from "mongoose";
import { httpError } from "../utils/httpError.js";
import { ACCOUNT_STATUSES, COMPANY_SIZES } from "../models/Company.js";

const bodyFields = ["name", "website", "industry", "location", "employeeCount", "annualRevenue", "companySize", "accountStatus", "ownerUserId"];
const queryFields = ["search", "industry", "location", "companySize", "accountStatus", "intentMin", "intentMax", "page", "limit", "sortBy", "sortOrder", "includeArchived"];
const sortFields = ["name", "industry", "location", "employeeCount", "annualRevenue", "companySize", "accountStatus", "intentScore", "createdAt", "updatedAt"];
const text = (value, field, max) => {
 if (typeof value !== "string" || value.trim().length > max) throw httpError(400, `${field} must be text of at most ${max} characters.`);
 return value.trim();
};
const numeric = (value, field, min, max, integer = false) => {
 if (value === null || value === "") return null;
 const number = Number(value);
 if (!Number.isFinite(number) || number < min || number > max || (integer && !Number.isInteger(number))) throw httpError(400, `${field} must be a valid number between ${min} and ${max}.`);
 return number;
};

export function validateCompanyBody(req, _res, next) {
 try {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) throw httpError(400, "A valid JSON body is required.");
  const unknown = Object.keys(body).filter(key => !bodyFields.includes(key));
  if (unknown.length) throw httpError(400, `Unexpected or protected field: ${unknown[0]}.`);
  if (req.method === "POST" && (!body.name || typeof body.name !== "string" || body.name.trim().length < 2)) throw httpError(400, "Company name must contain at least 2 characters.");
  const clean = {};
  for (const key of ["name", "website", "industry", "location"]) if (Object.hasOwn(body, key)) clean[key] = text(body[key], key, ({ name: 160, website: 253, industry: 80, location: 120 })[key]);
  if (Object.hasOwn(body, "employeeCount")) clean.employeeCount = numeric(body.employeeCount, "employeeCount", 0, 100000000, true);
  if (Object.hasOwn(body, "annualRevenue")) clean.annualRevenue = numeric(body.annualRevenue, "annualRevenue", 0, Number.MAX_SAFE_INTEGER);
  if (Object.hasOwn(body, "companySize")) {
   if (!COMPANY_SIZES.includes(body.companySize)) throw httpError(400, "Invalid companySize.");
   clean.companySize = body.companySize;
  }
  if (Object.hasOwn(body, "accountStatus")) {
   if (!ACCOUNT_STATUSES.includes(body.accountStatus)) throw httpError(400, "Invalid accountStatus.");
   clean.accountStatus = body.accountStatus;
  }
  if (Object.hasOwn(body, "ownerUserId")) {
   if (typeof body.ownerUserId !== "string" || !mongoose.isValidObjectId(body.ownerUserId)) throw httpError(400, "Invalid ownerUserId.");
   clean.ownerUserId = body.ownerUserId;
  }
  req.validatedBody = clean;
  next();
 } catch (error) { next(error); }
}

export function validateCompanyQuery(req, _res, next) {
 try {
  const unknown = Object.keys(req.query).filter(key => !queryFields.includes(key));
  if (unknown.length) throw httpError(400, `Unsupported query parameter: ${unknown[0]}.`);
  const query = {};
  for (const key of ["search", "industry", "location"]) if (req.query[key] !== undefined) query[key] = text(req.query[key], key, key === "search" ? 100 : 120);
  if (req.query.companySize !== undefined) {
   if (!COMPANY_SIZES.includes(req.query.companySize)) throw httpError(400, "Invalid companySize filter.");
   query.companySize = req.query.companySize;
  }
  if (req.query.accountStatus !== undefined) {
   if (!ACCOUNT_STATUSES.includes(req.query.accountStatus)) throw httpError(400, "Invalid accountStatus filter.");
   query.accountStatus = req.query.accountStatus;
  }
  if (req.query.intentMin !== undefined) query.intentMin = numeric(req.query.intentMin, "intentMin", 0, 100);
  if (req.query.intentMax !== undefined) query.intentMax = numeric(req.query.intentMax, "intentMax", 0, 100);
  if (query.intentMin !== undefined && query.intentMax !== undefined && query.intentMin > query.intentMax) throw httpError(400, "intentMin cannot be greater than intentMax.");
  for (const key of ["page", "limit"]) {
   if (req.query[key] !== undefined) {
    const value = numeric(req.query[key], key, 1, key === "page" ? 10000 : 100, true);
    query[key] = value;
   }
  }
  if (query.limit === undefined) query.limit = 20;
  if (query.page === undefined) query.page = 1;
  if (req.query.sortBy !== undefined) {
   if (!sortFields.includes(req.query.sortBy)) throw httpError(400, "Unsupported sortBy field.");
   query.sortBy = req.query.sortBy;
  }
  if (req.query.sortOrder !== undefined) {
   if (!["asc", "desc"].includes(req.query.sortOrder)) throw httpError(400, "sortOrder must be asc or desc.");
   query.sortOrder = req.query.sortOrder;
  }
  if (req.query.includeArchived !== undefined) {
   if (!["true", "false", "all"].includes(req.query.includeArchived)) throw httpError(400, "includeArchived must be true, false, or all.");
   if (req.query.includeArchived !== "false" && !["Admin", "Sales Manager"].includes(req.user.role)) throw httpError(403, "You cannot view archived companies.");
   query.includeArchived = req.query.includeArchived;
  }
  req.validatedQuery = query;
  next();
 } catch (error) { next(error); }
}
