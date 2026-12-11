Start completely fresh MarketPulse development from the official documentation in a new GitHub repository named MarketPulse. Do not reuse my existing code.# MarketPulse — Implementation Rules, Standards & Limitations

> **Purpose:** This document is the development rulebook for implementing MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform.
>
> **Companion document:** [architecture.md](./architecture.md)
>
> **Status:** Project implementation guidance based on the supplied MarketPulse requirements and the proposed architecture. These rules describe the intended implementation; they do not assert that the repository already contains a working MarketPulse application.

---

## 1. Project objective and scope

Build a maintainable B2B sales and marketing intelligence platform using the MERN stack. The application should help authorized teams manage company accounts, contacts, leads, website activity, buying intent, marketing campaigns, analytics, tasks, and notifications.

### Mandatory core stack

| Layer | Required technology | Usage |
|---|---|---|
| Frontend | React + JavaScript | User interface and client-side navigation |
| Routing | React Router | Page navigation and route guards |
| Backend | Node.js + Express.js | REST API and server-side application |
| Database | MongoDB + Mongoose | Persistent data and schema validation |
| Authentication | JWT + bcrypt | Session identity and password hashing |
| Realtime | Socket.IO | Live notification delivery |
| API testing | Postman | Endpoint and authorization testing |
| Version control | Git + GitHub | Branches, commits, reviews, and change history |

Tailwind CSS or Bootstrap may be selected for styling. Recharts or Chart.js may be selected for charts. Axios or Fetch may be selected for HTTP requests. Choose one option per responsibility and use it consistently.

### Core modules

1. Authentication and user management
2. Company and account management
3. Contact and lead management
4. Website activity and visitor tracking
5. Buying intent scoring
6. Marketing campaign management
7. Analytics dashboard
8. Task management and notifications

The eight modules above are the core deliverable. Optional AI extensions and third-party integrations must not delay or replace them.

## 2. Requirement priority labels

Every implementation task should use one of these labels:

- **MUST:** Required for the core project. Do not omit it.
- **SHOULD:** Strong engineering recommendation. Deviate only with a documented reason.
- **MAY:** Optional enhancement. Implement only after the core scope works.
- **MUST NOT:** Prohibited or out of scope unless the project owner explicitly approves a change.

Do not treat an optional recommendation in `architecture.md` as an already implemented feature or as a mandatory requirement.

## 3. Global development rules

### MUST

- Follow the module boundaries and data relationships in `architecture.md`.
- Keep frontend, backend, and database responsibilities separate.
- Put business rules in backend services, not only in React components.
- Validate every incoming API request on the server.
- Use consistent naming, formatting, error responses, and status codes.
- Use environment variables for configuration and secrets.
- Use Git branches for changes and meaningful commit messages.
- Test both successful and failure cases before marking a feature complete.
- Make the UI responsive and usable on mobile and desktop.
- Document new environment variables, endpoints, and non-obvious business rules.

### MUST NOT

- Put database credentials, JWT secrets, API keys, or real passwords in source code.
- Commit `.env`, private keys, access tokens, database dumps containing personal data, or production credentials.
- Trust client-side validation, hidden buttons, or React route guards as security controls.
- expose password hashes, JWTs, internal stack traces, or private records in API responses.
- Put database queries, scoring algorithms, or role-authorization decisions directly in React components.
- Add a new library or service without checking whether the existing stack already provides the needed capability.
- silently change the required lead stages, intent weights, score thresholds, role permissions, or collection relationships.
- Claim that simulated data represents verified real-world company identity or actual buyer intent.

## 4. Folder and code organization rules

Use the structures in `architecture.md` as the starting point. Folder names can be adjusted to match the repository, but responsibilities must remain clear.

### Frontend rules

- Organize code by feature/module where practical.
- Keep reusable UI elements in shared component folders.
- Keep API calls in service modules; do not repeat raw request logic in many components.
- Keep authentication/session state in a shared provider or equivalent central mechanism.
- Use route guards for navigation and role-aware UI for usability.
- Show loading, empty, success, and error states.
- Avoid giant components; split forms, tables, filters, dialogs, and charts into understandable units.
- Use stable IDs/keys when rendering lists.
- Do not duplicate server data in multiple unrelated state stores.

