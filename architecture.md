# MarketPulse — System Architecture

> **Project:** MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform  
> **Architecture status:** Proposed target architecture based on the supplied project specification. It describes how the application should be organized; it is not a claim that these components are already implemented in the repository.

## 1. Purpose and scope

MarketPulse is a B2B sales and marketing intelligence application. It centralizes target-company accounts, contacts, leads, website engagement, buying-intent scores, marketing campaigns, tasks, notifications, and analytics.

The required implementation uses the MERN stack:

- **Frontend:** React, JavaScript, React Router, Axios or Fetch, Tailwind CSS or Bootstrap, Recharts or Chart.js.
- **Backend:** Node.js, Express.js, REST APIs, JWT authentication, bcrypt, Mongoose.
- **Database:** MongoDB (Atlas or self-hosted).
- **Supporting tools:** Git/GitHub, Postman, Socket.IO; Multer where file uploads are needed.

The system is an educational implementation inspired by account-based marketing platforms. Commercial-grade anonymous visitor identification, IP-based company enrichment, email delivery, and advertising integrations are outside the mandatory scope.

## 2. Architecture at a glance

The application follows a layered client-server architecture. React owns presentation and client-side navigation; Express exposes REST endpoints; middleware handles cross-cutting concerns; controllers coordinate requests; services contain business rules; Mongoose models persist data in MongoDB.

```mermaid
flowchart TB
    U[Admin / Sales Manager / Sales Rep / Marketing Manager]
    V[React Web Application]
    W[Demo ERP Website / Activity Tracker]
    API[Express REST API]
    MW[Middleware: validation, JWT authentication, RBAC, errors]
    C[Controllers]
    S[Services: intent, lead, campaign, analytics, tasks]
    M[Mongoose Models]
    DB[(MongoDB)]
    RT[Socket.IO]
    U --> V
    W -->|Activity events| API
    V -->|HTTPS JSON requests| API
    API --> MW --> C --> S --> M --> DB
    S --> RT
    RT -->|Real-time notifications| V
```

### Main architectural boundaries

1. **Presentation layer:** pages, reusable UI components, forms, route guards, API client, and charts.
2. **API layer:** Express routes, request parsing, validation, authentication, authorization, and centralized errors.
3. **Application/business layer:** services for intent scoring, lead assignment, campaign targeting, task rules, notifications, and analytics.
4. **Persistence layer:** Mongoose schemas, indexes, references, and MongoDB collections.
5. **Realtime layer:** Socket.IO for notifying connected users; MongoDB remains the durable notification store.

## 3. User roles and access boundaries

| Role | Main permissions |
|---|---|
| Admin | Manage users and roles; view all companies, leads, campaigns, and application-wide analytics; manage settings |
| Sales Manager | View accounts; manage representatives; assign accounts/leads; monitor conversion and team performance |
| Sales Representative | View assigned accounts and leads; update lead status; record notes/interactions; create follow-up tasks |
| Marketing Manager | Create campaigns; define target audiences; select companies; monitor campaign and marketing analytics |

Authorization must be enforced by the backend for every protected operation. Hiding a button or page in React is only a usability measure, not a security boundary. Services and database queries should also apply ownership/team scope so a user cannot access another team's records by changing an ID.

## 4. Module-wise architecture

### Module 1 — Authentication and user management

**Responsibilities**
- Register and log in users; log out; retrieve/update profile; change password.
- Hash passwords with bcrypt; never store or return plaintext passwords.
- Issue and verify JWTs.
- Protect frontend routes and backend APIs.
- Enforce Admin, Sales Manager, Sales Representative, and Marketing Manager permissions.
- Create, update, deactivate, and assign roles to users (Admin).

