# MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform

> **Build. Analyze. Prioritize. Convert.**

MarketPulse is a proposed MERN-stack B2B sales and marketing intelligence platform. It is designed to help sales and marketing teams organize target companies, manage contacts and leads, track website engagement, calculate buying intent, run campaigns, and monitor performance.

This repository currently contains **project documentation and implementation guidance**. It is not yet a verified, runnable MERN application. Features described below are the intended project scope, not claims that the corresponding code has already been implemented.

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
- [Project documentation](#project-documentation)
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

The documented design uses **bcrypt** for password hashing and **JWT** for authenticated requests. The following is the intended flow; it should not be interpreted as proof that authentication code is already present.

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
| GET / POST | `/api/companies` | List or create companies |
| GET / PUT / DELETE | `/api/companies/:id` | Read, update, or delete/archive a company |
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

This repository currently provides the documentation listed below; it does not yet contain the frontend/backend source code or a runnable application setup. Therefore, there are no application install or start commands at this stage.

### Planned application setup (once source folders are added)

Expected prerequisites:

- Node.js (LTS release) and npm.
- MongoDB local installation or MongoDB Atlas database.
- Git.
- Postman (recommended for API testing).

The intended application layout is:

```text
project-root/
├── frontend/
├── backend/
├── architecture.md
├── implementation.md
└── README.md
```

When the application is implemented, add the actual `npm install`, environment configuration, database setup, and start commands here. Do not copy placeholder commands as if they were verified.

## Project documentation

- [architecture.md](./architecture.md) — overall architecture, module responsibilities, data flow, and proposed components.
- [implementation.md](./implementation.md) — implementation standards, security rules, constraints, and testing/release guidance.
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

<sub>Documentation and proposed architecture — application implementation status must be updated as source code and tests are added.</sub>

The intended outcome is a working educational B2B sales intelligence platform that demonstrates full-stack development, secure authentication, database design, business logic, API integration, analytics, and realtime notifications.

---

**Author:** Garv Korat