### Backend rules

Use the route → middleware → controller → service → model pattern.

- **Routes:** map HTTP methods and paths to middleware/controllers.
- **Middleware:** authentication, authorization, validation, rate limiting, and error handling.
- **Controllers:** parse request data, call services, and format HTTP responses.
- **Services:** implement business rules and coordinate database operations.
- **Models:** define Mongoose schemas, validation, references, and indexes.
- **Config:** load and validate environment configuration and database setup.

Keep controllers thin. A controller should not become the home of all business logic.

## 5. Authentication and authorization rules

### MUST

- Hash passwords with bcrypt before saving them.
- Compare login passwords against the stored hash; never decrypt or log passwords.
- Issue JWTs only after successful credential and account-status checks.
- Verify JWT signature and expiration on every protected backend request.
- Use a trusted server-side user identity for authorization decisions.
- Enforce role permissions on the backend.
- Enforce record ownership/team scope in service queries, not merely by checking the role name.
- Remove password hashes from all user responses.
- Use HTTPS in deployed environments.
- Apply rate limiting to login and registration routes.
- Return generic authentication failure messages rather than revealing whether an email exists.

### Token transport decision

The architecture recommends a Secure, HttpOnly, SameSite cookie for browser sessions. The implementation team must select and document one token transport approach.

If cookies are used:
- Set Secure in production and HttpOnly.
- Choose an appropriate SameSite policy and cookie scope.
- Add CSRF protection for state-changing requests where required.
- Configure CORS with explicit trusted origins and credentials.

If Authorization bearer tokens are used:
- Send tokens in the Authorization header over HTTPS.
- Never put tokens in URL query strings or route parameters.
- Avoid persistent browser storage where possible; document the selected storage and XSS risk controls.

### SHOULD

- Use short-lived access tokens.
- If refresh tokens are implemented, rotate them and store only a server-side hash.
- Revoke refresh sessions on logout, password reset, and account deactivation.
- Validate issuer and audience claims when configured.
- Keep JWT payloads minimal: use identifiers and necessary authorization claims only.

### MUST NOT

- Store plaintext passwords.
- Store JWT secrets in React environment variables or any client bundle.
- Trust a role sent by the browser as proof of authorization.
- assume that deleting a token from the browser instantly revokes a stateless JWT.
- Include passwords, secrets, or sensitive personal data in JWT claims.
- Log Authorization headers, cookies, password fields, or full authentication payloads.

**Scope note:** JWT and bcrypt are required by the project specification. Cookie transport, refresh-token rotation, and immediate revocation are implementation choices and must not be described as existing functionality until implemented and tested.

## 6. Role and data-access rules

Use the four project roles consistently:

| Role | Allowed core access |
|---|---|
| Admin | Manage users/roles and access all project records and application-wide analytics |
| Sales Manager | Manage/view team accounts and leads, assign work, and view team performance |
| Sales Representative | Access assigned accounts/leads, update permitted lead information, record interactions, and manage own tasks |
| Marketing Manager | Manage campaigns, define audiences, select eligible companies, and view marketing performance |

Rules:

- Default-deny protected actions: grant only explicitly permitted operations.
- A Sales Representative must not gain access to another representative's private assignments by changing a URL or record ID.
- A Sales Manager must be restricted to the manager's permitted team scope.
- Marketing permissions must not automatically grant access to user administration.
- Admin-only operations must be checked by backend middleware/services.
- Re-check authorization when accessing a record by ID, not only when listing records.
- Define and test who can create users and assign roles; do not allow public self-registration to choose privileged roles.

## 7. Database and data-integrity rules

### Required collections

Use the collections described in `architecture.md`:

- Users
- Companies
- Contacts
- Leads
- Activities
- Campaigns
- CampaignAccounts
- Tasks
- Notifications

### MUST

- Define schemas and validation rules with Mongoose.
- Use ObjectId references for relationships described in the architecture.
- Use timestamps where audit/history is useful.
- Validate references before performing relationship-dependent operations.
- Add indexes based on actual filtering, sorting, and uniqueness requirements.
- Use server-side pagination for large result sets.
- Normalize fields used for matching, such as user email, consistently.
- Preserve historical records needed for campaign and conversion reporting.

### SHOULD