**Suggested components**
- Frontend: `RegisterPage`, `LoginPage`, `ProfilePage`, `ProtectedRoute`, `RoleGuard`, `AuthContext`, `authApi`.
- Backend: `User` model, `authRoutes`, `authController`, `authService`, `authenticate` middleware, `authorizeRoles` middleware.
- Endpoints: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/users/me`, `PUT /api/users/me/password`, and Admin-only `GET/POST/PUT /api/users`.

**Authentication request flow**
1. The user submits email and password from the React login form over HTTPS.
2. Express validates required fields and normalizes the email.
3. The auth service finds the user by email and compares the submitted password with the stored bcrypt hash.
4. If the credentials are valid and the account is active, the server signs a JWT containing only necessary claims (for example, user ID and role), with an expiry and server-side secret from environment configuration.
5. The token is returned using the chosen transport policy. Prefer a Secure, HttpOnly, SameSite cookie for browser sessions; if using an Authorization header instead, keep the token out of URLs and persistent browser storage where possible.
6. For protected requests, authentication middleware verifies signature and expiry, loads or validates the user, and attaches a trusted identity to the request.
7. Role middleware checks the required permission. The controller/service then applies record ownership and team scope before reading or changing data.
8. Logout clears the session cookie (or removes the client-held token). If immediate revocation is required, add refresh-token/session storage and revocation; a stateless access JWT alone remains valid until expiry.

**Credential and token handling**
- Store password hashes, never plaintext passwords. Use bcrypt with an appropriate work factor.
- Keep JWT signing keys, MongoDB credentials, and other secrets in environment variables or a secrets manager; never commit real secrets.
- Use short-lived access tokens. If refresh tokens are introduced, rotate them, store only a hash server-side, and revoke them on logout/password reset.
- Validate token signature, expiry, issuer/audience where configured, and reject malformed or expired tokens.
- Do not put passwords, secrets, or sensitive personal data in JWT claims or logs.
- For cookie-based authentication, use CSRF protection for state-changing requests and configure CORS/cookie domains deliberately.
- Rate-limit login and registration endpoints; use generic login failure messages to reduce account enumeration.
- Remove password/hash fields from API responses and use HTTPS in deployed environments.

**Important:** The supplied specification requires JWT and bcrypt but does not prescribe cookie versus Authorization-header transport, refresh tokens, or token revocation. The choices above are implementation recommendations, not verified repository behavior.

### Module 2 — Company and account management

**Responsibilities:** create, list, view, update, archive/delete, search, filter, sort, and paginate target companies.

**Company data:** name, website, industry, location, employee count, annual revenue, company size, account status (Prospect/Customer/Inactive), intent score, and timestamps.

**Frontend:** `CompaniesPage`, `CompanyTable`, `CompanyForm`, `CompanyFilters`, `CompanyDetailsPage`, `ActivityTimeline`.

**Backend:** `Company` model; company routes/controller/service; server-side query builder for search, filters, sorting, and pagination.

**Data rules:** validate MongoDB ObjectIds and input fields; index fields used for common filters/sorts (for example name, industry, location, size, status, and intent score). Apply role/team visibility to list and detail queries.

### Module 3 — Contact and lead management

**Contacts:** first name, last name, email, phone, designation, company reference, and timestamps. A company can have many contacts.

**Leads:** company reference, contact reference, assigned sales representative, status, notes, follow-up information, opportunity value where used, and timestamps.

Required lead stages: New → Contacted → Qualified → Proposal → Negotiation → Converted or Lost. Stage changes should be validated and recorded so conversion reporting can be explained.

**Frontend:** `ContactsPage`, `ContactForm`, `LeadsPage`, `LeadDetailsPage`, `LeadStatusControl`, `LeadAssignmentDialog`, `LeadNotes`.

**Backend:** `Contact` and `Lead` models; contact/lead controllers and services. Sales reps see assigned leads; managers see their team's leads; Admin has application-wide access.

### Module 4 — Website activity and visitor tracking

A separate demonstration ERP website contains Home, Product, Pricing, About, Contact, and brochure-download experiences. A lightweight tracker sends events to MarketPulse.

**Events:** homepage visit, product page visit, pricing page visit, brochure download, contact-form submission, and repeated visit.

**Activity record:** company ID or simulated visitor ID, event type, page, timestamp, session ID, and optional metadata.

**Flow:** demo site creates/retains a session identifier → sends an event to the activity endpoint → backend validates and stores the event → event is associated with a simulated company/visitor → company activity timeline displays the event → intent service recalculates the score.

For this project, company association may use a demonstration form or simulated identity. Do not imply that the system performs commercial-grade anonymous identification or IP-based enrichment.

### Module 5 — Buying intent scoring engine

The backend computes company interest from recorded activities.

| Activity | Points |
|---|---:|
| Homepage visit | +5 |
| Product page visit | +10 |
| Pricing page visit | +20 |
| Brochure download | +15 |
| Contact form submission | +30 |
| Repeated website visit | +10 |

**Classification:** 0–39 Low Intent; 40–69 Medium Intent; 70–100 High Intent. Normalize/cap the final score at 100.

**Processing flow:** activity accepted → duplicate/idempotency check → event points determined → company score recalculated/updated → classification derived → high-intent notification generated when applicable.

Keep scoring logic in a backend service, not in React. Use a unique event identifier or idempotency key to prevent duplicate processing. Store sufficient score breakdown information to explain the result on company details.

### Module 6 — Marketing campaign management

Marketing managers create, edit, archive/delete campaigns, define targeting criteria, select matching companies, and review performance.

**Campaign fields:** name, description/objective, target industry, target location, minimum intent score, start/end dates, status (Draft/Active/Completed), creator, and timestamps.

**Campaign targeting example:** Jewellery industry + India + intent score at least 60 + Medium or Large company size.

Use a campaign service to validate criteria and query eligible companies. Persist campaign-to-company membership in a separate `CampaignAccounts` collection to track selected accounts without duplicating company records.

**Metrics:** targeted companies, targeted contacts, enquiries, converted leads, and campaign conversion rate. Email delivery and advertising integrations are not mandatory; engagement may be simulated or recorded by the demo website.

### Module 7 — Analytics dashboard

The dashboard reads actual MongoDB data through backend aggregation/query services. It must not use hardcoded metrics.

**Metrics:** total companies, contacts, leads, high-intent accounts, active campaigns, converted leads, conversion rate, and estimated open revenue pipeline.

**Charts:** leads by status, companies by industry, monthly lead generation, campaign performance, high-intent companies, and sales-representative performance.

**Flow:** React dashboard requests authorized analytics endpoint → analytics service applies role/team scope → MongoDB aggregation pipelines calculate metrics → API returns summary and chart series → React renders charts. Refresh or invalidate relevant queries when underlying records change.

### Module 8 — Task management and notifications

**Tasks:** assigned user, optional company/lead reference, title/description, due date, status (Pending, In Progress, Completed, Overdue), and timestamps. Support creation, assignment, updates, completion, and pending/overdue views.

**Notification triggers:** high-intent company identified; new lead assigned; task due date approaching; lead status changed; campaign target reached.

**Notification flow:** business service detects trigger → notification record saved in MongoDB → Socket.IO emits event to the intended user/room → React notification UI updates → user can retrieve notification history through REST API.

MongoDB is the durable source of notification history; Socket.IO is the realtime delivery channel, not the storage layer.

## 5. Frontend architecture

Suggested structure (adapt names to the actual repository):

```text
frontend/
  src/
    app/                 # App bootstrap, router, providers
    assets/
    components/
      common/            # Buttons, inputs, modals, tables, loaders
      layout/            # Sidebar, navbar, page shell
      charts/
    features/
      auth/
      users/
      companies/
      contacts/
      leads/
      activities/
      campaigns/
      analytics/
      tasks/
      notifications/
    services/            # API client and endpoint modules
    hooks/
    context/             # Auth/session context if used
    utils/
    styles/
    main.jsx
