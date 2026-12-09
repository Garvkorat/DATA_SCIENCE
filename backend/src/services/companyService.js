import mongoose from "mongoose";
import Company, { ACCOUNT_STATUSES, COMPANY_SIZES } from "../models/Company.js";
import User from "../models/User.js";
import { httpError } from "../utils/httpError.js";

const editableFields = ["name", "website", "industry", "location", "employeeCount", "annualRevenue", "companySize", "accountStatus"];
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const hasRole = (user, role) => user.role === role;
const idOf = value => String(value?._id || value);

export function buildCompanyScope(user) {
 if (hasRole(user, "Admin") || hasRole(user, "Marketing Manager")) return {};
 if (hasRole(user, "Sales Manager")) return user.teamId ? { teamId: user.teamId } : { _id: null };
 if (hasRole(user, "Sales Representative")) return { ownerUser: user._id };
 return { _id: null };
}

export function buildCompanyListFilter(user, query) {
 const filter = { ...buildCompanyScope(user), isArchived: query.includeArchived === "true" ? true : false };
 if (query.includeArchived === "all") delete filter.isArchived;
 if (query.search) {
  const pattern = new RegExp(escapeRegex(query.search.trim()), "i");
  filter.$or = [{ name: pattern }, { website: pattern }];
 }
 if (query.industry) filter.industry = new RegExp("^" + escapeRegex(query.industry.trim()) + "$", "i");
 if (query.location) filter.location = new RegExp(escapeRegex(query.location.trim()), "i");
 if (query.companySize) filter.companySize = query.companySize;
 if (query.accountStatus) filter.accountStatus = query.accountStatus;
 if (query.intentMin !== undefined || query.intentMax !== undefined) {
  filter.intentScore = {};
  if (query.intentMin !== undefined) filter.intentScore.$gte = Number(query.intentMin);
  if (query.intentMax !== undefined) filter.intentScore.$lte = Number(query.intentMax);
 }
 return filter;
}