- Prefer archive/soft-delete behavior for business records when deleting them would break historical analytics.
- Use transactions for multi-document operations that must succeed or fail together, where the MongoDB deployment supports them.
- Define unique constraints for normalized user email and activity idempotency identifiers where appropriate.
- Keep a documented data dictionary for important fields and enum values.

### MUST NOT

- Store the same full company/contact data in many collections without a clear reason.
- Accept arbitrary MongoDB query objects directly from the client.
- trust client-supplied owner IDs, role IDs, or company associations without server-side authorization.
- delete related records blindly and leave dangling references.
- expose MongoDB internal errors or database connection strings to users.

## 8. Module-specific implementation rules

### 8.1 Authentication and user management

**MUST:** registration/login, logout/session termination behavior, current-user endpoint, profile operations, password hashing, JWT verification, role enforcement, and safe user responses.

**MUST NOT:** public role escalation, plaintext credentials, client-only authorization, or token/secret logging.

**Acceptance checks:** valid login works; invalid login fails; missing/expired/invalid tokens are rejected; each role is denied unauthorized operations; one user's private records cannot be accessed by another user.

### 8.2 Company and account management

**MUST:** company create/read/update/list operations, validated fields, search, filters, allowlisted sorting, bounded server-side pagination, and role/team visibility.

Core company fields include name, website, industry, location, employee count, annual revenue, company size, account status, and intent score.

**SHOULD:** archive companies rather than permanently deleting accounts that are referenced by historical activity or campaigns.

**MUST NOT:** accept unbounded list queries, trust client-provided intent scores or owner/team IDs, accept arbitrary MongoDB query objects, or expose records outside the caller's scope.

Phase 3 access policy:
- Admin: all companies and all company operations.
- Sales Manager: read/manage companies in the authenticated manager's team; may assign an account only to an active Sales Representative in that same team.
- Sales Representative: read/manage only companies where the authenticated user is the owner; newly created records are owned by that user.
- Marketing Manager: read active company accounts for campaign audience selection; no company create/update/archive operations.

The Company record uses server-managed `ownerUser`, `teamId`, `createdBy`, `updatedBy`, `isArchived`, `archivedAt`, and `archivedBy`. The company CRUD API rejects client-supplied `intentScore` and initializes new records to 0. The future Intent Scoring service is responsible for trusted score updates.

Phase 3 uses company-size values Startup/Small/Medium/Large/Enterprise and account-status values Prospect/Active/Customer/Inactive/Churned. These enum values are implementation choices because the original architecture lists the fields but does not specify exact enum members.

**Acceptance checks:** test each role's list and record-ID scope; reject forged owner/team/score fields; verify search/filter/sort/page limits; archive and restore records without deleting them; and preserve history for later company relationships.

### 8.3 Contact and lead management

**MUST:** contacts belong to companies through ObjectId references; leads reference their company, contact, and assigned active Sales Representative; the contact must belong to the selected company; status transitions are validated; assignment is permission-checked; lists are paginated and sorted through allowlisted query parameters.

Required lead stages:
`New` → `Contacted` → `Qualified` → `Proposal` → `Negotiation` → `Converted` or `Lost`.

Allowed transitions follow the sequence exactly. Only Negotiation may move to Converted or Lost. Converted and Lost are terminal. A stage change must store stage, changedAt, changedBy, and an optional note.

**SHOULD:** store general interactions in a separate LeadInteraction collection; soft archive contacts/leads to preserve history; use optimistic concurrency for lead stage updates; reject moving a contact to a different company after leads reference it.

**MUST NOT:** allow a representative to assign leads to arbitrary users, change protected fields, update a lead outside their scope, create a lead whose contact belongs to another company, or silently skip/reopen a stage.

Access policy:
- Admin: all contacts and leads; may assign to any active Sales Representative.
- Sales Manager: team-scoped contacts and leads; may assign only to an active Sales Representative in the same team.
- Sales Representative: contacts on companies they own and leads assigned to self; may create leads only for their own companies and self-assign.
- Marketing Manager: no access to private contact/lead records in this module.

The repository's User and Company documents contain teamId scope values; this phase does not introduce a Team management model. Assignment notifications are deferred to the later Notifications module; do not claim a notification was delivered before that module exists.

