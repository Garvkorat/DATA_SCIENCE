import Company from "../models/Company.js";
import Contact from "../models/Contact.js";
import Lead from "../models/Lead.js";
import Campaign from "../models/Campaign.js";
import { buildCompanyScope } from "./companyService.js";
import { buildContactScope } from "./contactService.js";
import { buildLeadScope } from "./leadService.js";
import { normalizeAnalyticsRange, calculateDashboardMetrics } from "../utils/analyticsRules.js";
import { httpError } from "../utils/httpError.js";

const dateFilter = range => ({ createdAt: { $gte: range.startDate, $lte: range.endDate } });
const canSeeCrmSales = user => ["Admin", "Sales Manager", "Sales Representative"].includes(user.role);
const canSeeCampaigns = user => ["Admin", "Marketing Manager"].includes(user.role);

function leadAnalyticsPipeline(filter) {
  return [
    { $match: filter },
    { $facet: {
      totals: [{ $group: {
        _id: null,
        total: { $sum: 1 },
        converted: { $sum: { $cond: [{ $eq: ["$status", "Converted"] }, 1, 0] } },
        lost: { $sum: { $cond: [{ $eq: ["$status", "Lost"] }, 1, 0] } }
      } }],
      stages: [{ $group: { _id: "$status", count: { $sum: 1 }, value: { $sum: { $ifNull: ["$estimatedValue", 0] } } } }, { $sort: { _id: 1 } }],
      monthly: [
        { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ],
      representatives: [
        { $group: {
          _id: "$assignedTo",
          totalLeads: { $sum: 1 },
          convertedLeads: { $sum: { $cond: [{ $eq: ["$status", "Converted"] }, 1, 0] } }
        } },
        { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "representative" } },
        { $unwind: "$representative" },
        { $project: { _id: 0, representative: "$representative.name", totalLeads: 1, convertedLeads: 1 } },
        { $sort: { convertedLeads: -1, totalLeads: -1, representative: 1 } },
        { $limit: 10 }
      ]
    } }
  ];
}

function campaignPerformancePipeline(user, range) {
  return [
    { $match: {
      ...(user.role === "Marketing Manager" ? { createdBy: user._id } : {}),
      startsAt: { $lte: range.endDate },
      endsAt: { $gte: range.startDate }
    } },
    { $lookup: {
      from: "campaignaccounts",
      let: { campaignId: "$_id" },
      pipeline: [
        { $match: { $expr: { $and: [{ $eq: ["$campaign", "$$campaignId"] }, { $eq: ["$status", "Active"] }] } } },
        { $count: "count" }
      ],
      as: "audience"
    } },
    { $lookup: {
      from: "leads",
      let: { campaignId: "$_id" },
      pipeline: [
        { $match: { $expr: { $and: [{ $eq: ["$campaign", "$$campaignId"] }, { $eq: ["$isArchived", false] }] } } },
        { $group: {
          _id: null,
          total: { $sum: 1 },
          converted: { $sum: { $cond: [{ $eq: ["$status", "Converted"] }, 1, 0] } }
        } }
      ],
      as: "leadStats"
    } },
    { $project: {
      _id: 0,
      campaign: "$name",
      status: 1,
      targetCompanies: { $ifNull: [{ $arrayElemAt: ["$audience.count", 0] }, 0] },
      totalLeads: { $ifNull: [{ $arrayElemAt: ["$leadStats.total", 0] }, 0] },
      convertedLeads: { $ifNull: [{ $arrayElemAt: ["$leadStats.converted", 0] }, 0] }
    } },
    { $addFields: {
      conversionRate: {
        $cond: [{ $gt: ["$totalLeads", 0] }, { $multiply: [{ $divide: ["$convertedLeads", "$totalLeads"] }, 100] }, 0]
      }
    } },
    { $sort: { targetCompanies: -1, campaign: 1 } },
    { $limit: 10 }
  ];
}

