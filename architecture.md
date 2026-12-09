# MarketPulse — Easy-to-Understand System Architecture

> **Project:** MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform  
> **Purpose:** Explain every module in simple language: why it exists, what users do, which frontend/backend parts are involved, where data is stored, and how modules communicate.
>
> This is a proposed architecture based on the MarketPulse project requirements. It describes the intended design; it does not claim that every feature is already implemented in this repository.

---

## 1. MarketPulse in simple words

Imagine a company sells software to other businesses. Its sales and marketing teams want to know:

- Which companies may be interested in buying?
- Which people work at those companies?
- Which person should the sales team contact?
- Which companies visit the product or pricing website pages?
- Which companies show strong buying interest?
- Which companies should a marketing campaign target?
- How many leads became customers?
- What follow-up work should each sales representative do?

**MarketPulse brings these activities into one application.**

### Real-life example

Suppose ABC Jewellery Ltd. visits a demo website:

1. A visitor opens the Product page.
2. The website tracker sends an activity event to MarketPulse.
3. MarketPulse saves the event in the Activities collection.
4. The Intent Scoring module adds points to ABC Jewellery's score.
5. If the score reaches High Intent, MarketPulse can notify the responsible sales person.
6. The sales team checks the company's contacts and creates a lead.
7. A manager assigns the lead to a sales representative.
8. The representative follows up and updates the lead stage.
9. The Analytics Dashboard shows the results.

That is the main business journey of MarketPulse.

## 2. Technology stack — what each technology does

| Technology | Where used | Simple explanation |
|---|---|---|
| React | Frontend | Builds the screens users see |
| React Router | Frontend | Moves between pages |
| Axios or Fetch | Frontend | Sends requests to the backend |
| Node.js | Backend runtime | Runs JavaScript on the server |
| Express.js | Backend | Receives API requests and sends responses |
| MongoDB | Database | Stores users, companies, leads, and other records |
| Mongoose | Backend/database | Defines data structures and accesses MongoDB |
| JWT | Authentication | Carries signed information to identify a logged-in user |
| bcrypt | Authentication | Creates password hashes for secure storage |
| Socket.IO | Realtime | Sends live notifications |
| Postman | Testing | Helps test backend APIs |
| Git and GitHub | Development | Track code changes and reviews |

**Important:** React does not connect directly to MongoDB. React sends a request to Express. The backend checks the request and uses Mongoose to read or write MongoDB.

## 3. Overall system architecture

Understand the big picture before studying individual modules.

~~~mermaid
flowchart TB
    USER["Admin / Sales Manager / Sales Rep / Marketing Manager"]
    REACT["React Frontend"]
    DEMO["Demo ERP Website / Activity Tracker"]
    API["Node.js + Express REST API"]
    MW["Middleware: validation, authentication, role checks"]
    CTRL["Routes and Controllers"]
    SERVICE["Business Services"]
    MODEL["Mongoose Models"]
    DB[("MongoDB")]
    SOCKET["Socket.IO"]
    USER --> REACT
    DEMO -->|"Activity events"| API
    REACT -->|"HTTP request / JSON"| API
    API --> MW --> CTRL --> SERVICE --> MODEL --> DB
    SERVICE --> SOCKET
    SOCKET -->|"Live notifications"| REACT
    API -->|"JSON response"| REACT
~~~

### Understand each layer

| Layer | What it does | Example |
|---|---|---|
| User | Person using the application | Sales Representative |
| Frontend | Displays pages and forms | Leads page |
| API | Receives frontend requests | GET /api/leads |
| Middleware | Checks login, role, and input | Is this user allowed to see this lead? |
| Controller | Handles HTTP request and response | Reads lead ID |
| Service | Executes business rules | Assigns a lead |
| Model | Defines how data is stored | Lead schema |
| Database | Saves records | MongoDB Leads collection |
| Socket.IO | Sends live events | New lead assigned |

### What happens when a user clicks Create Company?

~~~text
1. User fills the company form in React.
2. React sends POST /api/companies to Express.
3. Express validates the request.
4. Authentication middleware checks who is logged in.
5. Authorization middleware checks whether the user can create a company.
6. Company Controller receives the valid request.
7. Company Service applies company rules.
8. Company Model saves the record in MongoDB.
9. Express sends a success response to React.
10. React displays the newly created company.
~~~

Most modules follow this same request pattern.

## 4. User roles — who can use MarketPulse?

| Role | Who are they? | Main work |
|---|---|---|
| Admin | Application administrator | Manages users, roles, and all records |
| Sales Manager | Head of a sales team | Assigns leads and monitors team performance |
| Sales Representative | Sales team member | Handles assigned companies and leads |
| Marketing Manager | Marketing team member | Creates campaigns and checks campaign performance |

Example permissions:
- Admin can view all companies.
- Sales Manager can view records permitted for their team.
- Sales Representative can view assigned leads and permitted company details.
- Marketing Manager can manage campaigns and their audiences.

**Security rule:** React may hide a button from a role, but the backend must also check permission. A user must not gain access by changing a URL or sending an API request manually.

---

# 5. Module-wise architecture

There are eight core modules. Each module explains its purpose, user actions, frontend, backend, database, and flow.

## Module 1 — Authentication and User Management

### Why do we need it?

This module controls who can enter MarketPulse and what each logged-in user is allowed to do. Without authentication, anyone could access private company, contact, and lead information.

### Main features

- User registration, if enabled by the administrator.
- Login and logout.
- View/update profile and change password.
- Create, update, deactivate, and manage users (Admin).
- Assign one of the four roles.
- Protect private pages and backend APIs.

### Frontend components

| Component | Responsibility |
|---|---|
| RegisterPage | Shows registration form |
| LoginPage | Collects email and password |
| ProfilePage | Shows and updates user profile |
| AuthContext | Shares current login/session state |
| ProtectedRoute | Prevents logged-out users opening private pages |
| RoleGuard | Controls role-specific navigation/actions in UI |