**Acceptance checks:** validate all references and same-company contact relation; reject inactive/non-representative assignees; test cross-team and cross-representative access; test every valid/invalid stage transition; verify stage history and interaction persistence; test bounded pagination and safe errors.

### 8.4 Website activity and visitor tracking

Required demonstration events:
- Homepage visit: +5
- Product page visit: +10
- Pricing page visit: +20
- Brochure download: +15
- Contact form submission: +30
- Repeated website visit: +10

**MUST:** validate the event type, page, timestamp/session fields; use a server-controlled mapping from event type to points; prevent duplicate event processing; associate activity only with a valid or explicitly simulated company/visitor identity.

**MUST NOT:**
- claim that a browser session ID proves a person's real identity;
- claim that IP address alone reliably identifies a company or buyer;
- collect unnecessary personal data or sensitive information;
- let the client submit arbitrary score values;
- expose internal company information through a public event endpoint.

The demonstration website may send constrained activity events to a public ingestion endpoint. If that endpoint is public, add strict schema validation, rate limiting, abuse protection, and no access to private account data.

### 8.5 Buying intent scoring

Use the exact project scoring rules unless the project owner approves a documented change.

| Activity | Points |
|---|---:|
| Homepage visit | +5 |
| Product page visit | +10 |
| Pricing page visit | +20 |
| Brochure download | +15 |
| Contact form submission | +30 |
| Repeated website visit | +10 |

Classification:
- 0–39: Low Intent
- 40–69: Medium Intent
- 70–100: High Intent

**MUST:**
- Calculate scores on the backend.
- Cap the final score at 100.
- Prevent duplicate events from adding points repeatedly.
- Store enough score breakdown data to explain the result.
- Test threshold boundaries: 39/40, 69/70, and 100/above 100.
- Trigger high-intent notifications according to a defined transition rule, avoiding repeated alerts on every recalculation.

**MUST NOT:**
- calculate authoritative scores only in React;
- accept a score from the client as trusted input;
- change point values or threshold boundaries silently;
- describe this rules-based score as a trained machine-learning prediction.

### 8.6 Marketing campaign management

**MUST:** create and manage campaigns, validate target criteria and dates, select companies using backend filters, and record campaign-to-company membership.

**SHOULD:** define how enquiries and converted leads are attributed to a campaign before calculating campaign conversion metrics.

**MUST NOT:** send bulk email, run paid advertisements, or connect external marketing platforms as if those features were part of the mandatory scope. Those require separate approval, provider credentials, consent/compliance review, and testing.

### 8.7 Analytics dashboard

**MUST:** calculate dashboard metrics from persisted application data using backend queries/aggregations. Apply the same role/team visibility rules as operational pages.

Core metrics include total companies, contacts, leads, high-intent accounts, active campaigns, converted leads, conversion rate, and estimated open pipeline.

**MUST NOT:** hardcode production dashboard totals, expose unrestricted cross-team data, or calculate metrics from inconsistent client-only mock data while presenting them as live.

For empty datasets, show a clear empty state rather than fabricated values. Document the formula and denominator used for conversion rate and pipeline metrics.

### 8.8 Tasks and notifications

**MUST:** support task creation, assignment, due dates, status updates, completion, and authorized task views. Persist notifications in MongoDB before attempting realtime delivery.

**SHOULD:** make notification creation idempotent for repeated triggers and let clients retrieve missed notifications through REST.

**MUST NOT:** treat Socket.IO delivery as durable storage or assume every user is connected when an event is emitted.

## 9. API design rules

- Prefix application endpoints with `/api`.
- Use nouns for resources and standard HTTP methods.
- Use correct status codes: 200/201 for successful reads/creates, 400 for invalid input, 401 for unauthenticated requests, 403 for forbidden actions, 404 for missing resources, and 500 for unexpected server errors.
- Validate request body, params, and query strings.
- Use a consistent JSON response and error format.
- Do not return raw Mongoose documents if they contain private fields.
- Apply authentication and authorization to every protected endpoint.
- Apply pagination limits and allowlisted sort fields.
- Document role requirements for each route.
- Keep API versioning or compatibility changes deliberate and documented.

Example response shape (adapt consistently):

```json
{
  "success": true,
  "data": {},
  "message": "Request completed"
}
```