```

**Frontend rules**
- Use React Router for navigation and route guards for authenticated pages.
- Use reusable components and feature-based organization.
- Keep API calls in service modules rather than scattering fetch logic through components.
- Validate forms on the client for usability and again on the backend for security.
- Provide loading, empty, success, and error states.
- Use server-side pagination/filtering for large tables and debounce search inputs.
- Render only the navigation/actions appropriate to the user's role, while relying on backend authorization as the actual security control.
- Make layouts responsive and avoid unnecessary component re-renders.

## 6. Backend architecture

Suggested structure:

```text
backend/
  config/                # Database, environment, Socket.IO setup
  models/                # Mongoose schemas
  routes/                # REST endpoint definitions
  controllers/           # HTTP request/response handling
  middleware/            # Authentication, RBAC, validation, errors
  services/              # Business logic and orchestration
  validators/            # Request schemas/rules
  utils/                 # Helpers, constants, response utilities
  sockets/               # Socket.IO events and room authorization
  app.js                 # Express app and middleware registration
  server.js              # DB connection and HTTP/socket startup
```

**Request handling pattern**

```text
HTTP request
  -> Express route
  -> input validation
  -> authentication middleware (protected routes)
  -> role/ownership authorization
  -> controller
  -> service (business rules)
  -> Mongoose model / MongoDB
  -> standardized JSON response
  -> centralized error middleware on failure