### Backend components

| Component | Responsibility |
|---|---|
| User Model | Stores name, email, password hash, role, account status |
| Auth Routes | Defines register, login, logout, current-user endpoints |
| Auth Controller | Receives authentication requests |
| Auth Service | Checks credentials and creates session token |
| Authentication Middleware | Verifies JWT on protected requests |
| Role Middleware | Checks whether user has required role |

### Login flow

~~~mermaid
sequenceDiagram
    actor U as User
    participant R as React Login
    participant E as Express API
    participant A as Auth Service
    participant M as MongoDB
    U->>R: Enter email and password
    R->>E: POST /api/auth/login
    E->>A: Validate login details
    A->>M: Find user by email
    M-->>A: User record and password hash
    A->>A: Compare password using bcrypt
    A->>A: Create signed JWT
    A-->>E: Token and safe user profile
    E-->>R: Login response / session cookie
    R-->>U: Open dashboard
~~~

### How passwords and tokens are handled

- Passwords are never stored as readable text. bcrypt creates a one-way password hash.
- During login, bcrypt compares the entered password with the saved hash.
- JWT is signed on the backend using a secret stored outside source code.
- The backend verifies token signature and expiry on protected requests.
- Never put JWT secrets in React code.
- Never put passwords or tokens in logs or URLs.
- A Secure, HttpOnly, SameSite cookie is the recommended browser-session option. If bearer tokens are selected instead, document how they are stored and protected.
- Cookie-based sessions need appropriate CSRF protection for state-changing requests.
- A stateless access token normally remains valid until expiry. Immediate revocation needs a server-side session or refresh-token strategy.

### Example API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register a user |
| POST | /api/auth/login | Log in |
| POST | /api/auth/logout | Log out / clear session |
| GET | /api/auth/me | Get current user |
| PUT | /api/users/me | Update own profile |
| PUT | /api/users/me/password | Change own password |
| GET | /api/users | Admin lists users |

### Database: Users collection

Example fields:

~~~json
{
  "name": "Aarav Shah",
  "email": "aarav@example.com",
  "passwordHash": "bcrypt-hash-not-plain-password",
  "role": "Sales Representative",
  "isActive": true
}
~~~

The password value is a placeholder showing a hash, not a real password.

### Example

A Sales Representative logs in. The backend verifies the password and creates a session. If the user tries an Admin-only user-management API, the backend returns a forbidden response.

---

## Module 2 — Company and Account Management

### Why do we need it?

A company account represents a business that may buy the product or service being sold.

Example: ABC Jewellery Ltd. is one company account. MarketPulse stores its business details so sales and marketing teams can manage it.

### Main features

- Add, view, and update companies.
- Search by company name.
- Filter by industry, location, size, status, or intent score.
- Sort and paginate company lists.
- View a company's activity timeline.
- Archive a company when it should no longer appear in active work.

### Frontend components

| Component | Responsibility |
|---|---|
| CompaniesPage | Displays company list |
| CompanyTable | Shows company rows |
| CompanyForm | Adds or edits company details |
| CompanyFilters | Filters company list |
| CompanyDetailsPage | Displays one company's information |
| ActivityTimeline | Shows events associated with company |

### Backend components

- Company Model — defines company record.
- Company Routes — defines company API URLs.
- Company Controller — handles company requests.
- Company Service — contains company rules and search logic.
- Authorization middleware — checks which companies user may access.

### Company request flow

~~~mermaid
flowchart TD
    A["User opens Companies page"] --> B["React requests GET /api/companies"]
    B --> C["Express validates request"]
    C --> D["Check JWT and role/team access"]
    D --> E["Company Controller"]
    E --> F["Company Service builds filters"]
    F --> G["Company Model queries MongoDB"]
    G --> H[("Companies collection")]
    H --> I["Return permitted company records"]
    I --> J["React displays company table"]
~~~

### Company data

| Field | Meaning | Example |
|---|---|---|
| name | Business name | ABC Jewellery Ltd. |
| website | Company website | abc.example |
| industry | Business category | Jewellery |
| location | Business location | Ahmedabad, India |
| employeeCount | Number of employees | 120 |
| annualRevenue | Estimated revenue | Project-defined value |
| companySize | Size category | Medium |
| accountStatus | Relationship status | Prospect |
| intentScore | Current interest score | 55 |

### Example API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/companies | List companies |
| POST | /api/companies | Create company |
| GET | /api/companies/:id | View one company |
| PUT | /api/companies/:id | Update company |
| DELETE | /api/companies/:id | Delete/archive according to policy |

### Example

The Sales Manager adds ABC Jewellery Ltd. The backend validates the fields and saves the company. Later, the manager filters companies by the Jewellery industry and sees matching accounts.

### Implemented data and access decisions

The Phase 3 Company model includes the required business fields plus server-managed ownership and archive metadata:

- `ownerUser` identifies the responsible user.
- `teamId` identifies the team scope.
- `createdBy` and `updatedBy` provide basic audit information.
- `isArchived`, `archivedAt`, and `archivedBy` support archive/restore without deleting history.
- `intentScore` is numeric from 0 to 100 and defaults to 0. It is not accepted from browser create/update requests.

The architecture does not prescribe exact company-size or account-status values. Phase 3 uses these documented enums:
- Company size: Startup, Small, Medium, Large, Enterprise.
- Account status: Prospect, Active, Customer, Inactive, Churned.

Annual revenue is stored as a numeric estimate. No currency is assumed.

### Company access rules

| Role | Read | Create | Update / Archive | Restore |
|---|---|---|---|---|
| Admin | All companies | Yes | All | Yes |
| Sales Manager | Own team | Yes | Own team | Own team |
| Sales Representative | Own assigned companies | Yes; self-owned | Own records | No |
| Marketing Manager | Active companies for campaign audiences | No | No | No |