Example error shape:

```json
{
  "success": false,
  "message": "Invalid request",
  "errors": []
}
```

Do not expose stack traces, secrets, raw database errors, or token values in either response.

## 10. Frontend behavior and accessibility rules

- Use semantic HTML and accessible labels for inputs.
- Ensure keyboard navigation and visible focus states.
- Use clear confirmation for destructive actions.
- Disable or guard repeated submissions while a request is pending.
- Do not show success messages before the server confirms success.
- Preserve form input when a recoverable request fails.
- Make tables usable on small screens (responsive layout, horizontal scrolling, or an appropriate card view).
- Avoid relying only on color to communicate lead status or intent level.
- Display dates, numbers, and empty states consistently.
- Do not place secrets in frontend configuration; all client-side variables are public.

## 11. Validation, errors, and logging

### Validation

Validate data at both layers:
- Frontend validation improves user experience.
- Backend validation is authoritative and mandatory.

Check required fields, lengths, allowed enum values, formats, numeric ranges, dates, references, and role-specific constraints.

### Error handling

- Use centralized Express error middleware.
- Return safe, actionable messages.
- Distinguish validation, authentication, authorization, not-found, conflict, rate-limit, and unexpected errors.
- Never silently swallow a failed database write or background operation.

### Logging

Log useful operational information such as request IDs, route names, timing, and safe error codes.

Never log passwords, raw tokens, cookies, secrets, full payment/identity details, or unnecessary personal data. Sanitize user-controlled values to prevent log injection.

## 12. Performance and scalability limits

For the initial project:
- Use pagination and database indexes before adding complex infrastructure.
- Avoid loading every company, contact, activity, or lead into browser memory.
- Select only required fields for list endpoints.
- Debounce user search input.
- Avoid repeated database queries inside loops; use appropriate populate/aggregation patterns.
- Keep realtime events small and send only data the receiving user is allowed to see.

Do not add microservices, message brokers, Redis clusters, Kubernetes, or complex distributed infrastructure for the initial version unless measured requirements justify them. A modular Express application is sufficient for the defined educational scope.

## 13. AI and external-service limitations

AI features are optional extensions, not core dependencies.

### MAY be implemented after the core system

- AI-generated account summaries based on permitted stored activity.
- Sales-priority recommendations with an explanation of contributing signals.
- Natural-language search converted into validated filters.
- AI-assisted campaign copy.
- Advanced intent models, only after reliable labeled data and evaluation exist.

### MUST NOT

- make the core application unusable when an AI provider is unavailable;
- send passwords, JWTs, database credentials, or unnecessary personal data to an AI provider;
- allow generated text or generated filters to bypass authorization or validation;
- present a generated recommendation as a guaranteed fact;
- claim model accuracy without a documented evaluation dataset and test methodology;
- train or fine-tune a model on user data without an approved data policy and consent where required.

Any AI provider integration must be optional, server-side, configured through secrets, permission-scoped, rate-limited, and covered by failure handling.

## 14. Explicit out-of-scope items for the first release

Unless separately approved, do not implement or promise:

- Commercial-grade anonymous visitor identification.
- Reliable company identification based only on IP address.
- External company-data enrichment providers.
- Bulk email delivery or email automation.
- Paid advertising platform integrations.
- Payment processing or subscription billing.
- Mobile native applications.
- Complex multi-tenant billing and organization provisioning.
- Production-grade predictive AI claims.
- Microservice/distributed infrastructure.
- Any feature requiring credentials or legal/compliance review that have not been supplied.

The demo visitor tracker and simulated company association are acceptable for demonstrating the intended workflow, provided the UI and documentation clearly label simulated data.

## 15. Environment and repository safety

Maintain a committed `.env.example` containing variable names and safe placeholders only. Example:

```dotenv
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/marketpulse
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=15m
CLIENT_ORIGIN=http://localhost:5173
```

Rules:
- Real values belong in local environment files or deployment secret storage.
- Add `.env` and other secret files to `.gitignore`.
- Never paste credentials into issues, pull requests, screenshots, or logs.
- Rotate a secret immediately if it is accidentally committed or exposed.
- Do not use production database data in local development unless properly authorized and sanitized.

## 16. Git and pull request workflow