```

Keep route definitions thin. Controllers translate HTTP input/output; services implement domain rules. Use consistent status codes, centralized error handling, ObjectId validation, and safe response serialization.

## 7. Data architecture and collection relationships

Required collections:

| Collection | Purpose | Important relationships |
|---|---|---|
| Users | Application users and roles | Referenced by leads, tasks, notifications, campaigns |
| Companies | Target business accounts | Parent of contacts; referenced by leads, activities, campaign accounts, tasks |
| Contacts | People at companies | References one company |
| Leads | Sales opportunities | References company, contact, assigned user |
| Activities | Website activity events | References company and/or visitor identity |
| Campaigns | Marketing campaign definitions | References creator user |
| CampaignAccounts | Companies selected for campaigns | References campaign and company |
| Tasks | Follow-up work | References assigned user and optional company/lead |
| Notifications | Durable notification history | References recipient user and related entity |

### Relationship view

```mermaid
erDiagram
    USERS ||--o{ LEADS : assigned_to
    USERS ||--o{ TASKS : assigned_to
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ CAMPAIGNS : creates
    COMPANIES ||--o{ CONTACTS : has
    COMPANIES ||--o{ LEADS : has
    COMPANIES ||--o{ ACTIVITIES : records
    COMPANIES ||--o{ CAMPAIGN_ACCOUNTS : targeted
    CAMPAIGNS ||--o{ CAMPAIGN_ACCOUNTS : includes
    CONTACTS ||--o{ LEADS : associated_with
    LEADS ||--o{ TASKS : follow_up
    COMPANIES ||--o{ TASKS : related_to
```

Use Mongoose references for relationships, timestamps, schema validation, and indexes for frequent query paths. Avoid copying entire related documents into multiple collections. Consider soft deletion/archive fields for business records where historical reporting matters. Define indexes from actual query patterns and validate uniqueness requirements (for example normalized user email and event idempotency key).

## 8. REST API surface

The following is a suggested API map based on the project specification. Add endpoints as needed and document request/response schemas in the implementation.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Authenticate user |
| POST | `/api/auth/logout` | End browser session |
| GET | `/api/auth/me` | Current authenticated user |
| GET/POST | `/api/users` | List/create users (Admin policy) |
| GET/PUT/DELETE | `/api/users/:id` | Read/update/deactivate user |
| GET/POST | `/api/companies` | List/create companies |
| GET/PUT/DELETE | `/api/companies/:id` | Read/update/archive company |
| GET/POST | `/api/contacts` | List/create contacts |
| GET/PUT/DELETE | `/api/contacts/:id` | Read/update/delete contact |
| GET/POST | `/api/leads` | List/create leads |
| GET/PUT | `/api/leads/:id` | Read/update lead |
| POST | `/api/activities` | Record tracked activity |
| GET | `/api/activities` | Query activity timeline |
| GET/POST | `/api/campaigns` | List/create campaigns |
| GET/PUT/DELETE | `/api/campaigns/:id` | Read/update/archive campaign |
| GET/POST | `/api/tasks` | List/create tasks |
| GET/PUT | `/api/tasks/:id` | Read/update task |
| GET | `/api/notifications` | Retrieve notification history |
| PATCH | `/api/notifications/:id/read` | Mark notification read |
| GET | `/api/analytics/dashboard` | Dashboard metrics and chart data |

Use query parameters for server-side search, filters, sort, and pagination. Protect every endpoint according to role and record ownership. The activity-ingestion endpoint may be publicly reachable for the demo site only if it uses strict validation, rate limits, and a constrained event schema; it must not expose private account data.

## 9. Key end-to-end workflows

### A. Sign-in and protected API request

```mermaid
sequenceDiagram
    actor User
    participant UI as React Login
    participant API as Express Auth API
    participant DB as MongoDB
    User->>UI: Submit email and password
    UI->>API: POST /api/auth/login (HTTPS)
    API->>DB: Find user by normalized email
    DB-->>API: User record + password hash
    API->>API: bcrypt compare and account checks
    API->>API: Sign short-lived JWT
    API-->>UI: Session cookie/token + safe user profile
    UI->>API: GET protected resource
    API->>API: Verify JWT, expiry, role and scope
    API->>DB: Authorized query
    DB-->>API: Permitted data
    API-->>UI: JSON response
```

### B. Visitor activity to intent score

```mermaid
sequenceDiagram
    participant Site as Demo ERP Website
    participant API as Activity API
    participant DB as MongoDB
    participant Intent as Intent Service
    participant Notify as Notification Service
    Site->>API: POST activity event + session ID
    API->>API: Validate event and idempotency
    API->>DB: Save activity
    API->>Intent: Recalculate company score
    Intent->>DB: Read relevant events / update company score
    Intent->>Notify: Trigger if high-intent threshold reached
    Notify->>DB: Save notification
```

### C. Lead assignment and follow-up

Manager creates or updates a lead → assigns a sales representative → backend validates manager scope and assignment → lead is saved → notification is persisted and emitted to the assigned user → representative updates stage and creates a follow-up task → dashboard aggregates reflect the new state.

### D. Campaign targeting and analytics

Marketing manager defines filters → backend validates campaign criteria → company query selects eligible accounts → CampaignAccounts records membership → activity/enquiry/lead outcomes are associated with campaign → analytics service aggregates campaign performance.

## 10. Security, validation, and reliability

- Hash passwords with bcrypt; never store plaintext credentials.
- Keep secrets in environment configuration and commit only a sanitized `.env.example`.
- Verify JWT signature and expiry on the backend; apply role checks and record-level authorization.
- Validate and sanitize all incoming data; validate ObjectIds before database operations.
- Use HTTPS in deployment, appropriate CORS configuration, secure cookie settings, and CSRF defenses when cookie authentication is used.
- Rate-limit authentication and public activity ingestion; prevent duplicate event processing.
- Do not expose password hashes, secrets, internal stack traces, or unauthorized records in API responses.
- Add indexes for frequently filtered/sorted fields and paginate large result sets on the server.
- Use centralized error handling and meaningful HTTP status codes.
- Persist notifications before emitting Socket.IO events; clients should be able to recover missed notifications from the REST endpoint.
- Log operational events without logging passwords, tokens, or sensitive request bodies.

## 11. Environment configuration

Example variable names only (use real values locally or in deployment secrets; never commit them):

```dotenv
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/marketpulse
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=15m
CLIENT_ORIGIN=http://localhost:5173
```

If refresh tokens, email, file storage, or an external AI provider are added, configure their credentials separately and keep them out of source control. The exact environment variables depend on the implementation.

## 12. Testing strategy

Use Postman for API verification and frontend tests for UI flows. Cover:

1. Registration with valid and invalid inputs.
2. Login with correct and incorrect credentials.
3. Missing, malformed, expired, and invalid JWTs.
4. Role permissions and cross-user/team data access.
5. Company CRUD, filters, sorting, and pagination.
6. Contact and lead relationships, assignments, and status transitions.
7. Activity event validation and duplicate-event handling.
8. Intent score calculation, cap, and classification boundaries.
9. Campaign audience selection and performance metrics.
10. Dashboard aggregation and role-scoped results.
11. Task status, due dates, and notification triggers.
12. Socket.IO delivery and REST notification history.
13. Frontend loading, empty, success, and API failure states.

## 13. Deployment view

A typical deployment can host the React static frontend separately from the Node/Express API, with MongoDB Atlas as the database. The API process also hosts the Socket.IO server (or uses a compatible shared adapter if scaled across multiple instances). Configure production environment secrets, HTTPS, allowed origins, database network access, health checks, and structured logs.

This is a deployment recommendation; the supplied specification does not identify a hosting provider or current production topology.

## 14. Optional AI extensions

These are advanced extensions, not prerequisites for the core system:

- **AI-powered account summary:** summarize a company's recent activity and intent signals.
- **AI sales assistant:** recommend which companies a representative should contact.
- **Natural-language search:** translate a user request into validated company filters.
- **Advanced intent scoring:** consider activity frequency/recency, company size, interactions, and conversion history.
- **AI campaign generator:** draft campaign descriptions and marketing content.

AI-generated recommendations should be explainable, permission-scoped, and treated as decision support rather than authoritative facts. Validate generated filters before querying data and avoid sending secrets or unnecessary personal data to external models.

## 15. Implementation milestones

1. Requirement analysis, UI wireframes, database design, and ER diagram.
2. React setup, navigation, layouts, dashboard shell, and company pages.
3. Express setup, MongoDB connection, Mongoose models, and CRUD APIs.
4. Registration, login, JWT, bcrypt, protected routes, and role-based access.
5. Contacts, leads, activity tracking, intent scoring, and campaigns.
6. Analytics, tasks, notifications, and Socket.IO.
7. API/frontend testing, bug fixing, deployment, and project demonstration.

## 16. Architecture assumptions and verification notes

- This document is derived from the supplied MarketPulse project specification and expands it into a maintainable target architecture.
- The specification mandates MERN, JWT, bcrypt, the four roles, eight core modules, the listed MongoDB collections, and the listed dashboard/activity/intent requirements.
- Cookie-based JWT transport, refresh-token rotation, CSRF protection, service boundaries, API additions, deployment topology, and exact folder names are recommendations to be selected and implemented by the development team.
- The GitHub repository inspected for this change currently identifies itself in `README.md` as **ShopSmart**, a MySQL database project. Therefore, this architecture document should be treated as MarketPulse project documentation, not as evidence that the repository already contains the described MERN source code.
- Before presenting this as an implementation-verified architecture, reconcile the repository contents and README with the actual MarketPulse application code.

---

**MarketPulse — Build. Analyze. Prioritize. Convert.**
