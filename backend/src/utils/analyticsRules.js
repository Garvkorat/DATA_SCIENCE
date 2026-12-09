export const ANALYTICS_MAX_RANGE_DAYS = 366;

export function normalizeAnalyticsRange(query = {}, now = new Date()) {
  const end = query.endDate ? new Date(query.endDate) : new Date(now);
  const start = query.startDate ? new Date(query.startDate) : new Date(end.getTime() - 29 * 86400000);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) {
    const error = new Error("startDate and endDate must be valid ISO dates.");
    error.statusCode = 400;
    throw error;
  }
  if (start > end) {
    const error = new Error("startDate must be before or equal to endDate.");
    error.statusCode = 400;
    throw error;
  }
  if (end.getTime() - start.getTime() > ANALYTICS_MAX_RANGE_DAYS * 86400000) {
    const error = new Error("Date range cannot exceed 366 days.");
    error.statusCode = 400;
    throw error;
  }
  // Include the complete end date when the caller supplies a date-only value.
  if (query.endDate && /^\d{4}-\d{2}-\d{2}$/.test(query.endDate)) end.setUTCHours(23, 59, 59, 999);
  return { startDate: start, endDate: end };
}

export function calculateConversionRate(converted = 0, lost = 0) {
  const closed = converted + lost;
  return closed === 0 ? 0 : Number(((converted / closed) * 100).toFixed(1));
}

export function calculateDashboardMetrics({ companies = 0, contacts = null, leads = null, highIntentAccounts = 0, activeCampaigns = null, convertedLeads = null, lostLeads = null, openPipeline = 0 }) {
  return {
    totalCompanies: companies,
    totalContacts: contacts,
    totalLeads: leads,
    highIntentAccounts,
    activeCampaigns,
    convertedLeads,
    conversionRate: convertedLeads === null || lostLeads === null ? null : calculateConversionRate(convertedLeads, lostLeads),
    estimatedOpenPipeline: openPipeline === null ? null : Number(openPipeline || 0)
  };
}