The backend derives record scope from the authenticated user. Sales Managers are scoped by `teamId`; Sales Representatives are scoped by `ownerUser`. Managers can assign companies only to active Sales Representatives in their own team. Admin can assign an active Sales Representative. The browser cannot set ownership, team, audit fields, or intent score.

### Company API details

- `GET /api/companies` supports validated search, filters, allowlisted sorting, bounded page/limit, and archive visibility for Admin/Sales Manager.
- `POST /api/companies` creates a company.
- `GET /api/companies/:companyId` reads a permitted company.
- `PUT /api/companies/:companyId` updates permitted editable fields.
- `DELETE /api/companies/:companyId` archives rather than permanently deletes.
- `POST /api/companies/:companyId/restore` restores an archived company for Admin/Sales Manager.

See [docs/companies.md](./docs/companies.md) for the request/response format, filters, permissions, Postman cases, and frontend verification.

---

## Module 3 — Contact and Lead Management

### First understand the difference

- **Company:** The business organization.
- **Contact:** A person who works at that business.
- **Lead:** A potential sales opportunity the sales team needs to follow up.

Example:
- Company: ABC Jewellery Ltd.
- Contact: Aarav Shah, Purchase Manager.
- Lead: Opportunity to sell MarketPulse services to ABC Jewellery Ltd.

One company can have many contacts and one or more leads.

### Main features

**Contact management**
- Add a contact to a company.
- Edit contact details.
- View contacts belonging to a company.
- Search contacts.

**Lead management**
- Create a lead using a company and contact.
- Assign a lead to a Sales Representative.
- Add notes and follow-up information.
- Change lead stage.
- View leads by status and assigned user.

### Lead stages

~~~text
New
  |
  v
Contacted
  |
  v
Qualified
  |
  v
Proposal
  |
  v
Negotiation
  |
  +------> Converted
  |
  +------> Lost
~~~

- **New:** Lead created but not contacted.
- **Contacted:** Sales team contacted the prospect.
- **Qualified:** Prospect appears suitable.
- **Proposal:** A proposal or offer has been shared.
- **Negotiation:** Commercial discussion is happening.
- **Converted:** Opportunity became a customer.
- **Lost:** Opportunity did not convert.

The backend must validate allowed stage transitions and preserve enough history for reporting.

### Frontend components

| Component | Responsibility |
|---|---|
| ContactsPage | Lists contacts |
| ContactForm | Adds/edits a contact |
| LeadsPage | Lists leads |
| LeadDetailsPage | Shows one lead and its history |
| LeadStatusControl | Updates lead stage |
| LeadAssignmentDialog | Assigns lead to a representative |
| LeadNotes | Shows/adds notes |

### Backend components

- Contact Model and Contact Service.
- Lead Model and Lead Service.
- Contact and Lead routes/controllers.
- Assignment authorization rules.
- Lead-stage validation logic.
- Notification service when a lead is assigned.

### Lead creation and assignment flow

~~~mermaid
sequenceDiagram
    actor M as Sales Manager
    participant UI as React Leads Page
    participant API as Express API
    participant S as Lead Service
    participant DB as MongoDB
    participant N as Notification Service
    M->>UI: Create lead and choose representative
    UI->>API: POST /api/leads
    API->>API: Verify JWT and manager permission
    API->>S: Validate company, contact and assignee
    S->>DB: Save lead
    DB-->>S: Saved lead
    S->>N: Notify assigned representative
    N->>DB: Save notification
    API-->>UI: Return created lead
~~~

### Database relationships

- One Company can have many Contacts.
- One Company can have many Leads.
- A Contact can be associated with one or more Leads if business rules allow it.
- One Sales Representative can be assigned many Leads.

### Example API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | /api/contacts | List/create contacts |
| GET/PUT | /api/contacts/:id | View/update contact |
| GET/POST | /api/leads | List/create leads |
| GET/PUT | /api/leads/:id | View/update lead |

### Example

The manager creates a lead for ABC Jewellery Ltd., selects Aarav Shah as the contact, and assigns it to sales representative Riya. Riya sees the lead in her assigned-leads list. Durable notification delivery is handled by the later Tasks and Notifications module.

### Implemented Phase 4 data and workflow rules

- Contacts store a required `company` ObjectId reference. Owner and team scope are derived from the selected company.
- Leads store required `company`, `contact`, and `assignedTo` ObjectId references. The contact must belong to the selected company and the assignee must be an active Sales Representative.
- Lead stages follow the exact sequence: New → Contacted → Qualified → Proposal → Negotiation → Converted or Lost. Converted and Lost are terminal stages.
- Stage history is embedded in Lead with stage, timestamp, actor, and optional note. General interactions are stored as separate LeadInteraction documents.
- Admin can access all sales CRM records. Sales Managers are scoped to their team. Sales Representatives can access only their own contacts/companies and assigned leads. Marketing Manager does not receive access to private sales CRM records in this module.
- Contacts and leads are archived rather than permanently deleted. Moving a contact to a different company is rejected after it is referenced by a lead.
- Assignment notifications are deferred until the durable notification module exists; this module does not claim to send a notification.

See [docs/contacts-leads.md](./docs/contacts-leads.md) for schemas, endpoints, transitions, permissions, Postman scenarios, and frontend verification.

---

## Module 4 — Website Activity and Visitor Tracking

### Why do we need it?

A company may show interest before contacting the sales team. A visitor may read the Product page, visit Pricing, or download a brochure. This module records those actions.

### Demo website pages

The project includes a demonstration ERP website with pages such as Home, Product, Pricing, About, Contact, and brochure download.

A small tracking script or frontend event handler sends selected actions to the MarketPulse backend.

### What is an activity event?

An activity event is one recorded action. Examples:

- homepage_visit
- product_page_visit
- pricing_page_visit
- brochure_download
- contact_form_submission
- repeated_visit

