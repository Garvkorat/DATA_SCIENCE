# MarketPulse API Reference

Base path: `/api`  
Content type: JSON. All private endpoints require the HttpOnly `mp_access` session cookie. Unsafe methods also require `X-CSRF-Token` matching the CSRF token issued by `GET /api/auth/csrf`.

## Health

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/health/live` | Public | Process liveness; does not imply database readiness |
| GET | `/health/ready` | Public | Readiness; returns 503 until MongoDB is connected |
| GET | `/health` | Public | Compatibility readiness endpoint |

## Authentication and users

| Method | Endpoint | Access |
|---|---|---|
| GET | `/auth/csrf` | Public; obtains CSRF token |
| POST | `/auth/register` | Public only when registration is enabled |
| POST | `/auth/login` | Public; rate limited |
| POST | `/auth/logout` | Authenticated + CSRF |
| GET | `/auth/me` | Authenticated |
| PUT | `/auth/me` | Authenticated + CSRF |
| PUT | `/auth/me/password` | Authenticated + CSRF |
| GET | `/users` | Admin |
| POST | `/users` | Admin + CSRF |
| PATCH | `/users/:userId` | Admin + CSRF |

## Team management (Admin only)

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/teams` | List teams and active member counts |
| POST | `/teams` | Create a team |
| PATCH | `/teams/:teamId` | Rename, describe or deactivate a team |
| PUT | `/teams/:teamId/members/:userId` | Assign a Sales Manager/Representative; updates their record team scopes transactionally |
| DELETE | `/teams/:teamId/members/:userId` | Remove a member from the team and clear their record team scopes transactionally |

A team cannot be deactivated while active users remain assigned. Admin and Marketing Manager users cannot be assigned to sales teams.

## CRM

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET/POST | `/companies` | Authenticated; writes require CSRF and sales role | List/create companies |
| GET/PUT/DELETE | `/companies/:companyId` | Authenticated; writes require CSRF and sales role | Read/update/archive |
| GET | `/companies/owners` | Admin/Sales Manager | Assignable representatives |
| POST | `/companies/:companyId/restore` | Admin/Sales Manager + CSRF | Restore archived company |
| GET/POST | `/contacts` | Authenticated; create requires sales role + CSRF | List/create contacts |
| GET/PUT/DELETE | `/contacts/:contactId` | Authenticated; writes require sales role + CSRF | Read/update/archive contact |
| GET/POST | `/leads` | Authenticated; create requires sales role + CSRF | List/create leads |
| GET/PUT/DELETE | `/leads/:leadId` | Authenticated; writes require sales role + CSRF | Read/update/archive lead |
| PATCH | `/leads/:leadId/status` | Sales roles + CSRF | Change lead stage |
| PATCH | `/leads/:leadId/assignment` | Admin/Sales Manager + CSRF | Assign lead |
| GET/POST | `/leads/:leadId/interactions` | Authenticated; create requires sales role + CSRF | List/add notes and interactions |

## Activity and intent

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/activities` | Public, validated and rate limited | Record a pseudonymous demo activity |
| GET | `/activities` | Admin/Sales Manager/Sales Representative | List visible company activity |
| POST | `/intent/companies/:companyId/recalculate` | Sales roles + CSRF | Recalculate a visible company's score |

Public activity company association is simulated for the educational demo. It is not verified visitor identity.

## Campaigns

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/campaigns/attribution-options` | Authenticated | Campaign attribution options |
| GET/POST | `/campaigns` | Admin/Marketing Manager; create is Marketing Manager only | List/create campaigns |
| GET | `/campaigns/:campaignId` | Admin/Marketing Manager | Campaign details |
| PUT/DELETE | `/campaigns/:campaignId` | Marketing Manager + CSRF | Update/archive |
| GET | `/campaigns/:campaignId/audience` | Admin/Marketing Manager | Audience membership |
| POST | `/campaigns/:campaignId/audience/refresh` | Marketing Manager + CSRF | Recalculate audience |
| GET | `/campaigns/:campaignId/performance` | Admin/Marketing Manager | Campaign performance |

## Tasks, notifications and analytics

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET/POST | `/tasks` | Admin/Sales Manager/Sales Representative; create requires CSRF | List/create tasks |
| GET/PUT/DELETE | `/tasks/:taskId` | Sales roles; writes require CSRF | Read/update/archive task |
| PATCH | `/tasks/:taskId/status` | Sales roles + CSRF | Update task status |
| GET | `/tasks/assignees` | Sales roles | List assignable representatives |
| GET | `/notifications` | Authenticated | Notification history |
| GET | `/notifications/unread-count` | Authenticated | Unread count |
| PATCH | `/notifications/:notificationId/read` | Authenticated + CSRF | Mark one read |
| PATCH | `/notifications/read-all` | Authenticated + CSRF | Mark all read |
| GET | `/analytics/dashboard` | Authenticated | Role-scoped dashboard metrics and chart datasets |

## Error handling

The API returns JSON with `success: false` and a safe message for validation, authentication, authorization, conflict and missing-record errors. Never rely on a frontend route guard alone; backend authorization and record scope are authoritative.
