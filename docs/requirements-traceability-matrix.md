# MarketPulse Requirements Traceability Matrix

**Baseline:** `PROJECT DOCUMENTATION.pdf` (Modules 1–8 and non-functional requirements).  
**Repository:** `Garvkorat/DATA_SCIENCE`  
**Purpose:** Distinguish source-code coverage from verified runtime behaviour. A page, route, or model is not accepted as proof that an end-to-end requirement works.

## Status definitions

- **Source implemented:** Relevant UI/API/model/business logic exists in the repository.
- **Unit covered:** Focused automated tests cover the isolated rule or schema.
- **Runtime pending:** The requirement still needs MongoDB/API/browser/Socket.IO integration testing.
- **Fixed in this branch:** A specific static-audit defect has been addressed in the current deployment PR; CI and runtime verification remain required.

## Core module traceability

| Module | Required capabilities from the project brief | Repository evidence / status | Remaining acceptance checks |
|---|---|---|---|
| 1. Authentication and user management | Registration, login/logout, bcrypt hashing, JWT, protected frontend/backend routes, role authorization, profile and password change, Admin user creation/role management | Auth routes/controllers/services, User/AuthSession models, cookie session, CSRF middleware, ProtectedRoute/RoleGuard and Admin user page are present. Admin-only Team CRUD and member assignment are **added in this branch**. | Browser login/reload/logout, session revocation, password change, CSRF failure, four-role API authorization and cross-team isolation. |
| 2. Company and account management | Create/list/detail/update/archive, search, industry/location/size/status filters, intent sorting and pagination | Company model, service, controller, routes and React listing/detail/form pages are present. Backend applies role/owner/team scopes and server-side list filters. | MongoDB CRUD, archive/restore, filter combinations, pagination boundaries, invalid IDs and cross-team record isolation. |
| 3. Contact and lead management | Company-linked contacts; leads linked to company/contact; assignment, stages, notes/interactions, follow-up scheduling and conversion tracking | Contact/Lead/LeadInteraction models, services, controllers, routes and React pages are present. Lead stages match the required seven stages. Task linking for an already-authorized lead is **fixed in this branch** without expanding general company access. | Validate every reference relationship, stage transitions, team assignment, assigned-lead task creation and unauthorized direct-record access. |
| 4. Website activity and visitor tracking | Demo website pages, brochure download, contact enquiry, visit/session events, company activity timeline | Demo website includes Home, Product, Pricing, About and Contact views, brochure download and pseudonymous event tracking. Backend validates event types, uses idempotency keys and labels optional company association as simulated. | Verify event ingestion, duplicate/concurrent idempotency, repeated-visit rules, timeline visibility and enquiry event persistence. The demo does not verify real-world company identity. |
| 5. Buying intent scoring | Backend scoring from activity rules, 100-point cap, Low/Medium/High classification, score breakdown, duplicate protection | Server-owned activity point rules, intent scoring utility/service, persisted score/category/breakdown and high-intent notification integration are present. Simulated signals are distinguished from verified signals. | MongoDB score recalculation, exact 39/40/69/70/100 boundaries, concurrency and exactly-once verified high-intent notifications. |
| 6. Marketing campaign management | Campaign CRUD/archive, audience criteria, company membership, status, targeted company/contact counts, enquiries, conversions and conversion rate | Campaign/CampaignAccount models, campaign service/controllers/routes and React campaign pages are present. Audience refresh and campaign attribution logic are implemented in source. | Verify audience refresh, active/inactive membership, date-window attribution, lead conversions, archive handling and campaign metrics against database fixtures. |
| 7. Analytics dashboard | KPIs and six charts: leads by status, companies by industry, monthly lead generation, campaign performance, high-intent companies and sales representative performance | API-backed aggregation and dashboard metrics exist. This branch adds the four missing chart datasets and React visualizations, bringing the dashboard to the six chart categories required by the brief. | Compare aggregation results with known MongoDB fixtures for Admin, Sales Manager, Sales Representative and Marketing Manager; verify date filters and role visibility. |
| 8. Task management and notifications | Create/assign/update/complete tasks, due dates, overdue view, persisted notifications and Socket.IO live delivery | Task/Notification models, services, routes, React pages, notification history and authenticated Socket.IO are present. Team-scoped assignee checks exist. | Verify task lifecycle, due-soon scheduler, notification persistence/retry behaviour, offline recovery, socket authentication and reconnect after revocation. |

## Software Engineering / non-functional requirements

| Area | Requirement | Current state |
|---|---|---|
| Architecture | Separate routes, controllers, services, models and middleware | Layered modular-monolith structure is present. |
| Database | Mongoose schemas, references, validation, timestamps and indexes | Present in source; add Team model in this branch. Database integrity still needs integration tests. |
| Security | bcrypt, JWT/session validation, role and record-level authorization, CSRF, secrets in environment | Static code includes these controls. Real-browser cookie/CORS/CSRF checks remain pending. |
| Performance | Server-side pagination, indexed queries, aggregation for analytics | Implemented in source for major list/dashboard paths; explain plans and load tests remain pending. |
| Reliability | Central error handling, invalid ObjectId/missing-record handling, database readiness | Central error handling exists. This branch separates liveness from readiness and configures Render to use the database readiness endpoint. |
| UI/UX | Responsive layout, loading/error/success states, form validation, reusable components | Source includes these patterns; responsive browser checks remain pending. |
| Testing | API, role, business workflow, frontend and realtime tests | Unit/schema/validation tests exist. Full MongoDB integration, browser E2E and Socket.IO runtime suites are not yet present. |
| Deployment | HTTPS, restricted Atlas access, exact CORS origin, secrets, health checks and smoke tests | Render Blueprint exists in PR #18. Deployment health check is updated in this branch. Atlas network allowlisting and live smoke verification remain pending. |

## Known limitations / release gates

1. The demo website uses pseudonymous visitor/session IDs and an optional user-supplied demo company ID. It must not be described as verified buyer identity.
2. The AI extensions in the project brief are optional and are not part of the eight mandatory core modules.
3. Notification persistence is not yet protected by a transactional outbox/retry queue; failure handling needs further engineering and runtime tests.
4. Backend/frontend package lockfiles are not present in the baseline repository. Reproducible `npm ci` installs are therefore still pending.
5. The current CI runs backend unit/validation tests and the frontend production build. It does not prove MongoDB integration, browser journeys or Socket.IO delivery.
6. Production readiness requires the acceptance checks above and closure of all high-severity findings.

## Required acceptance workflow

Use disposable test data and exercise: Admin creates two teams; each team has a manager and at least two representatives; companies/contacts/leads are created and assigned; cross-team requests are denied; duplicate activity is processed once; intent boundaries are verified; campaign audience and attribution are checked; a representative creates and completes a task for an assigned lead; notifications persist across disconnect; and dashboard counts match known fixture values.

**Release status:** Core module source coverage exists, and this branch closes several static-audit gaps. Do not mark the system production-ready until the remaining runtime acceptance tests pass.
