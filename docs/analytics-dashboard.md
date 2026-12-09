# Phase 9 — Analytics Dashboard

## Overview

The dashboard is backed by persisted MongoDB documents. The browser does not calculate KPI totals and does not ship demonstration numbers. The API uses Mongoose aggregation pipelines and applies the same record scopes used by the Company, Contact and Lead modules.

## Endpoint

`GET /api/analytics/dashboard?startDate=2026-11-10&endDate=2026-12-09`

- Authentication: required; existing HttpOnly JWT cookie and session middleware.
- Date parameters: optional ISO date or date-time values.
- Default range: current time and the preceding 29 days.
- Maximum range: 366 days.
- The end date in YYYY-MM-DD form includes the full UTC day.
- Unknown query parameters and invalid/reversed/overlong ranges return HTTP 400.
- Response contains `range`, `metrics`, `visibility`, `definitions`, `charts`, and `pipeline`.

## KPI definitions and formulas

| KPI | Source and rule |
|---|---|
| Total companies | Count non-archived Company documents created within the selected range and visible to the current user. |
| Total contacts | Count non-archived Contact documents created within the selected range and visible to the current user. Unavailable to Marketing Manager. |
| Total leads | Count non-archived Lead documents created within the selected range and visible to the current user. Unavailable to Marketing Manager. |
| High-intent accounts | Count visible, non-archived companies created within the selected range where `intentScoreBreakdown.verifiedScore >= 70`. Simulated activity points are excluded. |
| Active campaigns | Count campaigns with status Active whose `startsAt/endsAt` schedule overlaps the selected range. Admin sees all; Marketing Manager sees campaigns they created. Unavailable to sales roles. |
| Converted leads | Count visible leads created within the selected range whose current status is Converted. |
| Conversion rate | `converted / (converted + lost) * 100`. Only closed outcomes are in the denominator; open leads are excluded. Returns 0 when there are no closed leads. |
| Estimated open pipeline | Current sum of `estimatedValue` for all visible, non-archived leads not in Converted or Lost. This is a point-in-time value and is not restricted by the selected creation-date range. Missing estimates contribute zero. |

A role-restricted metric is returned as `null`, not zero. This distinguishes “not authorized” from “authorized but no records”.

## Role visibility

- **Admin:** all companies, contacts, leads and campaigns.
- **Sales Manager:** companies and contacts in their team; leads in their team; no campaign access.
- **Sales Representative:** companies and contacts they own; leads assigned to them; no campaign access.
- **Marketing Manager:** company and intent analytics; campaigns they created; no contact, lead, conversion or pipeline access.

The implementation imports `buildCompanyScope`, `buildContactScope` and `buildLeadScope` from the existing services. It does not accept a team ID or owner ID from the browser. Role visibility is enforced inside MongoDB filters, not only in React.

## Aggregation pipeline walkthrough

### Companies

1. `$match` filters by the existing company scope, `isArchived: false`, and selected `createdAt` range.
2. `$facet` runs three independent sub-pipelines over that already-scoped set:
   - `totals`: `$count` for total companies.
   - `intent`: match verified score >= 70, then count high-intent accounts.
   - `intentDistribution`: group by stored intent category and count.

### Contacts

A scoped Contact aggregation applies the existing contact scope, excludes archived records, applies the creation-date range, then counts.

### Leads

A scoped Lead aggregation uses `$facet`:
- `totals` groups once to calculate total, converted and lost.
- `stages` groups by current status for the pipeline-stage chart.
- `monthly` groups by `createdAt` formatted as YYYY-MM for the trend chart.

A separate current-snapshot pipeline sums the estimated values of all open, visible leads. It is run independently from the date-filtered chart aggregation. It does not use the date-range filter because the KPI is the current open pipeline, not the value of leads newly created during that period.

### Campaigns

Campaign aggregation matches the role scope, Active status and schedule overlap, then counts. It does not report email opens, clicks, ad impressions or marketing attribution that the application does not persist.

## Frontend

- `DashboardPage.jsx` loads `GET /api/analytics/dashboard` through the shared Axios API client.
- Date inputs filter the report range.
- KPI cards display counts, conversion rate and INR pipeline value.
- Recharts displays lead counts by stage, lead creation trend and intent-category distribution.
- Null metrics display “Not available”; empty chart arrays display an empty state.
- Loading, API error and retry states are handled.
- Existing NotificationBell and role-appropriate module links remain available.

## Example using known records

If a test database has 120 visible non-archived companies created in the selected range, 45 visible leads, 12 companies with verified score >=70, 10 Converted leads and 5 Lost leads, then:
- Total companies = 120
- Total leads = 45
- High-intent accounts = 12
- Converted leads = 10
- Conversion rate = 10 / (10 + 5) × 100 = 66.7%

These are illustrative known test records, not seeded production totals. Pipeline value is the sum of the estimatedValue values on all currently open visible leads.

## Performance notes

- Each collection uses a server-side aggregation rather than loading documents into Node.js.
- Independent collection aggregates run concurrently with Promise.all.
- The pipeline uses existing indexed scope fields and createdAt; Company intent score and CRM status/team/owner fields already have supporting indexes.
- The API returns only aggregates and chart points, not full CRM documents.
- The selected range is capped at 366 days to limit chart/report work.
- For a high-volume production deployment, consider explain-plan review, compound indexes tailored to the exact query shape, a short-lived role-keyed cache, and pre-aggregated daily summaries only after measuring real query latency.

## Verification

Focused unit tests cover date boundaries, empty conversion denominator, metric nullability, and role-scope helper behavior. They do not replace MongoDB integration tests.

Run locally:

```bash
cd backend
npm test
```

Then run the backend with a configured MongoDB database and verify:
- Admin, Sales Manager, Sales Representative and Marketing Manager responses.
- A user cannot affect results by supplying another team's ID (no such filter is accepted).
- Archived records do not contribute.
- Empty datasets return zero counts, empty chart arrays and zero conversion rate.
- A company with simulated score >=70 but verified score <70 is not counted as high intent.
- A known 10 Converted / 5 Lost lead set returns 66.7%.
- Open pipeline includes all current open visible leads and excludes Converted/Lost.
- Frontend build and browser date-range/error states.

**Verification status:** source and focused tests are committed on the Phase 9 feature branch. Tests, live MongoDB aggregation, frontend dependency installation/build, browser checks and API role tests have not been executed in this environment.
