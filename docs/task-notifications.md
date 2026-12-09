# Phase 8 — Task Management & Notifications

## Architecture

MongoDB is the source of truth for tasks and notifications. Socket.IO is a best-effort realtime delivery channel only.

~~~mermaid
flowchart TD
 A["Sales Manager / Admin"] --> B["React Tasks UI"]
 B --> C["Authenticated Task REST API"]
 C --> D["Role + record-scope validation"]
 D --> E["Task Service"]
 E --> F[("MongoDB Tasks")]
 E --> G["Notification Service"]
 G --> H[("MongoDB Notifications")]
 H --> I["Socket.IO private user room"]
 I --> J["NotificationBell"]
 J --> K["Recipient-scoped REST history"]
 K --> H
~~~

### Task lifecycle

1. An authorized user submits a task with title, due date, assignee and a company or lead reference.
2. The backend validates the assignee, company/lead visibility and that a linked lead belongs to the linked company.
3. The task is saved with Pending status, assignment audit fields and team scope.
4. If assigned to another user, a notification is persisted before realtime delivery is attempted.
5. The assignee updates the task to In Progress or Completed.
6. Overdue is calculated from dueAt and the incomplete workflow status.

## Task schema

Model: backend/src/models/Task.js

| Field | Purpose |
|---|---|
| title / description | Follow-up work details |
| company | Optional Company reference |
| lead | Optional Lead reference |
| assignedTo | Active Sales Representative responsible for the task |
| assignedBy | User who last assigned/reassigned the task |
| teamId | Team snapshot used for manager visibility |
| dueAt | Required due date/time |
| status | Pending, In Progress or Completed |
| priority | Low, Medium or High |
| completedAt | Completion timestamp |
| assignedAt | Assignment timestamp used in notification deduplication |
| isArchived | Soft archive flag |
| createdBy / updatedBy | Audit references |

A task must link to at least one active, accessible Company or Lead. If both are supplied, the lead must belong to that company. The browser cannot set teamId, assignedBy, createdBy, updatedBy, completedAt or isArchived.

### Status and date rules

- Pending, In Progress and Completed are persisted.
- Overdue is derived when dueAt is earlier than the current time and the stored status is not Completed.
- Overdue is not accepted as a writable status.
- New tasks and due-date changes require a valid future date.
- Completing a task sets completedAt; moving it back to an incomplete status clears completedAt.

## Role visibility and assignment

| Role | Visibility | Assignment |
|---|---|---|
| Admin | All non-archived tasks | Active Sales Representatives |
| Sales Manager | Tasks assigned within their team | Active Sales Representatives in their team |
| Sales Representative | Tasks assigned to themselves | Self only |
| Marketing Manager | No task access | Not allowed |

The service enforces role and record scope in MongoDB queries. React route guards and hidden controls are not security boundaries.

## Task REST APIs

All task endpoints require the existing HttpOnly-cookie authentication. Mutating endpoints also require the existing CSRF protection.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /api/tasks | Sales roles | List visible tasks; status, priority, assignee, company and pagination filters |
| GET | /api/tasks/assignees | Sales roles | List permitted active assignees |
| POST | /api/tasks | Sales roles | Create and assign a task |
| GET | /api/tasks/:taskId | Sales roles | Read one visible task |
| PUT | /api/tasks/:taskId | Sales roles | Update task details/due date; Admin/Manager may reassign |
| PATCH | /api/tasks/:taskId/status | Sales roles | Set Pending, In Progress or Completed |
| DELETE | /api/tasks/:taskId | Sales roles | Soft archive |

Example create request:

~~~json
{
  "title": "Call the purchase manager",
  "description": "Follow up on the product proposal.",
  "companyId": "507f1f77bcf86cd799439011",
  "leadId": "507f1f77bcf86cd799439012",
  "assignedToId": "507f1f77bcf86cd799439013",
  "dueAt": "2026-12-12T10:30:00.000Z",
  "priority": "High"
}
~~~

A Sales Representative may omit assignedToId; the backend assigns the task to the authenticated representative. Admin and Sales Manager must select an eligible representative. The server resolves team scope from the assignee, not from client input.

## Notification schema and event types

Model: backend/src/models/Notification.js

| Field | Purpose |
|---|---|
| recipient | User who owns the notification |
| actor | User who caused the event, if applicable |
| type | Enumerated event type |
| title / message | Safe display text |
| company / lead / task / campaign | Optional internal references |
| dedupeKey | Unique idempotency key |
| metadata | Internal context; never sent over Socket.IO |
| readAt | Null until read |

Supported event types:
- lead_assigned
- lead_status_changed
- task_assigned
- task_due_soon
- company_high_intent
- campaign_target_reached (reserved for a future configured campaign goal)

