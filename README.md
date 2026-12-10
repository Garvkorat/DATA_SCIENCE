# MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform

> **Build. Analyze. Prioritize. Convert.**

MarketPulse is a proposed MERN-stack B2B sales and marketing intelligence platform. It is designed to help sales and marketing teams organize target companies, manage contacts and leads, track website engagement, calculate buying intent, run campaigns, and monitor performance.

The repository includes implementation code for all eight core modules, including Phase 8 task management/persistent notifications and Phase 9 analytics. The deployment and quality work is tracked in the open deployment pull request. Source-code coverage is not the same as production verification; MongoDB integration, browser journeys and Socket.IO runtime checks must pass before production readiness can be claimed.

## Core modules

| Module | Purpose |
| --- | --- |
| Authentication and user management | Registration/login, profiles, password changes, protected routes, role permissions and Admin user management |
| Company and account management | Company records, search, filters, sorting, pagination and archive/restore |
| Contact and lead management | Contacts linked to companies, lead assignment, status tracking, notes and follow-ups |
| Website activity tracking | Record demo-site visits, brochure downloads and enquiries |
| Buying-intent scoring | Calculate an explainable score from recorded activities |
| Campaign management | Create campaigns and select companies using audience criteria |
| Analytics dashboard | Show account, lead, campaign and sales metrics |
| Tasks and notifications | Manage follow-ups and notify users about important events |

## Documentation and project deliverables

- [System architecture](./architecture.md)
- [Implementation rules](./implementation.md)
- [Requirements traceability matrix](./docs/requirements-traceability-matrix.md)
- [Database design](./docs/database-design.md)
- [API reference](./docs/api-reference.md)
- [Phase 10 quality and deployment audit](./docs/phase-10-quality-and-deployment-audit.md)
- [Postman collection](./postman/MarketPulse.postman_collection.json)

## Team administration

Admins can create and maintain sales teams at `/admin/teams`, then assign active Sales Managers and Sales Representatives. Team membership controls sales record visibility. Moving a member updates their owned/assigned company, contact, lead and task team scopes in a MongoDB transaction. Teams cannot be deactivated while active members remain assigned.

## Getting started

### Backend

```bash
cd backend
cp .env.example .env
npm install
npm test
npm start
```

Set a private `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, and `CLIENT_ORIGIN` in the backend environment.

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run build
npm run dev
```

Set `VITE_API_BASE_URL=http://localhost:5000/api` for local development.

### Bootstrap the first administrator

Set `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` privately in the backend environment, then run:

```bash
npm run bootstrap:admin
```

Remove the bootstrap values after the one-time operation. Never commit real credentials or `.env` files.

## Deployment and readiness

The Render Blueprint is maintained in `render.yaml`. It deploys the Express API and React static site as separate services. The API health check uses `/api/health/ready`, which returns HTTP 503 until MongoDB is connected. The liveness endpoint `/api/health/live` only reports whether the process is running.

The current deployment is a staging setup. Configure Atlas network access with only the backend's required Render outbound IP ranges, verify cookie/CSRF/CORS and Socket.IO in real browsers, bootstrap the first Admin securely, and complete the acceptance checklist before production use.

**Important limitation:** demo website visitor-to-company associations are simulated, not verified real-world buyer identity. AI extensions are optional and are not required for the eight core modules.
