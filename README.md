# MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform

> **Build. Analyze. Prioritize. Convert.**

MarketPulse is a proposed MERN-stack B2B sales and marketing intelligence platform. It is designed to help sales and marketing teams organize target companies, manage contacts and leads, track website engagement, calculate buying intent, run campaigns, and monitor performance.

The repository includes implementation code for all eight core modules, including Phase 8 task management/persistent notifications and Phase 9 analytics (both merged into main). Runtime verification is still required before release; see the Phase 10 quality and deployment audit for current findings and test status.

## Table of contents

- [Project overview](#project-overview)
- [Problem and goals](#problem-and-goals)
- [Core modules](#core-modules)
- [Technology stack](#technology-stack)
- [System architecture](#system-architecture)
- [Authentication and authorization](#authentication-and-authorization)
- [Database design](#database-design)
- [API outline](#api-outline)
- [Getting started](#getting-started)
- [Project documentation](#project-documentation)\n- [Phase 10 QA and deployment audit](#phase-10-qa-and-deployment-audit)
- [Development roadmap](#development-roadmap)
- [Security notes](#security-notes)
- [Project status](#project-status)

## Project overview

Traditional sales teams may have many potential customer companies but limited visibility into which accounts are interested, who the right contacts are, and which opportunities deserve attention first.

MarketPulse aims to bring this information into one platform. For example, when a simulated visitor from a jewellery business visits the product and pricing pages and downloads a brochure, MarketPulse records those activities, updates the account's intent score, and helps the sales team prioritize its follow-up.

The project is inspired by the concepts behind account-based marketing (ABM) and go-to-market (GTM) platforms such as Demandbase. It is an educational implementation, not a reproduction of a commercial product.

## Problem and goals

The platform is intended to:

- Maintain a centralized directory of potential customer companies.
- Manage company contacts and sales leads.
- Record activity on a demonstration ERP product website.
- Calculate and classify company buying-intent scores.
- Help marketing managers define campaign audiences.
- Provide analytics for sales and marketing performance.
- Assign follow-up tasks and deliver notifications.
- Restrict data and actions according to user roles.

## Core modules

| Module | Purpose |
| --- | --- |
| Authentication and user management | Registration/login, profiles, password changes, protected routes, and role permissions |
| Company and account management | Company records, search, filters, sorting, and pagination |
| Contact and lead management | Contacts linked to companies, lead assignment, status tracking, notes, and follow-ups |
| Website activity tracking | Record demo-site visits, brochure downloads, and enquiries |
| Buying-intent scoring | Calculate an explainable score from recorded activities |
| Campaign management | Create campaigns and select companies using audience criteria |
| Analytics dashboard | Show account, lead, campaign, and sales metrics |
| Tasks and notifications | Manage follow-ups and notify users about important events |

### User roles

- **Admin:** manages users, roles, settings, and application-wide records.
- **Sales Manager:** oversees permitted team accounts, assignments, leads, and sales performance.
- **Sales Representative:** works on assigned companies and leads, records interactions, and manages follow-ups.
- **Marketing Manager:** creates campaigns, defines audiences, and reviews marketing performance.

The backend must enforce these permissions. Hiding a button or protecting a React route is not sufficient security.

## Technology stack

| Area | Technology | Responsibility |
| --- | --- | --- |
| Frontend | React.js, JavaScript | User interface |
| Navigation | React Router | Client-side routing |
| HTTP | Axios or Fetch API | Frontend-to-backend requests |
| Styling | Tailwind CSS or Bootstrap | Responsive UI |
| Backend | Node.js, Express.js | REST API and application logic |
| Database | MongoDB, Mongoose | Persistent data and schemas |
| Authentication | JWT, bcrypt | Signed identity tokens and password hashing |
| Realtime | Socket.IO | Live notification delivery |
| Charts | Recharts or Chart.js | Dashboard visualizations |
| Testing | Postman | API testing |
| Version control | Git, GitHub | Source history and collaboration |

The final implementation should choose one library per interchangeable responsibility and use it consistently.

## System architecture

The intended request path is:

```text
User
  |
  v
React Frontend
  |  HTTP / JSON
  v
Node.js + Express REST API
  |
  +--> Authentication middleware (JWT verification)
  |
  +--> Authorization middleware (role + record/team scope)
  |
  v
Routes -> Controllers -> Services -> Mongoose Models
                                      |
                                      v
                                   MongoDB

Express / Services -> Socket.IO -> Authorized connected clients
```

### Layer responsibilities

| Layer | Responsibility |
| --- | --- |
| React frontend | Pages, forms, navigation, and UI state |
| Express routes | Map HTTP methods and URLs to handlers |
| Middleware | Authenticate, authorize, validate, and handle cross-cutting concerns |
| Controllers | Read request data and return HTTP responses |
| Services | Apply business rules and coordinate operations |
| Mongoose models | Define schemas, validation, references, and indexes |
| MongoDB | Persist application records |
| Socket.IO | Deliver realtime events; it is not the permanent notification store |

For a detailed module-by-module explanation, see [architecture.md](./architecture.md).

## Authentication and authorization

The Phase 2 implementation uses **bcrypt** for password hashing and **JWT** for authenticated requests. JWTs are stored in an HttpOnly cookie, backed by revocable MongoDB sessions, with CSRF protection for state-changing requests.

### Login flow

1. The user submits an email and password from the React login page.
2. React sends the credentials to `POST /api/auth/login` over HTTPS.
3. Express validates the request and the authentication service looks up the user by email.
4. The service checks that the account is active and compares the submitted password with the stored bcrypt hash.
5. If the credentials are valid, the backend signs a JWT using a secret held in server-side environment configuration.
6. The backend returns a safe user profile and establishes the chosen token transport.
7. On protected API requests, authentication middleware verifies the token signature and expiry.
8. Authorization middleware/services check the user's role and whether the requested record is within their permitted team or ownership scope.

### Password and token handling

- Store only bcrypt password hashes, never plaintext passwords.
- Never decrypt passwords; compare submitted passwords against the saved hash.
- Keep JWT signing secrets on the server. Never include them in frontend code or client-side environment variables.
- Verify token signature and expiry on every protected backend request.
- Do not put passwords or tokens in URLs, logs, or error messages.
- The architecture recommends a **Secure, HttpOnly, SameSite cookie** for browser sessions. If bearer-token transport is selected instead, document its storage and XSS protections.
- Cookie-based authentication requires appropriate CSRF protection for state-changing requests.
- A stateless access token generally remains valid until expiry. Immediate revocation requires a server-side session or refresh-token strategy.
- Remove password hashes and other private fields from API responses.

### Frontend and backend components

| Component | Responsibility |
| --- | --- |
| `LoginPage` / `RegisterPage` | Collect credentials and show validation/errors |
| `AuthContext` | Share current authentication/session state |
| `ProtectedRoute` | Keep unauthenticated users out of private pages |
| `RoleGuard` | Control role-aware UI navigation/actions |
| User model | Store user profile, password hash, role, and account status |
| Auth routes/controller/service | Handle registration, login, logout, and current-user requests |
| Authentication middleware | Verify JWT identity and expiry |
| Role/ownership authorization | Enforce permissions and record/team scope on the server |

### Example authentication endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Register a user, subject to the registration policy |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/auth/logout` | End/clear the selected session |
| GET | `/api/auth/me` | Return the current authenticated user |
| PUT | `/api/users/me` | Update the current user's profile |
| PUT | `/api/users/me/password` | Change the current user's password |

For the detailed security rules and acceptance checks, see [implementation.md](./implementation.md).

## Database design

The planned MongoDB collections are:

| Collection | Responsibility |
| --- | --- |
| `Users` | Application users and roles |
| `Companies` | Target business accounts |
| `Contacts` | People associated with companies |
| `Leads` | Sales opportunities and assignments |
| `Activities` | Website activity and engagement events |
| `Campaigns` | Marketing campaign definitions |
| `CampaignAccounts` | Company membership in campaigns |
| `Tasks` | Assigned follow-up work |
| `Notifications` | Persistent user notifications |

Use Mongoose schemas, validation, timestamps, references, and indexes where appropriate. The database design should be finalized before full backend implementation.

### Buying-intent scoring rules

The initial project rules assign points to tracked activity:

| Activity | Points |
| --- | ---: |
| Homepage visit | +5 |
| Product page visit | +10 |
| Pricing page visit | +20 |
| Brochure download | +15 |
| Contact form submission | +30 |
| Repeated website visit | +10 |

The backend calculates the score and caps it at 100.

| Score | Classification |
| ---: | --- |
| 0–39 | Low Intent |
| 40–69 | Medium Intent |
| 70–100 | High Intent |

Duplicate activity events must not be counted repeatedly. These are rules-based engagement scores, not a trained machine-learning prediction.

## API outline

The following endpoints are an initial API plan. The complete endpoint list and implementation may evolve as modules are built.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/users` | List users (authorized roles only) |
| GET / POST | `/api/companies` | List/search/filter/page or create companies |
| GET / PUT / DELETE | `/api/companies/:companyId` | Read, update, or archive a company |
| POST | `/api/companies/:companyId/restore` | Restore an archived company |
| GET / POST | `/api/contacts` | List or create contacts |
| GET / POST | `/api/leads` | List or create leads |
| PUT | `/api/leads/:id` | Update a lead |
| GET / POST | `/api/activities` | List or record activities |
| GET / POST | `/api/campaigns` | List or create campaigns |
| GET / POST | `/api/tasks` | List or create tasks |
| GET | `/api/notifications` | Retrieve notifications |
| GET | `/api/analytics/dashboard` | Retrieve dashboard metrics |

Every protected endpoint must apply backend authentication and authorization, validate input, and return safe responses.

## Getting started

### Current repository state

The repository includes the React/Vite frontend, Express API, MongoDB/Mongoose setup, Phases 1–7 on `main`, and Phase 8 task management and notifications on its feature branch. Analytics remains future work.

### Prerequisites

- A supported Node.js LTS version and npm.
- MongoDB Community Server running locally, or a MongoDB Atlas database.
- Git.
- Postman (recommended for API testing).

### Backend setup

In PowerShell:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env`, set `MONGODB_URI`, and generate a private JWT secret:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Set the generated value as `JWT_SECRET`. Never commit the real `.env` file. Start the backend with `npm run dev`.

### Frontend setup

Open a second terminal from the repository root:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Only public settings belong in `VITE_*` variables; never put secrets in frontend environment variables.

### Phase 1 verification

- Request `GET http://localhost:5000/api/health`; expect `success: true` and database status `connected` when MongoDB is available.
- Open the frontend and check the API/database status panel.
- Visit `http://localhost:5173/about` to verify client-side routing.
- Run `npm run build` in the frontend terminal.

These are verification instructions, not evidence that runtime tests have already passed.

## Project documentation

- [architecture.md](./architecture.md) — overall architecture, module responsibilities, data flow, and proposed components.
- [implementation.md](./implementation.md) — implementation standards, security rules, constraints, and testing/release guidance.
- [docs/authentication.md](./docs/authentication.md) — Phase 2 authentication architecture, routes, security and tests.
- [docs/companies.md](./docs/companies.md) — Phase 3 company model, endpoints, access rules, Postman and frontend verification.
- [docs/contacts-leads.md](./docs/contacts-leads.md) — Phase 4 contact/lead relationships, lifecycle, endpoints, permissions and Postman tests.
- [docs/activity-tracking.md](./docs/activity-tracking.md) — Phase 5 event map, ingestion API, idempotency, demo tracker, security and Postman tests.
- [docs/intent-scoring.md](./docs/intent-scoring.md) — Phase 6 scoring rules, aggregation, score breakdown, recalculation, notification conditions and tests.
- [docs/campaign-management.md](./docs/campaign-management.md) — Phase 7 campaign targeting, membership, attribution and performance.
- [docs/task-notifications.md](./docs/task-notifications.md) — Phase 8 tasks, role scope, persistent notifications, Socket.IO authentication and offline recovery.
- [Project requirements](https://github.com/Garvkorat/DATA_SCIENCE) — repository containing the project documentation.

## Development roadmap

1. Requirement analysis, UI planning, and database/ER design.
2. React application setup, navigation, layouts, and reusable forms.
3. Express server, MongoDB connection, Mongoose schemas, and REST APIs.
4. Authentication, JWT verification, password hashing, protected routes, and role authorization.
5. Contacts, leads, website activity tracking, intent scoring, and campaigns.
6. Analytics, tasks, persistent notifications, and Socket.IO delivery.
7. API/frontend testing, bug fixing, deployment, and project demonstration.

## Security notes

- Keep real credentials in local environment files or deployment secret storage.
- Commit a safe `.env.example`, never a real `.env`.
- Validate all inputs on the backend.
- Enforce role and record-level permissions on the backend.
- Do not expose password hashes, tokens, secrets, stack traces, or private records.
- Use rate limiting for authentication and public activity-ingestion endpoints.
- Use HTTPS in deployed environments.
- Do not claim real-world anonymous visitor identification; the educational scope permits simulated visitor/company association.

## Project status

**Implemented source:** Phases 1–7 are merged into `main`. Phase 8 task management and notifications is implemented on `feature/phase-8-task-management-notifications`.

**Not yet verified in a local runtime:** backend test suite, MongoDB integration, frontend production build, browser workflows, Postman role-isolation cases, and deployment configuration. Do not treat the feature as release-ready until these checks pass.

Analytics is the remaining core module. Phase 8 still requires local tests, MongoDB integration, socket/browser checks and review before merge.

---

**Author:** Garv Korat


## Phase 2 — Authentication and User Management

The Phase 2 feature branch adds the Module 1 authentication implementation. See [docs/authentication.md](./docs/authentication.md) for the complete architecture, sequence diagrams, route table, security decisions, Postman steps, and test cases.

Highlights:
- bcrypt password hashes; no plaintext password storage.
- JWT in an HttpOnly cookie, backed by revocable MongoDB sessions.
- CSRF double-submit protection and explicit credentialed CORS.
- Login/registration rate limiting.
- Admin-only user and role management; public registration is disabled by default and cannot assign privileged roles.
- React authentication context, protected routes, profile/password screens, and Admin user management UI.

**Verification status:** source code and focused unit tests have been added, but local MongoDB integration, frontend build, Postman negative cases, and browser checks remain to be run. Team/assigned-record permissions for later business modules must be enforced in those modules' database queries.


## Phase 5 — Website Activity and Visitor Tracking

Phase 5 added a public, rate-limited `POST /api/activities` ingestion endpoint, server-owned event weights, unique idempotency keys, pseudonymous visitor/session tracking, simulated optional company association, protected activity history, and a public `/demo` website. The company details page can display its activity timeline. See [docs/activity-tracking.md](./docs/activity-tracking.md).

**Important scope boundary:** Phase 5 stores backend-calculated activity point snapshots and simulated company associations. Phase 6 now consumes those saved activities to calculate `Company.intentScore`; neither phase claims to identify real visitors or companies.


## Phase 6 — Buying Intent Scoring Engine

The Phase 6 feature branch adds backend aggregation of saved Activities, exact server-side event weights, a 100-point cap, Low/Medium/High classification, explainable Company score breakdowns, optimistic concurrency protection, automatic recalculation after activity ingestion, a scoped manual recalculation endpoint, and minimal durable high-intent notification persistence. See [docs/intent-scoring.md](./docs/intent-scoring.md).

**Important:** rules-based scoring is not machine learning. Phase 5 demo associations remain simulated; sales notifications are gated on a trusted verified-activity score crossing 70. Phase 8 completes persistent notification history, unread controls and authenticated Socket.IO delivery.


## Phase 8 — Task Management & Notifications

Phase 8 adds role-scoped tasks linked to companies/leads, assignment validation, due dates, derived overdue status, persistent notifications, REST history/unread APIs and authenticated Socket.IO delivery. Notifications are stored before realtime emission; offline users recover them through REST. The implementation was merged into `main` via PR #15. Local backend, MongoDB, socket, frontend build and end-to-end verification are still required. See [docs/task-notifications.md](./docs/task-notifications.md).


## Phase 9 — Analytics Dashboard

Phase 9 adds a live, role-scoped dashboard backed by MongoDB aggregation pipelines. It calculates company/contact/lead totals, verified high-intent accounts, active campaigns, converted leads, conversion rate and current open pipeline. The React dashboard includes date-range filters, KPI cards, Recharts visualizations, and loading/empty/error states. See [docs/analytics-dashboard.md](./docs/analytics-dashboard.md).

**Important:** dashboard totals are not hardcoded. High-intent accounts use verified intent score >=70 (simulated activity excluded); conversion rate is Converted / (Converted + Lost); open pipeline is a current snapshot of visible open leads. Metrics unavailable to a role are returned as null. Phase 9 implementation is on its feature branch and awaits local verification.


## Phase 10 QA and deployment audit

The Phase 10 audit and CI workflow are being prepared on `feature/phase-10-qa-deployment`. Read [docs/phase-10-quality-and-deployment-audit.md](./docs/phase-10-quality-and-deployment-audit.md) for the phase-wise review, test matrix, security findings, environment configuration, deployment sequence and Definition of Done.

**Release status:** Not production-ready until CI, MongoDB integration, four-role authorization, end-to-end workflows, browser/Socket.IO checks and production smoke tests pass. The current audit has not executed runtime tests.


## Requirements and Engineering Deliverables

The supplied project brief is tracked in the [requirements traceability matrix](./docs/requirements-traceability-matrix.md). Additional engineering documents:

- [System architecture](./architecture.md)
- [Implementation rules](./implementation.md)
- [Database design](./docs/database-design.md)
- [API reference](./docs/api-reference.md)
- [Postman collection](./postman/MarketPulse.postman_collection.json)
- [Phase 10 quality and deployment audit](./docs/phase-10-quality-and-deployment-audit.md)

### Admin team management

Admins can manage sales teams at `/admin/teams`. Assign active Sales Managers and Sales Representatives to teams; membership updates synchronize the team scope of their owned/assigned CRM records. A team cannot be deactivated while active members remain assigned.

### Deployment status

The Render Blueprint is maintained in `render.yaml`. The API readiness endpoint `/api/health/ready` returns HTTP 503 until MongoDB is connected; `/api/health/live` checks process liveness only. The Render setup is a staging deployment until Atlas network access, first-admin bootstrap, browser cookie/CSRF, Socket.IO and production smoke checks are complete.

**Important limitation:** demo website visitor-to-company associations are simulated and do not verify real-world buyer identity. AI extensions in the project brief are optional and are not part of the eight mandatory core modules.
