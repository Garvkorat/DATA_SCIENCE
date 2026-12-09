import mongoose from "mongoose";
import Campaign from "../models/Campaign.js";
import CampaignAccount from "../models/CampaignAccount.js";
import Company from "../models/Company.js";
import Contact from "../models/Contact.js";
import Lead from "../models/Lead.js";
import { httpError } from "../utils/httpError.js";
import { buildCampaignCriteriaFilter, calculateCampaignConversionRate } from "../utils/campaignRules.js";
const canManage = user => user.role === "Marketing Manager";
function assertManager(user) { if (!canManage(user)) throw httpError(403, "Only a Marketing Manager can create or change campaigns."); }
export async function selectEligibleCompanies(criteria) {
 return Company.find(buildCampaignCriteriaFilter(criteria)).select("_id name industry location companySize accountStatus intentScore intentScoreBreakdown.simulatedActivityCount").sort({ intentScore: -1, name: 1 }).lean();
}
async function syncAudience(campaign, criteria) {
 const eligible = await selectEligibleCompanies(criteria);
 const now = new Date();
 if (eligible.length) {
  await CampaignAccount.bulkWrite(eligible.map(company => ({
   updateOne: {
    filter: { campaign: campaign._id, company: company._id },
    update: { $set: { status: "Active", selectedIntentScore: company.intentScore, includesSimulatedIntentSignals: (company.intentScoreBreakdown?.simulatedActivityCount || 0) > 0, removedAt: null }, $setOnInsert: { selectedAt: now } },
    upsert: true
   }
  })), { ordered: false });
  await CampaignAccount.updateMany({ campaign: campaign._id, status: "Active", company: { $nin: eligible.map(c => c._id) } }, { $set: { status: "Removed", removedAt: now } });
 } else {
  await CampaignAccount.updateMany({ campaign: campaign._id, status: "Active" }, { $set: { status: "Removed", removedAt: now } });
 }
 return eligible.length;
}
function managerScope(user) { return user.role === "Marketing Manager" ? { createdBy: user._id } : {}; }
export async function listCampaigns(user, query) {
 if (!["Admin", "Marketing Manager"].includes(user.role)) throw httpError(403, "Campaign access is restricted to Marketing Managers and Admins.");
 const filter = { ...managerScope(user) };
 if (query.status) filter.status = query.status;
 const [campaigns, total] = await Promise.all([
  Campaign.find(filter).sort({ updatedAt: -1 }).skip((query.page - 1) * query.limit).limit(query.limit).lean(),
  Campaign.countDocuments(filter)
 ]);
 const ids = campaigns.map(c => c._id);
 const counts = ids.length ? await CampaignAccount.aggregate([{ $match: { campaign: { $in: ids }, status: "Active" } }, { $group: { _id: "$campaign", count: { $sum: 1 } } }]) : [];
 const countMap = new Map(counts.map(x => [String(x._id), x.count]));
 return { campaigns: campaigns.map(c => ({ ...c, audienceCount: countMap.get(String(c._id)) || 0 })), pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}
async function accessibleCampaign(user, id) {
 if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid campaign ID.");
 if (!["Admin", "Marketing Manager"].includes(user.role)) throw httpError(403, "Campaign access is restricted to Marketing Managers and Admins.");
 const filter = { _id: id, ...managerScope(user) };
 const campaign = await Campaign.findOne(filter).lean();
 if (!campaign) throw httpError(404, "Campaign not found.");
 return campaign;
}
export async function createCampaign(user, payload) {
 assertManager(user);
 const campaign = await Campaign.create({ ...payload, createdBy: user._id, updatedBy: user._id });
 const audienceCount = await syncAudience(campaign, campaign.targetCriteria);
 return { campaign: campaign.toObject(), audienceCount };
}
export async function updateCampaign(user, id, payload) {
 assertManager(user);
 const campaign = await Campaign.findOne({ _id: id, createdBy: user._id });
 if (!campaign) throw httpError(404, "Campaign not found.");
 if (["Completed", "Archived"].includes(campaign.status)) throw httpError(409, "Completed or archived campaigns cannot be edited.");
 const nextStart = payload.startsAt ?? campaign.startsAt, nextEnd = payload.endsAt ?? campaign.endsAt;
 if (nextEnd <= nextStart) throw httpError(400, "endsAt must be later than startsAt.");
 Object.assign(campaign, payload, { updatedBy: user._id });
 await campaign.save();
 const audienceCount = payload.targetCriteria ? await syncAudience(campaign, campaign.targetCriteria) : await CampaignAccount.countDocuments({ campaign: campaign._id, status: "Active" });
 return { campaign: campaign.toObject(), audienceCount };
}
export async function getCampaign(user, id) {
 const campaign = await accessibleCampaign(user, id);
 const [audienceCount, targetedContacts] = await Promise.all([
  CampaignAccount.countDocuments({ campaign: campaign._id, status: "Active" }),
  CampaignAccount.aggregate([{ $match: { campaign: campaign._id, status: "Active" } }, { $lookup: { from: "contacts", localField: "company", foreignField: "company", as: "contacts" } }, { $unwind: "$contacts" }, { $match: { "contacts.isArchived": false } }, { $count: "count" }])
 ]);
 return { ...campaign, audienceCount, targetedContacts: targetedContacts[0]?.count || 0 };
}
export async function listCampaignAccounts(user, id, query) {
 const campaign = await accessibleCampaign(user, id);
 const filter = { campaign: campaign._id, status: "Active" };
 const [memberships, total] = await Promise.all([
  CampaignAccount.find(filter).populate("company", "name industry location companySize accountStatus intentScore").sort({ selectedIntentScore: -1, selectedAt: -1 }).skip((query.page - 1) * query.limit).limit(query.limit).lean(),
  CampaignAccount.countDocuments(filter)
 ]);
 return { memberships, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}
export async function getCampaignPerformance(user, id) {
 const campaign = await accessibleCampaign(user, id);
 const [targetedCompanies, targetedContacts, enquiries, convertedLeads, simulatedIntentAudienceCount] = await Promise.all([
  CampaignAccount.countDocuments({ campaign: campaign._id, status: "Active" }),
  CampaignAccount.aggregate([{ $match: { campaign: campaign._id, status: "Active" } }, { $lookup: { from: "contacts", localField: "company", foreignField: "company", as: "contactDocs" } }, { $unwind: "$contactDocs" }, { $match: { "contactDocs.isArchived": false } }, { $count: "count" }]),
  Lead.countDocuments({ campaign: campaign._id, isArchived: false }),
  Lead.countDocuments({ campaign: campaign._id, status: "Converted", isArchived: false }),
  CampaignAccount.countDocuments({ campaign: campaign._id, status: "Active", includesSimulatedIntentSignals: true })
 ]);
 return {
  targetedCompanies, targetedContacts: targetedContacts[0]?.count || 0, enquiries, convertedLeads, simulatedIntentAudienceCount,
  conversionRate: calculateCampaignConversionRate(convertedLeads, enquiries),
  attributionDefinition: "An enquiry is a non-archived Lead explicitly created with this campaign while the company is an active member and the campaign is Active within its date window. A conversion is one of those Leads with status Converted.",
  resultsLabel: (simulatedIntentAudienceCount ? simulatedIntentAudienceCount + " targeted companies have intent scores that include simulated website activity. " : "No targeted company currently has simulated website activity in its intent-score breakdown. ") + "Lead attribution counts are recorded CRM data only; email opens, clicks, ad impressions, and paid-media results are not tracked."
 };
}
export async function refreshCampaignAudience(user, id) {
 assertManager(user);
 const campaign = await Campaign.findOne({ _id: id, createdBy: user._id });
 if (!campaign) throw httpError(404, "Campaign not found.");
 if (["Completed", "Archived"].includes(campaign.status)) throw httpError(409, "Completed or archived campaigns cannot refresh their audience.");
 const audienceCount = await syncAudience(campaign, campaign.targetCriteria);
 return { audienceCount };
}
export async function validateCampaignAttribution(user, campaignId, companyId) {
 if (!campaignId) return null;
 if (!mongoose.isValidObjectId(campaignId)) throw httpError(400, "Invalid campaign ID.");
 const campaign = await Campaign.findOne({ _id: campaignId, status: "Active", startsAt: { $lte: new Date() }, endsAt: { $gte: new Date() } }).select("_id");
 if (!campaign) throw httpError(400, "Campaign attribution requires an active campaign within its date window.");
 const membership = await CampaignAccount.findOne({ campaign: campaign._id, company: companyId, status: "Active" }).select("_id");
 if (!membership) throw httpError(400, "The company is not an active member of this campaign.");
 return { campaign: campaign._id, campaignAccount: membership._id, campaignAttributionType: "manual" };
}

export async function archiveCampaign(user, id) {
 assertManager(user);
 const campaign = await Campaign.findOne({ _id: id, createdBy: user._id });
 if (!campaign) throw httpError(404, "Campaign not found.");
 if (campaign.status === "Archived") throw httpError(409, "Campaign is already archived.");
 campaign.status = "Archived";
 campaign.updatedBy = user._id;
 await campaign.save();
 return campaign;
}

export async function listAttributionOptions(user, companyId) {
 if (!mongoose.isValidObjectId(companyId)) throw httpError(400, "Invalid company ID.");
 const scope = user.role === "Admin" || user.role === "Marketing Manager" ? {} :
  user.role === "Sales Manager" ? (user.teamId ? { teamId: user.teamId } : { _id: null }) :
  user.role === "Sales Representative" ? { ownerUser: user._id } : { _id: null };
 const company = await Company.findOne({ _id: companyId, isArchived: false, ...scope }).select("_id");
 if (!company) throw httpError(404, "Company not found.");
 const rows = await CampaignAccount.find({ company: company._id, status: "Active" }).populate({
  path: "campaign",
  match: { status: "Active", startsAt: { $lte: new Date() }, endsAt: { $gte: new Date() } },
  select: "name startsAt endsAt"
 }).lean();
 return rows.filter(row => row.campaign).map(row => ({ _id: row.campaign._id, name: row.campaign.name }));
}