The current Campaign model does not define a numeric target, so campaign_target_reached is not automatically generated. No target threshold is invented in this phase.

## Notification REST APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/notifications?page=1&limit=20 | Retrieve the authenticated user's history |
| GET | /api/notifications?unreadOnly=true | Retrieve unread notifications |
| GET | /api/notifications/unread-count | Retrieve unread badge count |
| PATCH | /api/notifications/:notificationId/read | Mark one recipient-owned notification read |
| PATCH | /api/notifications/read-all | Mark all of the current user's notifications read |

Every query is filtered by recipient = req.user._id. A user cannot read or mark another user's notification by changing an ID. REST responses omit internal metadata and CRM references.

## Notification creation, persistence and deduplication

notificationService.js follows this order:

1. Insert the Notification document into MongoDB.
2. If the unique dedupeKey already exists, treat the event as already recorded and do not emit it again.
3. Only after a successful insert, attempt Socket.IO delivery to the recipient's private user room.
4. If the recipient is offline, the notification remains available through REST history.

Dedupe keys are based on the underlying event:
- Lead assignment: lead + assignee + assignment timestamp.
- Lead status change: lead + new status + transition timestamp.
- Task assignment: task + assignee + assignment timestamp.
- Task due soon: task + dueAt timestamp.
- High intent: company + verified high-intent episode timestamp.

The unique MongoDB index is the final duplicate guard.

## Socket.IO authentication and authorization

Server configuration: backend/src/config/socket.js

- Socket.IO is attached to the same Node HTTP server as Express.
- The browser sends the existing mp_access HttpOnly cookie with credentialed Socket.IO requests.
- The handshake verifies JWT signature, issuer, audience and expiry, then checks the active MongoDB AuthSession and active User.
- Each socket joins only user:<authenticatedUserId> and its own session room. The browser cannot choose a recipient room.
- Session validity is checked periodically. Logout disconnects the revoked session; password changes and Admin role/deactivation changes disconnect that user's sockets.
- CORS permits the configured frontend origin with credentials.
- Socket.IO does not accept client-provided notification content or user IDs.
- The notification:new event contains only notification ID, type and creation time. The React client fetches title/message through the authenticated recipient-scoped REST API.

## Due-soon reminders

The backend runs a scan at startup and then every 60 seconds. It selects non-archived Pending/In Progress tasks due within the next 24 hours. A task ID + dueAt dedupe key prevents repeated scans (including scans from multiple backend instances) from creating duplicate reminders.

This is an in-process polling worker. A larger deployment can move the scan to a shared job scheduler/queue while retaining the same unique dedupe key.

## React components

- TasksPage: task list, status filter and inline status changes.
- TaskForm: create task, select a visible company/lead, choose a permitted assignee, due date and priority.
- TaskDetailsPage: task details, status update, due date and priority update.
- NotificationBell: Socket.IO connection, unread badge, recent items and REST refresh.
- NotificationList / NotificationItem: persistent history and mark-read actions.
- NotificationsPage: full history and mark-all-read.

The bell loads persisted history when mounted and after a socket reconnect. When notification:new arrives, it refreshes through REST instead of trusting event details.

## Testing and verification

Focused tests in backend/tests/task-notification.test.js cover:
- Admin, Sales Manager, Sales Representative and Marketing Manager task scopes.
- Assignee permission boundaries, including inactive users and cross-team assignments.
- Overdue derivation and completed-task behavior.
- Task request validation and rejection of protected fields.
- Writable status rules and overdue filtering.
- Notification event types, unique dedupe index and recipient index.
- Unread query validation and safe notification payload projection.

Run locally:

~~~powershell
cd backend
npm install
npm test

cd ../frontend
npm install
npm run build
~~~

Manual verification:
1. Log in as a Sales Manager and create a task assigned to a representative in the same team.
2. Confirm the Task and Notification documents are saved.
3. Confirm the representative receives notification:new while online.
4. Repeat with the representative offline; log in later and retrieve the saved notification through GET /api/notifications.
5. Try to read another user's notification ID; expect 404.
6. Try assigning to an inactive user or another team's representative; expect rejection.
7. Use a test fixture with an old dueAt; verify the API shows Overdue while MongoDB still stores Pending/In Progress.
8. Complete the task; verify it is no longer Overdue.
9. Run the due-soon scanner more than once; verify one notification for each task/dueAt pair.
10. Log out or revoke the session; verify its socket disconnects.

**Verification status:** source changes and focused tests are committed. Backend tests, MongoDB integration, socket browser checks, frontend production build and end-to-end Postman verification have not been run in this environment. Treat Phase 8 as implemented but pending local verification.
