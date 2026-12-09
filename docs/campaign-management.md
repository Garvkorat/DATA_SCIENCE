# Phase 7 — Marketing Campaign Management

## Scope and architecture

This module follows Module 6 in `architecture.md`. React calls authenticated Express routes; middleware validates input and roles; controllers call campaign services; Mongoose persists Campaign and CampaignAccounts documents. Campaign targeting is calculated by the backend against active Company records. The browser never submits an eligible-company list.

```mermaid
flowchart TD
 UI[Marketing Manager React pages] --> API[Authenticated Express API]
 API --> V[Campaign validation and role authorization]
 V --> C[Campaign controller]
 C --> S[Campaign service]
 S --> Q[Companies query using target criteria]
 Q --> CA[CampaignAccounts membership upsert]
 S --> DB[(Campaigns and CampaignAccounts)]
 S --> L[Campaign-attributed Leads]
 L --> P[Performance metrics]
 P --> UI
```

## Campaign document

- `name`, `description`
- `targetCriteria.industry`: exact case-insensitive match; empty means any industry.
- `targetCriteria.location`: case-insensitive substring; empty means any location.
- `targetCriteria.minIntentScore`: inclusive minimum, 0–100.
- `targetCriteria.companySizes`: optional allowlisted list; empty means any size.
- `targetCriteria.accountStatuses`: optional allowlisted list; empty means any status.
- `startsAt`, `endsAt`: required; end must be later than start.
- `status`: Draft, Scheduled, Active, Completed, Archived.
- `createdBy`, `updatedBy`: server-derived user references.

Campaigns created by a Marketing Manager are visible to that manager. Admin can inspect all campaigns but cannot create or edit them through these routes.

## CampaignAccounts membership

Each membership contains `campaign`, `company`, `status` (Active/Removed), `selectedIntentScore`, `selectedAt`, and `removedAt`. A unique compound index on campaign + company prevents duplicate membership rows. Updating or refreshing criteria upserts matching companies and marks no-longer-matching active memberships Removed; historical rows are retained.

## Audience selection

The server always adds `isArchived: false` and `intentScore: { $gte: minIntentScore }`. Optional industry, location, company size and account status are converted to allowlisted MongoDB filters. It selects company IDs and snapshots current intent score. Client-supplied company IDs are rejected by strict request validation.

## APIs

All routes require authentication and the Marketing Manager or Admin role. Mutations additionally require Marketing Manager role and CSRF validation.

| Method | Endpoint | Permission | Purpose |
|---|---|---|---|
| GET | `/api/campaigns` | Admin, Marketing Manager | Paginated campaign list |
| POST | `/api/campaigns` | Marketing Manager | Create and select eligible companies |
| GET | `/api/campaigns/:campaignId` | Admin, Marketing Manager | Campaign details and audience totals |
| PUT | `/api/campaigns/:campaignId` | Marketing Manager | Update configuration and resync audience |
| GET | `/api/campaigns/:campaignId/audience` | Admin, Marketing Manager | Paginated active membership |
| POST | `/api/campaigns/:campaignId/audience/refresh` | Marketing Manager | Re-evaluate current companies |
| DELETE | `/api/campaigns/:campaignId` | Marketing Manager | Archive campaign; retain membership history |
| GET | `/api/campaigns/:campaignId/performance` | Admin, Marketing Manager | Counts and conversion rate |

Request example:

```json
{
  "name": "Jewellery Growth Campaign",
  "description": "Target high-intent jewellery accounts in India.",
  "targetCriteria": {
    "industry": "Jewellery",
    "location": "India",
    "minIntentScore": 60,
    "companySizes": ["Medium", "Large"],
    "accountStatuses": ["Prospect", "Active"]
  },
  "startsAt": "2026-12-01T00:00:00.000Z",
  "endsAt": "2027-01-31T23:59:59.000Z"
}
```

## Attribution and performance definitions

A campaign membership alone does not prove that a lead or sale came from the campaign. A lead counts as an enquiry only when a permitted CRM user explicitly supplies `campaignId` while creating the lead, the company is an Active CampaignAccount member, and the campaign is Active within its date window. The backend resolves and stores Campaign and CampaignAccount references; the browser cannot set these database references directly. Attribution type is recorded as `manual`. Example lead-create payload includes `campaignId`; the lead update API does not allow changing or adding campaign attribution after creation. The lead form obtains valid options from `GET /api/campaigns/attribution-options?companyId=...`; the endpoint checks the requesting user’s company scope and returns only active campaigns that currently contain that company.

- Targeted companies = active CampaignAccounts.
- Targeted contacts = active Contact records belonging to those member companies.
- Enquiries = non-archived Leads with this campaign reference.
- Converted leads = those attributed leads with status Converted.
- Conversion rate = converted leads ÷ attributed enquiries × 100; zero when there are no enquiries.

These are recorded CRM attribution metrics, not proof of email/ad exposure or causal campaign lift. The audience snapshot records whether each company’s intent score includes simulated website activity; the performance response and UI display the count clearly. Email opens, clicks, impressions and paid-media spend are not tracked. No bulk email or paid advertising is implemented.

## Frontend

- `CampaignsPage`: list and audience counts.
- `CampaignForm`: campaign details, dates and target criteria.
- `CampaignDetailsPage`: membership list, audience refresh and performance cards.

The interface states that the backend selects companies. Results note explains the exact attribution and the absence of email/ad metrics. Loading, empty and error states are included.

## Test cases

- Criteria filter excludes archived companies and applies inclusive intent threshold.
- Empty optional criteria do not restrict company size/status.
- Date end must be after start; invalid status/enum/unknown fields are rejected.
- Manager can create/update; Admin can read only; sales roles are denied.
- Duplicate campaign/company membership is prevented by the compound unique index.
- Refresh marks removed companies without deleting historical membership.
- Lead attribution rejects inactive/out-of-window campaigns and companies outside active audience.
- Conversion denominator is campaign-attributed enquiries only; zero denominator returns 0%.
- Simulated/demo activity score is not represented as campaign engagement or real attribution.
