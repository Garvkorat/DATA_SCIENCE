import test from "node:test";
import assert from "node:assert/strict";
import { calculateConversionRate, calculateDashboardMetrics, normalizeAnalyticsRange } from "../src/utils/analyticsRules.js";
import { buildCompanyScope } from "../src/services/companyService.js";
import { buildContactScope } from "../src/services/contactService.js";
import { buildLeadScope } from "../src/services/leadService.js";

test("date range defaults to the most recent 30 calendar days", () => {
  const now = new Date("2026-12-09T12:00:00.000Z");
  const range = normalizeAnalyticsRange({}, now);
  assert.equal(range.startDate.toISOString(), "2026-11-10T12:00:00.000Z");
  assert.equal(range.endDate.toISOString(), now.toISOString());
});

test("date-only end date includes the full day", () => {
  const range = normalizeAnalyticsRange({ startDate: "2026-12-01", endDate: "2026-12-09" });
  assert.equal(range.endDate.toISOString(), "2026-12-09T23:59:59.999Z");
});

test("rejects reversed, invalid and overlong date ranges", () => {
  assert.throws(() => normalizeAnalyticsRange({ startDate: "2026-12-10", endDate: "2026-12-09" }), /before or equal/);
  assert.throws(() => normalizeAnalyticsRange({ startDate: "not-a-date" }), /valid ISO dates/);
  assert.throws(() => normalizeAnalyticsRange({ startDate: "2024-01-01", endDate: "2026-01-01" }), /cannot exceed 366 days/);
});

test("conversion rate uses closed leads only and safely handles empty data", () => {
  assert.equal(calculateConversionRate(10, 5), 66.7);
  assert.equal(calculateConversionRate(0, 0), 0);
});

test("dashboard totals preserve null for metrics a role cannot access", () => {
  const result = calculateDashboardMetrics({ companies: 120, contacts: null, leads: null, highIntentAccounts: 12, activeCampaigns: null, convertedLeads: null, lostLeads: null, openPipeline: 0 });
  assert.deepEqual(result, {
    totalCompanies: 120, totalContacts: null, totalLeads: null, highIntentAccounts: 12,
    activeCampaigns: null, convertedLeads: null, conversionRate: null, estimatedOpenPipeline: 0
  });
  const restrictedPipeline = calculateDashboardMetrics({ companies: 0, openPipeline: null });
  assert.equal(restrictedPipeline.estimatedOpenPipeline, null);
});

test("admin sees all CRM data scopes", () => {
  const admin = { role: "Admin", _id: "admin" };
  assert.deepEqual(buildCompanyScope(admin), {});
  assert.deepEqual(buildContactScope(admin), {});
  assert.deepEqual(buildLeadScope(admin), {});
});

test("sales manager analytics inherit team-only visibility", () => {
  const manager = { role: "Sales Manager", _id: "manager", teamId: "team-1" };
  assert.deepEqual(buildCompanyScope(manager), { teamId: "team-1" });
  assert.deepEqual(buildContactScope(manager), { teamId: "team-1" });
  assert.deepEqual(buildLeadScope(manager), { teamId: "team-1" });
});

test("sales representative analytics inherit owned-company and assigned-lead visibility", () => {
  const rep = { role: "Sales Representative", _id: "rep-1" };
  assert.deepEqual(buildCompanyScope(rep), { ownerUser: "rep-1" });
  assert.deepEqual(buildContactScope(rep), { ownerUser: "rep-1" });
  assert.deepEqual(buildLeadScope(rep), { assignedTo: "rep-1" });
});

test("marketing manager can view company scope but not CRM contacts or leads", () => {
  const marketing = { role: "Marketing Manager", _id: "marketing-1" };
  assert.deepEqual(buildCompanyScope(marketing), {});
  assert.deepEqual(buildContactScope(marketing), { _id: null });
  assert.deepEqual(buildLeadScope(marketing), { _id: null });
});