### Tracking flow

~~~mermaid
sequenceDiagram
    actor V as Website Visitor
    participant W as Demo ERP Website
    participant API as MarketPulse Activity API
    participant S as Activity Service
    participant DB as MongoDB
    V->>W: Opens Pricing page
    W->>API: POST /api/activities
    API->>S: Validate event and session
    S->>S: Check duplicate event
    S->>DB: Save activity
    DB-->>S: Activity saved
    S-->>API: Event accepted
    API-->>W: Success response
~~~

### Activity data

| Field | Meaning |
|---|---|
| companyId | Company associated with activity, if known |
| visitorId | Demo or pseudonymous visitor identifier |
| sessionId | Groups actions in one browsing session |
| eventType | What happened |
| page | Page where it happened |
| createdAt | When it happened |
| metadata | Optional limited event details |

### Important limitation

For this educational demonstration, a visitor can be linked to a company using a demo form or simulated identity. A browser session ID does not prove a person's real identity. An IP address alone does not reliably identify a company.

Do not collect unnecessary personal data. The public activity endpoint must accept only known event types, apply rate limits, and never expose private company records.

### Example

A visitor opens the Pricing page. The tracker sends pricing_page_visit. The backend saves the event. The Intent Scoring module can use this activity to update the company's score.

---

## Module 5 — Buying Intent Scoring Engine

### Why do we need it?

Sales teams cannot contact every company at once. They need a way to prioritize accounts that show more interest.

The Intent Scoring module gives a company a score based on website activities recorded by Module 4.

**This project uses a rules-based score. It is not automatically a machine-learning prediction.**

### Activity points

| Activity | Points |
|---|---:|
| Homepage visit | +5 |
| Product page visit | +10 |
| Pricing page visit | +20 |
| Brochure download | +15 |
| Contact form submission | +30 |
| Repeated website visit | +10 |

### Intent categories

| Score | Category | Meaning |
|---|---|---|
| 0–39 | Low Intent | Limited recorded interest |
| 40–69 | Medium Intent | Some recorded interest |
| 70–100 | High Intent | Stronger recorded interest |

The final score is capped at 100.

### Score calculation example

ABC Jewellery has these activities:

| Activity | Points |
|---|---:|
| Homepage visit | 5 |
| Product page visit | 10 |
| Pricing page visit | 20 |
| Brochure download | 15 |
| **Total** | **50** |

ABC Jewellery's score is 50, so its category is **Medium Intent**.

### Scoring flow

~~~mermaid
flowchart TD
    A["New activity received"] --> B["Activity Service validates event"]
    B --> C["Check event was not already counted"]
    C --> D["Intent Service looks up event points"]
    D --> E["Calculate company score"]
    E --> F["Cap score at 100"]
    F --> G{"Which score range?"}
    G -->|"0 to 39"| H["Low Intent"]
    G -->|"40 to 69"| I["Medium Intent"]
    G -->|"70 to 100"| J["High Intent"]
    H --> K["Save score and category"]
    I --> K
    J --> K
    K --> L["Notify on qualifying high-intent transition"]
~~~

### Backend components

- Intent Service — contains points and score calculation.
- Activity Model — provides accepted activity records.
- Company Model — stores current score/category.
- Notification Service — creates a notification when the defined high-intent condition is met.

The score must be calculated on the backend. The browser must not submit an arbitrary score.

### Important rules

- Count an activity only once using a unique event ID or idempotency key.
- Use the fixed event-to-points mapping on the server.
- Cap the score at 100.
- Test category boundaries: 39/40 and 69/70.
- Avoid repeated high-intent notifications every time the score is recalculated.
- Explain the score using its activity breakdown.

### Example

ABC Jewellery has a score of 50. Later it submits the contact form and receives another 30 points. Its score becomes 80 and its category changes to High Intent. MarketPulse can notify the responsible sales user.

---

## Module 6 — Marketing Campaign Management

### Why do we need it?

A marketing campaign is a planned marketing activity aimed at selected companies.

Example: a Marketing Manager wants to target medium and large jewellery companies in India whose intent score is at least 60.

### Main features

- Create and update a campaign.
- Add campaign name and description.
- Select target industry and location.
- Set a minimum intent score.
- Select eligible companies.
- Set campaign start/end dates.
- Change campaign status.
- Review campaign results.

### Campaign example

~~~text
Campaign Name: Jewellery Growth Campaign
Target Industry: Jewellery
Target Location: India
Minimum Intent Score: 60
Company Size: Medium or Large

MarketPulse searches Companies and selects matching accounts.
~~~

### Frontend components

- CampaignsPage — shows campaigns.
- CampaignForm — creates/updates campaign criteria.
- CampaignDetailsPage — shows one campaign.
- CampaignAudience — displays selected companies.
- CampaignAnalytics — displays campaign performance.

### Backend components

- Campaign Model — stores campaign configuration.
- Campaign Routes and Controller — handles API requests.
- Campaign Service — validates criteria and selects companies.
- CampaignAccounts Model — connects campaign with selected companies.
- Analytics Service — calculates campaign performance.

### Campaign targeting flow

~~~mermaid
flowchart TD
    A["Marketing Manager creates campaign"] --> B["React sends campaign criteria"]
    B --> C["Express validates user and criteria"]
    C --> D["Campaign Service"]
    D --> E["Query Companies collection"]
    E --> F["Find matching companies"]
    F --> G["Save Campaign"]
    G --> H["Save CampaignAccounts membership"]
    H --> I["Show selected audience"]
    I --> J["Later calculate campaign outcomes"]
~~~

### Database relationships

- One Marketing Manager can create many Campaigns.
- One Campaign can target many Companies.
- One Company can belong to many Campaigns.
- CampaignAccounts stores the campaign/company relationship.

### Campaign metrics

- Number of targeted companies.
- Number of targeted contacts.
- Enquiries recorded.
- Leads converted.
- Campaign conversion rate.