function normalizeWebsite(value = "") {
 const website = String(value).trim();
 if (!website) return "";
 let parsed;
 try { parsed = new URL(/^https?:\/\//i.test(website) ? website : `https://${website}`); }
 catch { throw httpError(400, "Enter a valid website URL."); }
 if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname.includes(".") || parsed.username || parsed.password) {
  throw httpError(400, "Enter a valid website URL.");
 }
 return parsed.host.toLowerCase().replace(/^www\./, "") + parsed.pathname.replace(/\/$/, "") + parsed.search;
}

function normalizePayload(payload) {
 const clean = {};
 for (const key of editableFields) if (Object.hasOwn(payload, key)) clean[key] = payload[key];
 if (Object.hasOwn(clean, "name")) clean.name = String(clean.name).trim();
 if (Object.hasOwn(clean, "website")) clean.website = normalizeWebsite(clean.website);
 for (const key of ["industry", "location"]) if (Object.hasOwn(clean, key)) clean[key] = String(clean[key] ?? "").trim();
 return clean;
}

async function resolveOwner(user, requestedOwnerId) {
 if (!requestedOwnerId) return { ownerUser: user._id, teamId: user.teamId || null };
 if (!hasRole(user, "Admin") && !hasRole(user, "Sales Manager")) throw httpError(403, "You cannot assign a company to another owner.");
 if (!mongoose.isValidObjectId(requestedOwnerId)) throw httpError(400, "Invalid owner user ID.");
 const owner = await User.findOne({ _id: requestedOwnerId, isActive: true, role: "Sales Representative" }).select("_id teamId");
 if (!owner) throw httpError(400, "The selected company owner is unavailable.");
 if (hasRole(user, "Sales Manager") && (!user.teamId || idOf(owner.teamId) !== idOf(user.teamId))) {
  throw httpError(403, "You can assign companies only to Sales Representatives in your team.");
 }
 return { ownerUser: owner._id, teamId: owner.teamId || (hasRole(user, "Sales Manager") ? user.teamId : null) };
}

function assertCanManage(user) {
 if (!["Admin", "Sales Manager", "Sales Representative"].includes(user.role)) throw httpError(403, "You have read-only access to company accounts.");
}

export async function listAssignableOwners(user) {
 if (!["Admin", "Sales Manager"].includes(user.role)) throw httpError(403, "You cannot view assignable company owners.");
 const filter = { role: "Sales Representative", isActive: true };
 if (user.role === "Sales Manager") {
  if (!user.teamId) return [];
  filter.teamId = user.teamId;
 }
 return User.find(filter).select("name email teamId").sort({ name: 1 }).limit(200).lean();
}

export async function listCompanies(user, query) {
 const page = Number(query.page || 1), limit = Number(query.limit || 20);
 const sortBy = query.sortBy || "updatedAt", direction = query.sortOrder === "asc" ? 1 : -1;
 const filter = buildCompanyListFilter(user, query);
 const [companies, total] = await Promise.all([
  Company.find(filter).select("name website industry location employeeCount annualRevenue companySize accountStatus intentScore ownerUser teamId createdBy isArchived archivedAt createdAt updatedAt").populate("ownerUser", "name email role").sort({ [sortBy]: direction, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
  Company.countDocuments(filter)
 ]);
 return { companies, pagination: { page, limit, total, totalPages: Math.ceil(total / limit), hasNextPage: page * limit < total, hasPreviousPage: page > 1 } };
}

export async function getCompanyById(user, companyId) {
 if (!mongoose.isValidObjectId(companyId)) throw httpError(400, "Invalid company ID.");
 const company = await Company.findOne({ _id: companyId, ...buildCompanyScope(user) }).populate("ownerUser", "name email role").lean();
 if (!company) throw httpError(404, "Company not found.");
 if (company.isArchived && !["Admin", "Sales Manager"].includes(user.role)) throw httpError(404, "Company not found.");
 return company;
}

export async function createCompany(user, payload) {
 assertCanManage(user);
 const { ownerUserId, ...fields } = payload;
 const ownership = await resolveOwner(user, ownerUserId);
 const company = await Company.create({
  ...normalizePayload(fields), ...ownership, createdBy: user._id, updatedBy: user._id,
  // The trusted server initializes every new company score; clients cannot submit it.
  intentScore: 0
 });
 return company;
}

export async function updateCompany(user, companyId, payload) {
 assertCanManage(user);
 if (!mongoose.isValidObjectId(companyId)) throw httpError(400, "Invalid company ID.");
 const company = await Company.findOne({ _id: companyId, ...buildCompanyScope(user), isArchived: false });
 if (!company) throw httpError(404, "Company not found.");
 const { ownerUserId, ...fields } = payload;
 Object.assign(company, normalizePayload(fields));
 if (ownerUserId !== undefined) {
  if (!["Admin", "Sales Manager"].includes(user.role)) throw httpError(403, "Only Admin or Sales Manager can reassign a company.");
  const ownership = await resolveOwner(user, ownerUserId);
  company.ownerUser = ownership.ownerUser;
  company.teamId = ownership.teamId;
 }
 company.updatedBy = user._id;
 await company.save();
 return company;
}

export async function archiveCompany(user, companyId) {
 assertCanManage(user);
 if (!mongoose.isValidObjectId(companyId)) throw httpError(400, "Invalid company ID.");
 const company = await Company.findOne({ _id: companyId, ...buildCompanyScope(user), isArchived: false });
 if (!company) throw httpError(404, "Company not found.");
 company.isArchived = true;
 company.archivedAt = new Date();
 company.archivedBy = user._id;
 company.updatedBy = user._id;
 await company.save();
 return company;
}

export async function restoreCompany(user, companyId) {
 if (!["Admin", "Sales Manager"].includes(user.role)) throw httpError(403, "Only Admin or Sales Manager can restore a company.");
 if (!mongoose.isValidObjectId(companyId)) throw httpError(400, "Invalid company ID.");
 const company = await Company.findOne({ _id: companyId, ...buildCompanyScope(user), isArchived: true });
 if (!company) throw httpError(404, "Archived company not found.");
 company.isArchived = false;
 company.archivedAt = null;
 company.archivedBy = null;
 company.updatedBy = user._id;
 await company.save();
 return company;
}

export { ACCOUNT_STATUSES, COMPANY_SIZES };