1. Start from the agreed base branch and pull the latest changes.
2. Create a descriptive branch, such as `feature/lead-management` or `fix/auth-expiry`.
3. Keep each pull request focused on one logical change.
4. Use clear commit messages, for example `feat: add lead assignment API` or `fix: enforce company ownership checks`.
5. Include a PR summary, scope, test evidence, environment/configuration changes, and known limitations.
6. Review diffs for secrets, generated files, unrelated formatting, and accidental data changes.
7. Resolve review feedback and ensure required checks pass before merge.
8. Do not merge directly to the protected/default branch unless the repository owner explicitly chooses that workflow.

## 17. Testing requirements and release gate

A feature is not complete merely because its page renders.

### Required test coverage areas

- Authentication success/failure and token validation.
- Role-based and record-level access denial.
- Input validation and safe error responses.
- CRUD behavior and related-record integrity.
- Search, filtering, sorting, and pagination.
- Lead assignment and valid status transitions.
- Activity event validation and duplicate-event handling.
- Intent score calculations, caps, and classification boundaries.
- Campaign audience selection and attribution definitions.
- Analytics correctness against known test fixtures.
- Task due-date/status behavior and notification persistence.
- Socket.IO delivery plus REST recovery of missed notifications.
- Responsive frontend behavior and loading/empty/error states.

### Definition of Done

A module is complete only when:
- Requirements and role permissions are documented.
- Backend validation and authorization are implemented.
- UI success, loading, empty, and error states exist.
- Data relationships and edge cases are handled.
- Relevant tests pass.
- No secret or sensitive data is committed or logged.
- API/environment/documentation changes are included.
- The PR has been reviewed and its limitations are disclosed.

## 18. Change-control rules

Changes to core business behavior must be reviewed and documented. This includes:
- Role permissions and ownership boundaries.
- Required lead stages.
- Activity point values and intent thresholds.
- Company/contact/lead relationships.
- Required collections and core dashboard definitions.
- Authentication and token transport policy.
- Public exposure of endpoints or personal data collection.

For each approved change, update the implementation, tests, `architecture.md`, and this document where relevant. Do not leave conflicting rules across project documents.

## 19. Known repository and implementation limitations

At the time this documentation was prepared, the repository's default-branch `README.md` describes **ShopSmart**, a MySQL shopping database exercise. The MarketPulse architecture document is on the `docs/marketpulse-architecture` branch and describes a proposed MERN architecture based on the supplied MarketPulse project specification.

Therefore:

- This file is a set of implementation standards for the proposed MarketPulse project.
- It is not proof that MarketPulse modules, APIs, database models, authentication, or integrations have already been implemented.
- The repository contents and README should be reconciled with the MarketPulse project before treating this repository as the application source of truth.
- Any feature not verified in source code and tests must be described as planned, proposed, or not yet implemented.

---

## 20. Final development principle

**Build the required workflow first. Keep security on the server. Keep business rules in backend services. Validate every boundary. Test every role. Add optional complexity only when the core product is reliable.**


## Phase 2 implementation update — Authentication and User Management

See [docs/authentication.md](./docs/authentication.md) for the selected cookie/CSRF design, request flows, route table, Postman examples, role rules, file map, and negative-test cases.

Implemented on the Phase 2 feature branch:
- bcrypt password hashing (cost 12) and password comparison; hashes are excluded from normal queries and safe responses.
- JWT signature/algorithm/issuer/audience/expiry verification plus MongoDB session checks on protected requests.
- HttpOnly SameSite cookie (Secure in production), explicit credentialed CORS, and double-submit CSRF validation.
- Login/registration rate limiting; generic invalid-credential response.
- Registration disabled by default; enabled public registration can only create Sales Representative users.
- Admin-only create/list/update user endpoints, protected role assignment, account deactivation, session revocation, and last-active-Admin protection.
- Own-profile update and password change; password change revokes all active sessions.
- React AuthContext, cookie-aware Axios client, protected routes, role-aware navigation, profile/login/register screens, and Admin user management screen.
- Bootstrap command for the first administrator and focused unit tests.

**Not yet verified:** this branch has not been run against a local MongoDB instance or browser. Unit/API integration tests, Postman negative cases, and production deployment checks must be executed before merge/release. Record-level scopes for companies/leads/campaigns are not implemented until those later modules exist.