Email delivery and paid advertising integrations are not required for the core project. Campaign outcomes can be demonstrated using recorded or simulated engagement data, clearly labelled as such.

### Phase 7 implementation decisions

- Campaign criteria are evaluated on the backend against non-archived Companies. Industry is an exact case-insensitive match; location is a case-insensitive substring; minimum intent is inclusive; size and account-status arrays are optional allowlists.
- CampaignAccounts is the many-to-many join collection. A unique campaign/company index prevents duplicate rows. Refresh marks non-matching memberships Removed rather than deleting their history.
- Only Marketing Managers create, update, or refresh audiences. Admin can inspect; sales roles cannot access campaign APIs.
- Lead attribution is explicit: a lead can be attributed only when its company is an active member of an Active campaign and the lead is created inside the campaign date window. The backend writes Campaign and CampaignAccount references.
- Enquiries are non-archived leads carrying the campaign reference; conversions are those leads at Converted stage; conversion rate uses attributed enquiries as its denominator. This is recorded CRM attribution, not causal proof.
- Email delivery, paid ads, opens, clicks, and impressions are not implemented.

See [docs/campaign-management.md](./docs/campaign-management.md) for schemas, API examples, targeting rules, attribution, and test cases.

---

## Module 7 — Analytics Dashboard

### Why do we need it?

The dashboard gives managers a quick view of business performance. Instead of opening every company and lead, the user sees totals and charts.

### Main dashboard metrics

| Metric | Meaning |
|---|---|
| Total Companies | Number of company accounts |
| Total Contacts | Number of contact records |
| Total Leads | Number of leads |
| High Intent Companies | Companies with score 70–100 |
| Active Campaigns | Campaigns currently active |
| Converted Leads | Leads with Converted status |
| Conversion Rate | Converted leads divided by the defined lead population |
| Open Pipeline | Estimated value of open opportunities, if values are maintained |

The project should document the exact date range and denominator used in conversion-rate calculations.

### Dashboard charts

- Leads by status.
- Companies by industry.
- Monthly lead generation.
- Campaign performance.
- High-intent companies.
- Sales representative performance.

### Frontend components

- DashboardPage — main dashboard layout.
- SummaryCard — displays one metric.
- LeadsByStatusChart — lead stage chart.
- CompaniesByIndustryChart — industry chart.
- CampaignPerformanceChart — campaign results.
- SalesPerformanceChart — team results.

### Backend components

- Analytics Routes.
- Analytics Controller.
- Analytics Service.
- MongoDB aggregation queries.
- Role/team scope checks.

### Dashboard data flow

~~~mermaid
flowchart TD
    A["User opens Dashboard"] --> B["React calls GET /api/analytics/dashboard"]
    B --> C["Verify login and role"]
    C --> D["Analytics Controller"]
    D --> E["Analytics Service"]
    E --> F["MongoDB aggregation queries"]
    F --> G[("Companies / Leads / Campaigns / Users")]
    G --> H["Calculate totals and chart data"]
    H --> I["Return JSON response"]
    I --> J["React renders cards and charts"]
~~~

### Important rules

- Dashboard values must come from saved application data.
- Do not show hardcoded sample totals as live production values.
- Apply the same data permissions as Companies and Leads.
- Show a useful empty state when no records exist.
- Use consistent date ranges and metric formulas.

### Example

A Sales Manager opens the dashboard and sees 120 companies, 45 leads, and 12 high-intent companies. Those values are calculated by the backend from records the manager is allowed to view.

---

## Module 8 — Task Management and Notifications

### Why do we need it?

A lead needs follow-up. A Sales Representative may need to call a contact tomorrow, send a proposal, or arrange a meeting.

Tasks help users remember and track work. Notifications alert users when something important happens.

### Task features

- Create a task.
- Assign a task to a user.
- Link a task to a company or lead.
- Set a due date.
- Update task status.
- View pending, completed, and overdue tasks.

Task statuses:
- Pending
- In Progress
- Completed
- Overdue (may be derived from due date and incomplete status)

### Notification examples

- A new lead has been assigned to you.
- A company has reached High Intent.
- A task is due soon.
- A lead status has changed.
- A campaign has reached a defined target.

### Frontend components

- TasksPage — shows tasks.
- TaskForm — creates/updates a task.
- TaskDetails — shows task information.
- NotificationBell — shows unread count.
- NotificationList — shows notification history.
- NotificationItem — displays one notification.

### Backend components

- Task Model and Task Service.
- Notification Model and Notification Service.
- Task and Notification routes/controllers.
- Socket.IO server for realtime delivery.
- Socket authorization so users receive only their permitted notifications.

### How notifications work

~~~mermaid
sequenceDiagram
    participant L as Lead Service
    participant N as Notification Service
    participant DB as MongoDB
    participant S as Socket.IO
    participant R as React App
    L->>N: Lead assigned to representative
    N->>DB: Save notification
    DB-->>N: Notification saved
    N->>S: Emit to authorized user room
    S-->>R: New notification event
    R-->>R: Update notification bell/list
    R->>N: GET /api/notifications for history
~~~

### Why both MongoDB and Socket.IO?

- MongoDB saves notification history permanently.
- Socket.IO sends a notification immediately to a connected user.
- If a user is offline, the saved notification can still be loaded later from the API.

Socket.IO is not a replacement for database storage.

### Example

A Sales Manager assigns a lead to Riya. MarketPulse saves a notification in MongoDB and sends a realtime event to Riya. If Riya is offline, she can still see the notification when she logs in and loads notification history.

---

# 6. How all eight modules work together

The modules are connected; they are not eight separate applications.