export async function getDashboardAnalytics(user, query = {}) {
  if (!user?._id || !["Admin", "Sales Manager", "Sales Representative", "Marketing Manager"].includes(user.role)) {
    throw httpError(403, "You do not have permission to view analytics.");
  }
  const range = normalizeAnalyticsRange(query);
  const createdInRange = dateFilter(range);
  const companyFilter = { ...buildCompanyScope(user), isArchived: false, ...createdInRange };
  const canSeeSales = canSeeCrmSales(user);
  const canSeeMarketing = canSeeCampaigns(user);

  const jobs = [
    Company.aggregate([
      { $match: companyFilter },
      { $facet: {
        totals: [{ $count: "count" }],
        intent: [{ $match: { "intentScoreBreakdown.verifiedScore": { $gte: 70 } } }, { $count: "count" }],
        intentDistribution: [{ $group: { _id: "$intentCategory", count: { $sum: 1 } } }, { $sort: { _id: 1 } }],
        industries: [{ $group: { _id: { $ifNull: ["$industry", "Unspecified"] }, count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }, { $limit: 10 }]
      } }
    ]),
    canSeeSales
      ? Contact.aggregate([{ $match: { ...buildContactScope(user), isArchived: false, ...createdInRange } }, { $count: "count" }])
      : Promise.resolve(null),
    canSeeSales
      ? Lead.aggregate(leadAnalyticsPipeline({ ...buildLeadScope(user), isArchived: false, ...createdInRange }))
      : Promise.resolve(null),
    canSeeMarketing
      ? Campaign.aggregate([
          { $match: {
            ...(user.role === "Marketing Manager" ? { createdBy: user._id } : {}),
            status: "Active",
            startsAt: { $lte: range.endDate },
            endsAt: { $gte: range.startDate }
          } },
          { $count: "count" }
        ])
      : Promise.resolve(null),
    canSeeSales
      ? Lead.aggregate([
          { $match: { ...buildLeadScope(user), isArchived: false, status: { $nin: ["Converted", "Lost"] } } },
          { $group: { _id: null, value: { $sum: { $ifNull: ["$estimatedValue", 0] } }, valuedLeads: { $sum: { $cond: [{ $ne: ["$estimatedValue", null] }, 1, 0] } } } }
        ])
      : Promise.resolve(null),
    Company.aggregate([
      { $match: { ...buildCompanyScope(user), isArchived: false, "intentScoreBreakdown.verifiedScore": { $gte: 70 } } },
      { $project: { _id: 0, company: "$name", industry: 1, verifiedScore: "$intentScoreBreakdown.verifiedScore" } },
      { $sort: { verifiedScore: -1, company: 1 } },
      { $limit: 10 }
    ]),
    canSeeMarketing ? Campaign.aggregate(campaignPerformancePipeline(user, range)) : Promise.resolve(null)
  ];

  const [companyRows, contactRows, leadRows, campaignRows, pipelineRows, highIntentRows, campaignPerformanceRows] = await Promise.all(jobs);
  const company = companyRows[0] || {};
  const companyCount = company.totals?.[0]?.count || 0;
  const highIntentCount = company.intent?.[0]?.count || 0;
  const lead = leadRows?.[0] || {};
  const leadTotals = lead.totals?.[0] || {};
  const pipeline = pipelineRows?.[0] || {};

  const metrics = calculateDashboardMetrics({
    companies: companyCount,
    contacts: contactRows === null ? null : contactRows[0]?.count || 0,
    leads: leadRows === null ? null : leadTotals.total || 0,
    highIntentAccounts: highIntentCount,
    activeCampaigns: campaignRows === null ? null : campaignRows[0]?.count || 0,
    convertedLeads: leadRows === null ? null : leadTotals.converted || 0,
    lostLeads: leadRows === null ? null : leadTotals.lost || 0,
    openPipeline: pipelineRows === null ? null : pipeline.value || 0
  });

  return {
    range: { startDate: range.startDate, endDate: range.endDate },
    metrics,
    visibility: {
      companies: true,
      highIntentAccounts: true,
      contactsAndLeads: canSeeSales,
      campaigns: canSeeMarketing,
      openPipeline: canSeeSales
    },
    definitions: {
      totalCompanies: "Non-archived companies created within the selected date range and visible to the current role.",
      totalContacts: "Non-archived contacts created within the selected date range and visible to the current role. Null means this role cannot access CRM contacts.",
      totalLeads: "Non-archived leads created within the selected date range and visible to the current role.",
      highIntentAccounts: "Visible, non-archived companies whose persisted verifiedScore is at least 70. Simulated activity points are excluded.",
      activeCampaigns: "Campaigns with Active status whose scheduled window overlaps the selected date range; Marketing Managers see only campaigns they created. Null means campaign access is unavailable.",
      convertedLeads: "Visible, non-archived leads created within the selected date range whose current status is Converted.",
      conversionRate: "Converted / (Converted + Lost) × 100 for leads created in the selected date range. Open leads are excluded; zero when there are no closed outcomes.",
      estimatedOpenPipeline: "Current sum of estimatedValue for visible, non-archived leads not in Converted or Lost. This is a current snapshot and is not restricted by the selected creation date range."
    },
    charts: {
      leadStages: (lead.stages || []).map(row => ({ stage: row._id, count: row.count, estimatedValue: row.value })),
      leadsByMonth: (lead.monthly || []).map(row => ({ month: row._id, leads: row.count })),
      intentDistribution: (company.intentDistribution || []).map(row => ({ category: row._id, companies: row.count })),
      companiesByIndustry: (company.industries || []).map(row => ({ industry: row._id, companies: row.count })),
      highIntentCompanies: highIntentRows,
      campaignPerformance: campaignPerformanceRows || [],
      salesRepresentativePerformance: (lead.representatives || []).map(row => row)
    },
    pipeline: pipelineRows === null ? null : {
      estimatedValue: pipeline.value || 0,
      leadsWithEstimatedValue: pipeline.valuedLeads || 0
    }
  };
}