## Phase 5 implementation update — Activity ingestion controls

The Phase 5 branch implements the Module 4 rules as follows:

- The public ingestion API accepts only `homepage_visit`, `product_page_visit`, `pricing_page_visit`, `brochure_download`, and `contact_form_submission`. `repeated_visit` is generated by the server only.
- Event-to-point mapping is defined in one backend-owned constant. Request bodies containing `points`, `intentScore`, ownership fields, or unknown fields are rejected.
- Event/page pairs must match. Visitor/session IDs and UUID idempotency keys are validated. Client timestamps must be parseable, no more than 24 hours old, and no more than 5 minutes in the future.
- The public endpoint is rate-limited to 60 requests per IP per 15 minutes. It returns no company profile data.
- A unique MongoDB index on `idempotencyKey` handles duplicate requests, including concurrent insert races. Return-visit signals use a deterministic server-generated SHA-256 key per visitor/session.
- Optional Company association is only a simulated demo link to an active Company. The endpoint does not verify the visitor's identity or ownership of that company.
- Activity history is protected and company-scoped: Admin sees all; Sales Manager sees active companies in their team; Sales Representative sees active companies they own; Marketing Manager is denied.
- The activity history UI and public demo site are implemented. No personal name, email, phone, or message is collected by the demo contact action.

**Important:** activity points are stored as snapshots for the later intent engine. Phase 5 does not change `Company.intentScore`. In a multi-instance deployment, configure a shared rate-limit store and trusted proxy settings deliberately.

See [docs/activity-tracking.md](./docs/activity-tracking.md).



## Phase 6 implementation update — Buying Intent Scoring

The Phase 6 branch implements Module 5 with these controls:

- The backend reuses the exact Phase 5 server event map: homepage 5, product 10, pricing 20, brochure 15, contact form 30, repeated visit 10.
- The Intent Scoring Service aggregates stored Activity records by event type and association type. It recalculates the score from records; it never increments the previous Company score.
- Points are derived from the fixed event map, not trusted from the Activity request or React. The final score is capped at 100 and classified using 0–39 Low, 40–69 Medium, 70–100 High.
- Company stores category and a per-event count/points breakdown, total activities, uncapped and capped score, verified score, simulated activity count and calculation timestamp.
- Automatic recalculation runs after a company-associated activity is persisted. Manual recalculation is available through `POST /api/intent/companies/:companyId/recalculate` and enforces authentication, CSRF and company record scope.
- Unique Activity idempotency keys prevent retried ingestion requests from inserting another event. Since scoring is a fresh aggregation of Activity documents, rerunning the calculation does not count the same document again. A semantically repeated action with a different idempotency key is indistinguishable from a new action and will count separately.
- Company `__v` compare-and-set updates protect against concurrent recalculation overwrites; the service retries a bounded number of times.
- A minimal Notification model/service persists a single high-intent alert per verified high-intent episode using a unique deduplication key. The marker is reset when verified score falls below 70, allowing a later distinct crossing.

**Association safety:** Phase 5's public tracker only creates simulated company associations. These records contribute to the demo score but cannot trigger sales notifications. Notification creation requires the verified subset to cross 70; a trusted verified attribution source is future work. Full notification history REST endpoints and Socket.IO delivery remain Module 8 work.

**Verification status:** focused unit tests have been added for exact weights, the ABC example, 39/40 and 69/70 boundaries, cap, empty history, recalculation determinism, association breakdown and notification transition logic. Tests, MongoDB integration, concurrent-write checks, frontend build and Postman verification have not yet been run.

See [docs/intent-scoring.md](./docs/intent-scoring.md).


## Phase 7 implementation update — Marketing Campaign Management

The Phase 7 branch implements Module 6:
- Campaign and CampaignAccounts Mongoose models with a unique campaign/company membership index.
- Marketing Manager-only create/update/audience refresh operations; Admin read access; sales roles denied.
- Strict campaign and target-criteria validation, including date ordering, score bounds, enums, array values, and rejection of client-provided membership/company IDs.
- Backend targeting filters for non-archived companies by industry, location, minimum intent score, company size, and account status.
- Audience sync upserts current eligible companies and marks no-longer-eligible membership rows Removed without deleting history.
- Campaign CRUD/read, audience, refresh, and performance REST endpoints.
- Explicit lead attribution requires active membership and an Active campaign inside its date window. Attribution is saved by the backend and cannot be edited on a lead update.
- Performance denominator and conversion definitions are documented; results do not claim email/ad engagement or causal lift.
- React campaign list, form, details, audience and performance pages.