~~~mermaid
flowchart TD
    A["1. Authentication: user logs in"] --> B["2. Company Management: company records"]
    B --> C["3. Contact and Lead Management"]
    D["4. Website Activity Tracking"] --> E["5. Intent Scoring"]
    B --> E
    E --> F["6. Campaign Management"]
    C --> G["8. Tasks and Notifications"]
    E --> G
    F --> H["7. Analytics Dashboard"]
    C --> H
    B --> H
    E --> H
    G --> H
~~~

### Complete business journey

1. Admin creates user accounts and gives each user a role.
2. Sales Manager adds ABC Jewellery Ltd. as a company.
3. Contact information for the company's Purchase Manager is added.
4. A visitor uses the demo website and visits Product and Pricing pages.
5. The activity tracker sends events to MarketPulse.
6. Intent Scoring calculates the company's score.
7. Marketing Manager creates a campaign and targets eligible companies.
8. Sales Manager creates a lead and assigns it to a representative.
9. The representative receives a notification and creates follow-up tasks.
10. The representative updates the lead through Contacted, Qualified, Proposal, Negotiation, and finally Converted or Lost.
11. Analytics shows company, lead, campaign, and team metrics.


### Phase 8 implementation decisions

- Tasks are scoped by assignee: Admin sees all, Sales Manager sees their team's assigned tasks, and Sales Representative sees only their own. Marketing Manager has no task-management access.
- Tasks must reference a visible company or lead. If both are supplied, the lead must belong to the company. Assignees must be active Sales Representatives; Managers can assign within their team and Representatives can assign only to themselves.
- Stored task statuses are Pending, In Progress, and Completed. Overdue is derived from dueAt and incomplete status, never stored as a writable status.
- Notifications are persisted before realtime delivery. A unique dedupeKey prevents repeat records; REST history and unread count recover missed notifications for offline users.
- Socket connections validate the existing HTTP-only access cookie, JWT and active AuthSession. Connections join only their authenticated user's room. Socket events contain notification ID/type/time; the client fetches private notification details through recipient-scoped REST APIs.
- Due-soon reminders are scanned every 60 seconds for tasks due within 24 hours. A task ID + dueAt dedupe key prevents repeated reminders.
- Lead assignment, lead status changes, task assignment and verified high-intent transitions create persistent notifications. Campaign-target notification type is supported, but automatic triggering awaits a campaign target definition.

See [docs/task-notifications.md](./docs/task-notifications.md) for schemas, APIs, role rules, event flow, Socket.IO authentication, and test guidance.

---

## 7. Database architecture — where is information stored?

MongoDB stores data in collections. A collection is similar to a table in a relational database, although MongoDB stores documents.

| Collection | What it stores | Example |
|---|---|---|
| Users | Login identity, role, account status | Riya, Sales Representative |
| Companies | Business account details | ABC Jewellery Ltd. |
| Contacts | People working at companies | Purchase Manager |
| Leads | Sales opportunities and stages | ABC Jewellery opportunity |
| Activities | Website actions | Pricing page visit |
| Campaigns | Marketing campaign details | Jewellery Growth Campaign |
| CampaignAccounts | Companies linked to campaigns | Campaign X → ABC Jewellery |
| Tasks | Follow-up work | Call Purchase Manager |
| Notifications | User notification history | New lead assigned |

### Relationship diagram

