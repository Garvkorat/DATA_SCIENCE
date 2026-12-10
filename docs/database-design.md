# MarketPulse Database Design

MongoDB is accessed only through Mongoose in the Express backend. React must never connect directly to the database.

## Collections

| Collection | Purpose | Important references |
|---|---|---|
| `users` | User identity, password hash, role, active state and optional sales-team membership | `teamId → teams` |
| `teams` | Admin-managed sales teams and lifecycle state | `createdBy/updatedBy → users` |
| `authsessions` | Hashed session IDs, expiry and revocation state | `user → users` |
| `companies` | B2B account records, owner, team and buying-intent score | `ownerUser → users`, `teamId → teams` |
| `contacts` | People associated with a company | `company → companies`, `ownerUser → users`, `teamId → teams` |
| `leads` | Sales opportunities, stages, assignment and attribution | `company → companies`, `contact → contacts`, `assignedTo → users`, `teamId → teams`, optional campaign references |
| `leadinteractions` | Notes and interaction history for a lead | `lead → leads`, `createdBy → users` |
| `activities` | Website/demo events and idempotency keys | optional `company → companies` |
| `campaigns` | Marketing campaigns and target criteria | `createdBy/updatedBy → users` |
| `campaignaccounts` | Campaign-to-company audience membership and selected score snapshot | `campaign → campaigns`, `company → companies` |
| `tasks` | Assigned follow-ups, due dates, status and optional CRM links | `assignedTo/assignedBy → users`, optional `company → companies`, `lead → leads`, `teamId → teams` |
| `notifications` | Durable notification history and read state | `recipient/actor → users`, optional CRM/task/campaign references |

## Relationship overview

```text
Team 1 ─── * User (Sales Manager / Sales Representative)
User 1 ─── * Company (owner)
Company 1 ─── * Contact
Company 1 ─── * Lead
Contact 1 ─── * Lead
User 1 ─── * Lead (assigned representative)
Campaign 1 ─── * CampaignAccount * ─── 1 Company
Campaign 1 ─── * Lead (optional attribution)
Company 1 ─── * Activity
User 1 ─── * Task (assignee)
Lead 1 ─── * Task (optional follow-up)
User 1 ─── * Notification (recipient)
User 1 ─── * AuthSession
```

## Data integrity rules

- Team membership is restricted to active Sales Managers and Sales Representatives.
- Moving a user between teams updates the team scope on their owned/assigned companies, contacts, leads and tasks in one MongoDB transaction.
- A representative's general company access is based on company ownership; lead-linked task creation is permitted only after the lead itself passes the representative's assigned-lead scope check.
- Contact and lead services validate that referenced companies and contacts exist and are visible to the actor.
- Activity event points are assigned by the backend. The browser cannot submit its own score.
- Activity idempotency keys and campaign membership have unique indexes to prevent duplicate records.
- Notification deduplication keys are unique. Socket.IO is delivery only; MongoDB notification history is the durable record.
- Password hashes and session identifiers are not returned in normal API responses.

## Indexing

Schemas define indexes for frequently used query patterns, including company owner/team/archive lists, lead assignee/team/stage lists, task assignee/team/due-date lists, activity company/visitor/session history, campaign membership, and recipient notification history. Review actual query plans and workload before adding further indexes.