**Verification status:** focused pure-logic tests have been added for target filters and conversion-rate math. The implementation has not been run against MongoDB, API integration tests, frontend build, or browser/Postman verification in this environment. Do not treat the feature as production verified.

See [docs/campaign-management.md](./docs/campaign-management.md).


## Phase 7 implementation update — Marketing Campaign Management

The Phase 7 branch implements Module 6:
- Campaign and CampaignAccounts Mongoose models with a unique campaign/company membership index.
- Marketing Manager-only create/update/audience refresh operations; Admin read access; sales roles denied.
- Strict campaign and target-criteria validation, including date ordering, score bounds, enums, array values, and rejection of client-provided membership/company IDs.
- Backend targeting filters for non-archived companies by industry, location, minimum intent score, company size, and account status.
- Audience sync upserts current eligible companies and marks no-longer-eligible membership rows Removed without deleting history.
- Campaign read/create/update, audience, refresh, and performance REST endpoints.
- Explicit lead attribution requires active membership and an Active campaign inside its date window. Attribution is saved by the backend and cannot be edited on a lead update.
- Performance denominator and conversion definitions are documented; results do not claim email/ad engagement or causal lift.
- React campaign list, form, details, audience and performance pages.

**Verification status:** focused tests cover targeting filters, conversion-rate math, request validation, date boundaries, client-provided company ID rejection, and membership index integrity. Tests, MongoDB integration, API authorization, frontend build, and browser/Postman verification have not been run in this environment. Treat the implementation as pending local verification.

See [docs/campaign-management.md](./docs/campaign-management.md).


## Phase 8 implementation update — Task Management & Notifications

Phase 8 (merged into `main` via PR #15) adds:
- Task and expanded Notification Mongoose models, including user/CRM references, audit fields, indexes and a unique notification dedupe key.
- Task APIs for listing, reading, creating, updating, assigning, status changes and soft archival.
- Server-side Company/Lead scope validation and active Sales Representative assignment checks.
- Role-based visibility: Admin all, Sales Manager team, Sales Representative assigned tasks; Marketing Manager denied.
- Derived Overdue state; only Pending, In Progress and Completed are persisted.
- Persistent notifications for lead assignment, lead status changes, task assignment, due-soon reminders and verified high-intent transitions.
- Socket.IO server using the existing HTTP-only JWT cookie and active MongoDB AuthSession; per-user rooms, session revocation handling and minimal socket payloads.
- REST notification history, unread count, mark-read and mark-all-read endpoints.
- React task form/list, NotificationBell, notification list/history and unread badge.
- A 24-hour due-soon scanner running every 60 seconds with unique-key deduplication.

**Verification status:** focused tests have been added. Backend tests, MongoDB integration, socket browser testing, frontend build and end-to-end assignment/offline recovery checks have not been executed in this environment. Treat the branch as pending local verification.

See [docs/task-notifications.md](./docs/task-notifications.md).


## Phase 9 implementation update — Analytics Dashboard

- Added authenticated `GET /api/analytics/dashboard` with validated date range filters (default 30 days; maximum 366 days).
- Added MongoDB aggregation pipelines for company totals/high-intent breakdown, contact totals, lead totals/stages/monthly trends, active campaigns, and current open pipeline.
- Reused existing company/contact/lead role-scope helpers; restricted role metrics are null rather than zero.
- Defined conversion rate as Converted / (Converted + Lost), and high intent as verified score >=70 (simulated activity excluded).
- Replaced the placeholder dashboard with live KPI cards, date filters, Recharts visualizations, loading/error/empty states, and role-aware metric visibility.
- Added focused analytics formula/date/scope tests and [docs/analytics-dashboard.md](./docs/analytics-dashboard.md).

**Verification status:** focused tests, full backend tests, live MongoDB aggregation, frontend build and browser/API role checks have not been executed in this environment.
