export function buildCampaignCriteriaFilter(criteria = {}) {
 const escape = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
 const filter = { isArchived: false, intentScore: { $gte: criteria.minIntentScore ?? 0 } };
 if (criteria.industry) filter.industry = new RegExp("^" + escape(criteria.industry) + "$", "i");
 if (criteria.location) filter.location = new RegExp(escape(criteria.location), "i");
 if (criteria.companySizes?.length) filter.companySize = { $in: criteria.companySizes };
 if (criteria.accountStatuses?.length) filter.accountStatus = { $in: criteria.accountStatuses };
 return filter;
}
export function calculateCampaignConversionRate(converted, enquiries) {
 if (!Number.isInteger(converted) || !Number.isInteger(enquiries) || converted < 0 || enquiries < 0 || converted > enquiries) throw new RangeError("Campaign conversion counts must be non-negative integers and conversions cannot exceed enquiries.");
 return enquiries ? Number((converted / enquiries * 100).toFixed(2)) : 0;
}