~~~mermaid
erDiagram
    USERS ||--o{ LEADS : assigned_to
    USERS ||--o{ TASKS : assigned_to
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ CAMPAIGNS : creates
    COMPANIES ||--o{ CONTACTS : has
    COMPANIES ||--o{ LEADS : has
    COMPANIES ||--o{ ACTIVITIES : records
    COMPANIES ||--o{ CAMPAIGN_ACCOUNTS : selected_in
    CAMPAIGNS ||--o{ CAMPAIGN_ACCOUNTS : contains
    CONTACTS ||--o{ LEADS : linked_to
    LEADS ||--o{ TASKS : follow_up
    COMPANIES ||--o{ TASKS : related_to
~~~

### Relationship example

- ABC Jewellery Ltd. is a document in Companies.
- Aarav Shah is a document in Contacts with a reference to ABC Jewellery.
- A sales opportunity is a document in Leads with references to company, contact, and assigned user.
- A pricing-page visit is a document in Activities with a reference to company or demo visitor.
- A campaign is a document in Campaigns.
- CampaignAccounts links the campaign with ABC Jewellery.
- A follow-up call is a document in Tasks.
- A new-lead alert is a document in Notifications.

Use references rather than copying all company/contact information into every related document.

## 8. Frontend folder architecture

Suggested React project structure:

~~~text
frontend/
└── src/
    ├── app/
    │   ├── App.jsx
    │   └── router.jsx
    ├── components/
    │   ├── common/
    │   ├── layout/
    │   └── charts/
    ├── features/
    │   ├── auth/
    │   ├── users/
    │   ├── companies/
    │   ├── contacts/
    │   ├── leads/
    │   ├── activities/
    │   ├── campaigns/
    │   ├── analytics/
    │   ├── tasks/
    │   └── notifications/
    ├── services/
    │   └── apiClient.js
    ├── context/
    │   └── AuthContext.jsx
    ├── hooks/
    ├── utils/
    ├── styles/
    └── main.jsx
~~~

### What do these folders mean?

- app/: starts React and defines routes.
- components/common/: reusable buttons, inputs, modals, and tables.
- components/layout/: navbar, sidebar, and page layout.
- features/: code grouped by business module.
- services/: functions that call backend APIs.
- context/: shared state such as current authentication information.
- hooks/: reusable React hooks.
- utils/: common helper functions.
- styles/: global styles and theme files.

## 9. Backend folder architecture

Suggested Node.js and Express structure:

~~~text
backend/
├── config/
│   ├── database.js
│   └── socket.js
├── models/
│   ├── User.js
│   ├── Company.js
│   ├── Contact.js
│   ├── Lead.js
│   ├── Activity.js
│   ├── Campaign.js
│   ├── CampaignAccount.js
│   ├── Task.js
│   └── Notification.js
├── routes/
│   ├── authRoutes.js
│   ├── companyRoutes.js
│   ├── contactRoutes.js
│   ├── leadRoutes.js
│   ├── activityRoutes.js
│   ├── campaignRoutes.js
│   ├── analyticsRoutes.js
│   ├── taskRoutes.js
│   └── notificationRoutes.js
├── controllers/
├── services/
├── middleware/
│   ├── authenticate.js
│   ├── authorizeRoles.js
│   ├── validateRequest.js
│   └── errorHandler.js
├── validators/
├── utils/
├── app.js
└── server.js
~~~

### Difference between routes, controllers, services, and models

For Create Lead:

- **Route:** Defines POST /api/leads.
- **Middleware:** Checks login, role, and input validity.
- **Controller:** Reads request and calls lead service.
- **Service:** Checks company/contact/assignee permissions and applies lead rules.
- **Model:** Defines Lead document structure and saves it through Mongoose.
- **MongoDB:** Stores the new lead document.

Do not put all these responsibilities into one file.

## 10. Main API list

These are proposed REST endpoints for the modules. Exact request fields and permission rules should be documented when each endpoint is implemented.

| Module | Method | Endpoint | Purpose |
|---|---|---|---|
| Auth | POST | /api/auth/register | Register |
| Auth | POST | /api/auth/login | Login |
| Auth | POST | /api/auth/logout | Logout |
| Auth | GET | /api/auth/me | Current user |
| Companies | GET | /api/companies | List companies |
| Companies | POST | /api/companies | Create company |
| Companies | GET | /api/companies/:id | Company details |
| Companies | PUT | /api/companies/:id | Update company |
| Contacts | GET/POST | /api/contacts | List/create contacts |
| Leads | GET/POST | /api/leads | List/create leads |
| Leads | GET/PUT | /api/leads/:id | View/update lead |
| Activities | POST | /api/activities | Record activity |
| Activities | GET | /api/activities | View activity |
| Campaigns | GET/POST | /api/campaigns | List/create campaigns |
| Campaigns | GET/PUT | /api/campaigns/:id | View/update campaign |
| Analytics | GET | /api/analytics/dashboard | Dashboard data |
| Tasks | GET/POST | /api/tasks | List/create tasks |
| Tasks | GET/PUT | /api/tasks/:id | View/update task |
| Notifications | GET | /api/notifications | Notification history |
| Notifications | PATCH | /api/notifications/:id/read | Mark notification read |

## 11. Security rules — what must never happen?

1. Never save plaintext passwords. Use bcrypt hashes.
2. Never put JWT secrets or database credentials in frontend code.
3. Never commit real .env files or secrets to GitHub.
4. Never trust a role value sent by the browser.
5. Never rely only on React to protect private APIs.
6. Never allow a user to access another user's records by changing an ID.
7. Never accept arbitrary score points from the visitor's browser.
8. Never accept arbitrary MongoDB query objects from API clients.
9. Never expose password hashes, tokens, stack traces, or private records in API responses.
10. Validate all input on the backend and use HTTPS in deployment.

## 12. What is included and what is optional?

### Core project scope

- Four roles and authentication.
- Company and account management.
- Contact and lead management.
- Demo website activity tracking.
- Rules-based buying intent score.
- Campaign creation and company targeting.
- Analytics dashboard.
- Tasks and notifications.

### Optional future enhancements

- AI-generated company summaries.
- AI sales recommendations.
- Natural-language company search.
- AI-assisted campaign content.
- Advanced machine-learning intent prediction.
- External company enrichment services.
- Email marketing and advertising integrations.

Do not start optional AI or external integrations before the eight core modules work correctly. Do not describe a rules-based score as machine learning.

## 13. Suggested implementation order

Build in this order because later modules depend on earlier modules:

| Step | Build | Why? |
|---:|---|---|
| 1 | Project setup and MongoDB connection | Establish frontend/backend/database |
| 2 | Authentication and roles | Secure the application |
| 3 | Company management | Other records refer to companies |
| 4 | Contacts and leads | Sales workflow depends on companies and users |
| 5 | Website activity tracking | Creates activity data |
| 6 | Intent scoring | Uses activity and company records |
| 7 | Campaign management | Uses company and intent filters |
| 8 | Tasks and notifications | Supports sales follow-up and alerts |
| 9 | Analytics dashboard | Summarizes data from other modules |
| 10 | Testing and deployment | Verify the complete workflow |

## 14. Testing checklist

Before marking a module complete, verify:

- Valid inputs work.
- Invalid inputs return a clear error.
- Logged-out users cannot access protected APIs.
- Each role can access only permitted actions and records.
- Database relationships are valid.
- Search and pagination work.
- Loading, empty, success, and error UI states are handled.
- Duplicate website events do not add score twice.
- Intent boundaries 39/40 and 69/70 work correctly.
- Notifications are saved and can be retrieved after reconnecting.
- Dashboard values match underlying test records.

## 15. Architecture assumptions and limitations

- This document explains the intended MarketPulse architecture based on the project specification.
- Module names, example component names, folder names, and REST endpoints are proposed organization, not proof that files with those names already exist.
- JWT and bcrypt are required in the described design. Cookie versus bearer-token transport and refresh-token handling must be selected and implemented deliberately.
- Website visitor/company association in the educational project may be simulated. Do not claim commercial-grade anonymous identity or IP-to-company matching.
- The intent engine described here is rules-based, not a trained ML model.
- Email delivery, paid ads, external enrichment, billing, and advanced AI are not required for the first release.
- The repository's README has described a separate ShopSmart/MySQL exercise. Confirm that this repository is intended to be the MarketPulse source of truth before treating its code as the implementation of this design.

---

## 16. Final summary

Think about MarketPulse as one connected workflow:

**Users log in → Companies are added → Contacts and Leads are managed → Website activities are recorded → Intent scores are calculated → Campaigns target companies → Tasks and notifications support follow-up → Analytics measures the results.**

If you understand this flow, you understand the main architecture of MarketPulse.

**MarketPulse — Build. Analyze. Prioritize. Convert.**


## Phase 2 implementation update — Module 1

The initial authentication implementation is documented in [docs/authentication.md](./docs/authentication.md). The selected browser transport is a short-lived JWT in an HttpOnly cookie, with a MongoDB-backed revocable session and a double-submit CSRF cookie/header. Cookie settings are HttpOnly, SameSite=Strict, Secure in production; CORS uses the explicit `CLIENT_ORIGIN`.

The backend includes User and AuthSession models, bcrypt hashing, login/register/logout/current-user/profile/password routes, JWT/session middleware, role middleware, Admin user-management routes, and a first-Admin bootstrap script. Public registration is disabled by default and, when enabled, can create only Sales Representative users. Admin creation is the only API path that accepts role assignment.

**Scope boundary:** Module 1 enforces own-profile access and Admin-only user administration. Sales Manager team-record, Sales Representative assigned-lead, and Marketing Manager campaign record scopes must be applied inside the corresponding future module services; those business collections do not exist in this phase. Do not treat React route guards as security enforcement.


## Phase 5 implementation update — Website Activity and Visitor Tracking

Implemented on the Phase 5 feature branch:

- Added the Mongoose Activity model and Activities collection with company, pseudonymous visitor/session IDs, event type, page, server-calculated points, unique idempotency key, association type, event timestamp, and indexes.
- Added public `POST /api/activities` with strict event/page/timestamp/ID validation and a 60-request-per-15-minute IP rate limit.
- Added a server-owned event map with the exact six architecture weights. The browser cannot submit `points`, `intentScore`, or the server-only `repeated_visit` event.
- Added duplicate-event protection through a unique idempotency key. A return visit is inferred only when the same pseudonymous visitor ID appears in a different session; the server adds one deterministic, idempotent `repeated_visit` event per new session.
- Added authenticated `GET /api/activities`, scoped to Admin, Sales Manager team companies, or Sales Representative-owned companies. Marketing Manager activity history is denied by default.
- Added the public `/demo` website, browser visitor/session ID generation, brochure/contact demo actions, activity history page, and company activity timeline.
- Optional company association is checked against an active Company but is explicitly stored as `simulated`. It is not verified visitor identity.

**Scope boundary:** Phase 5 records server-calculated point snapshots in Activities for the next Buying Intent Scoring module. It does not yet update `Company.intentScore`. A browser session ID and IP address are not proof of a person's or company's identity.

See [docs/activity-tracking.md](./docs/activity-tracking.md) for the schema, request/response examples, lifecycle, permissions, Postman plan, security notes, and verification steps.


## Phase 6 implementation update — Buying Intent Scoring Engine

Implemented on the Phase 6 feature branch:

- Added a backend scoring utility using the exact Module 5 event weights and Low/Medium/High boundaries. The final score is capped at 100.
- Added an Intent Scoring Service that aggregates saved Activities by event type and association type, derives points from the server-owned Phase 5 map, and stores an explainable breakdown on Company.
- Company now stores `intentScore`, `intentCategory`, per-event activity counts/points, total activity count, uncapped/capped score, verified/simulated activity counts, verified score, and calculation time.
- Activity ingestion triggers company score recalculation after the Activity is saved. Repeated requests with the same idempotency key do not create a second Activity; recalculation reads stored records rather than incrementing a previous score.
- Added optimistic version-checked Company updates with bounded retry to prevent concurrent recalculations overwriting newer snapshots.
- Added scoped manual recalculation at `POST /api/intent/companies/:companyId/recalculate`; it requires authentication, CSRF, and Admin/Sales Manager/Sales Representative access to the company.
- Added a minimal durable Notification model/service with a unique deduplication key for high-intent episodes. Full notification APIs and Socket.IO delivery remain in Module 8.

**Association safety:** all Phase 5 browser-to-company links are simulated and may affect the displayed demo score, but they are not proof of buyer identity. A sales notification is created only when the verified-activity subset crosses from below 70 to at least 70. Public activity ingestion cannot set the verified association type. No verified attribution source is implemented yet, so the public demo cannot generate a real sales notification.

**Scope boundary:** this is a deterministic rules-based score, not machine learning. It does not claim to predict purchases or guarantee buyer intent.

See [docs/intent-scoring.md](./docs/intent-scoring.md) for formulas, schema fields, API, idempotency, notification conditions, examples, Postman checks, and verification status.


## Phase 9 implementation update — Analytics Dashboard

The Analytics Dashboard is implemented through authenticated `GET /api/analytics/dashboard`. MongoDB aggregation pipelines calculate company, contact, lead, high-intent, campaign, conversion and open-pipeline metrics from persisted records. Date filtering defaults to the last 30 days and is limited to 366 days.

Role scopes reuse the existing Company, Contact and Lead scope helpers. Admin sees all records; Sales Manager sees team CRM records; Sales Representative sees owned companies/contacts and assigned leads; Marketing Manager sees company and own-campaign analytics but cannot see sales CRM metrics. Restricted KPIs are returned as null instead of misleading zeroes.

High-intent accounts require a persisted verified intent score of at least 70; simulated activity is excluded. Conversion rate is Converted / (Converted + Lost), excluding open leads. Open pipeline is a current snapshot across visible open leads and is independent of the creation-date filter.

The React dashboard includes date filters, KPI cards, Recharts lead-stage/trend and intent-distribution charts, loading/error/empty states, and role-aware messaging. See [docs/analytics-dashboard.md](./docs/analytics-dashboard.md) for pipeline details, formulas, permissions and verification instructions.

**Verification status:** focused unit tests have been added, but the backend test suite, live MongoDB aggregation, frontend dependency installation/build, browser tests and role-based API checks have not been executed in this environment.
