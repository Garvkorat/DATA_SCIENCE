import { createHash } from "node:crypto";
import Activity from "../models/Activity.js";
import Company from "../models/Company.js";
import { httpError } from "../utils/httpError.js";
import { ACTIVITY_POINTS } from "../utils/activityRules.js";
import { buildCompanyScope } from "./companyService.js";
import { recalculateCompanyIntentScore } from "./intentScoringService.js";

function canViewActivities(user) {
 if (!["Admin", "Sales Manager", "Sales Representative"].includes(user.role)) throw httpError(403, "You do not have access to website activity history.");
}

async function resolveCompany(companyId) {
 if (!companyId) return { company: null, associationType: "none" };
 const company = await Company.findOne({ _id: companyId, isArchived: false }).select("_id");
 if (!company) throw httpError(400, "The selected demo company is unavailable.");
 // This association is explicitly simulated; it is not verified visitor identity.
 return { company: company._id, associationType: "simulated" };
}

async function saveOnce(payload) {
 try {
  const activity = await Activity.create({
   company: payload.company,
   associationType: payload.associationType,
   visitorId: payload.visitorId,
   sessionId: payload.sessionId,
   eventType: payload.eventType,
   page: payload.page,
   points: ACTIVITY_POINTS[payload.eventType],
   idempotencyKey: payload.idempotencyKey,
   eventAt: payload.eventAt
  });
  return { activity, duplicate: false };
 } catch (error) {
  if (error.code !== 11000) throw error;
  const activity = await Activity.findOne({ idempotencyKey: payload.idempotencyKey }).lean();
  if (!activity) throw error;
  return { activity, duplicate: true };
 }
}

export async function recordActivity(input) {
 const existing = await Activity.findOne({ idempotencyKey: input.idempotencyKey }).lean();
 if (existing) {
  if (existing.company) await recalculateCompanyIntentScore(existing.company);
  return { activity: existing, duplicate: true, repeatedVisitRecorded: false };
 }

 const linked = await resolveCompany(input.companyId);
 const priorSession = await Activity.exists({
  visitorId: input.visitorId,
  sessionId: { $ne: input.sessionId },
  eventType: { $ne: "repeated_visit" }
 });
 const saved = await saveOnce({
  ...input,
  company: linked.company,
  associationType: linked.associationType,
  eventAt: input.occurredAt
 });

 let repeatedVisitRecorded = false;
 if (!saved.duplicate && priorSession) {
  // A deterministic hash keeps the server-generated key within the schema limit.
  const repeatedKey = createHash("sha256").update(`repeat:${input.visitorId}:${input.sessionId}`).digest("hex");
  const repeated = await saveOnce({
   company: linked.company,
   associationType: linked.associationType,
   visitorId: input.visitorId,
   sessionId: input.sessionId,
   eventType: "repeated_visit",
   page: input.page,
   idempotencyKey: repeatedKey,
   eventAt: new Date()
  });
  repeatedVisitRecorded = !repeated.duplicate;
 }
 if (saved.activity.company) await recalculateCompanyIntentScore(saved.activity.company);
 return { activity: saved.activity, duplicate: saved.duplicate, repeatedVisitRecorded };
}

export async function listActivities(user, query) {
 canViewActivities(user);
 const page = query.page || 1, limit = query.limit || 20;
 const filter = {};
 if (user.role !== "Admin") {
  const companies = await Company.find({ ...buildCompanyScope(user), isArchived: false }).select("_id").lean();
  const ids = companies.map(company => company._id);
  filter.company = { $in: ids };
 }
 if (query.companyId) {
  if (filter.company?.$in && !filter.company.$in.some(id => String(id) === String(query.companyId))) {
   throw httpError(404, "Company activity not found.");
  }
  filter.company = query.companyId;
 }
 const [activities, total] = await Promise.all([
  Activity.find(filter).select("company eventType page points associationType eventAt createdAt").populate("company", "name").sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
  Activity.countDocuments(filter)
 ]);
 return {
  activities: activities.map(item => ({
   ...item,
   companyName: item.company?.name || (item.associationType === "simulated" ? "Unavailable company" : "Unassociated visitor"),
   company: item.company?._id || null
  })),
  pagination: { page, limit, total, totalPages: Math.ceil(total / limit), hasNextPage: page * limit < total, hasPreviousPage: page > 1 }
 };
}
