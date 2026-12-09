# Phase 8 — Task Management and Notifications

This document describes the implementation of Module 8 in \`architecture.md\`.

## 1. Architecture

Tasks are persisted as MongoDB Task documents. Notifications are persisted before a best-effort Socket.IO event is emitted. REST APIs remain the authoritative source for history and unread state.

\`\`\`mermaid
flowchart TD
 A["Sales Manager / Admin"] --> B["Task API"]
 B --> C["Authentication, role and validation"]
 C --> D["Task Service"]
 D --> E[("Tasks collection")]
 D --> F["Notification Service"]
 F --> G[("Notifications collection")]
 G --> H["Socket.IO user room"]
 H --> I["Recipient React app"]
 I --> J["REST notification history / unread count"]
 J --> G
\`\`\`

## 2. Task schema

Model: \`backend/src/models/Task.js\`

| Field | Meaning |
|---|---|
| title, description | Follow-up details |
| company | Optional Company reference |
| lead | Optional Lead reference |
| assignedTo | Active Sales Representative responsible for the task |
| assignedBy | User who made the assignment |
| teamId | Assignee team snapshot used for manager visibility |
| dueAt | Required due date/time |
| status | Persisted workflow state |
| priority | Low, Medium, High |
| completedAt | Completion timestamp |
| assignedAt | Assignment timestamp |
| isArchived | Soft-archive flag |
| createdBy, updatedBy | Audit references |

At least one of \`company\` or \`lead\` must be provided. When both are provided, the lead must belong to that company.

Persisted statuses are exactly \`Pending\`, \`In Progress\`, and \`Completed\`. \`Overdue\` is computed when \`dueAt < now\` and the stored status is not Completed; it is never accepted as a client status update.

## 3. Task visibility and assignment

| Role | Task visibility | Assignment |
|---|---|---|
| Admin | All non-archived tasks | Any active Sales Representative |
| Sales Manager | Tasks assigned to representatives in their team | Active Sales Representatives in their team |
| Sales Representative | Tasks assigned to themselves | Themselves only |
| Marketing Manager | No task access | Not permitted |

The server resolves Company and Lead references using the existing CRM scope functions. It does not trust submitted team IDs, owner IDs, assignment audit fields, status, or archive flags.

## 4. Task APIs

All task endpoints require the existing cookie-based authentication. Mutations also require the CSRF header.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | \`/api/tasks/assignees\` | List permitted active Sales Representatives |
| GET | \`/api/tasks\` | List visible tasks; supports status, priority, page, limit, assignedToId and companyId |
| POST | \`/api/tasks\` | Create and assign a task |
| GET | \`/api/tasks/:taskId\` | Read one visible task |
| PUT | \`/api/tasks/:taskId\` | Update task details/due date or permitted assignment |
| PATCH | \`/api/tasks/:taskId/status\` | Update Pending / In Progress / Completed |
| DELETE | \`/api/tasks/:taskId\` | Soft archive a visible task |

Example create request:

\`\`\`json
{
  "title": "Call the purchase manager",
  "description": "Follow up on the product proposal.",
  "companyId": "507f1f77bcf86cd799439011",
  "leadId": "507f1f77bcf86cd799439012",
  "assignedToId": "507f1f77bcf86cd799439013",
  "dueAt": "2027-01-15T10:30:00.000Z",
  "priority": "High"
}
\`\`\`

The backend validates IDs, due dates, priority, assignee activity and team membership. New tasks require a future due date. The service records the assignee's team, not a team ID supplied by the client.

## 5. Notification schema and types

Model: \`backend/src/models/Notification.js\`

Fields include recipient, actor, optional company/lead/task/campaign references, type, title, message, unique dedupeKey, metadata, readAt and timestamps.

Supported event types:

- \`lead_assigned\`
- \`lead_status_changed\`
- \`company_high_intent\`
- \`task_assigned\`
- \`task_due_soon\`
- \`campaign_target_reached\`

A unique index on \`dedupeKey\` makes retry attempts idempotent. The recipient/time and recipient/read indexes support history and unread queries.

## 6. Notification APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | \`/api/notifications?page=1&limit=20\` | Retrieve recipient's notification history |
| GET | \`/api/notifications/unread-count\` | Retrieve unread count |
| GET | \`/api/notifications?unreadOnly=true\` | Retrieve only unread notifications |
| PATCH | \`/api/notifications/:notificationId/read\` | Mark one recipient-owned notification read |
| PATCH | \`/api/notifications/read-all\` | Mark all of the current user's notifications read |

Every database query is filtered by \`recipient = req.user._id\`. A user cannot read or mark another user's notification.

## 7. Notification creation and delivery

The Notification Service performs the following order:

1. Insert the Notification document.
2. If insertion succeeds, emit a Socket.IO event to the recipient's private room.
3. If the unique key already exists, do not emit a duplicate.
4. If the recipient is offline, the saved notification remains available through REST.

Events are created for lead assignment, lead stage changes, task assignment, due-soon reminders and verified high-intent transitions. The campaign-target notification type is supported by the schema; the architecture does not yet define a campaign target threshold or event trigger, so no automatic campaign-target event is fabricated.

The due-soon scanner runs once at startup and every 60 seconds. It finds non-archived, incomplete tasks due in the next 24 hours. The key combines task ID and dueAt, so repeated scans do not create duplicate reminders.

## 8. Socket.IO security

Server configuration: \`backend/src/config/socket.js\`.

- Socket handshake reads the existing \`mp_access\` HTTP-only cookie.
- The JWT is verified with the same issuer, audience and signing secret as HTTP authentication.
- The \`sid\` claim is hashed and checked against an active, non-revoked, unexpired AuthSession.
- The User must still be active.
- A socket joins only \`user:<authenticated-user-id>\` and its session room. The browser cannot choose a recipient room.
- Session revocation is rechecked periodically; logout disconnects that session, while password changes and admin role/deactivation changes disconnect all of that user's sockets.
- CORS allows the configured frontend origin with credentials.
- Socket.IO is used for delivery only; no client-supplied user IDs or notification content are accepted.

The \`notification:new\` event contains only notification ID, type and creation time. The React client fetches title/message through the recipient-scoped REST API. This keeps private CRM details out of socket payloads.

## 9. React UI

- \`TasksPage\`: visible task list, filters, derived overdue labels and status changes.
- \`TaskForm\`: create task, select company/lead, assign a permitted representative and choose due date/priority.
- \`NotificationBell\`: realtime connection, unread badge and recent notifications.
- \`NotificationList\` and \`NotificationItem\`: persistent notification history and mark-read actions.
- \`NotificationsPage\`: history and mark-all-read.

Socket.IO client events trigger a REST refresh; if a socket disconnects or the user was offline, history still loads from MongoDB on the next page visit.

## 10. Verification and operational notes

Focused tests cover role scope, overdue derivation, date/body validation, protected fields, persisted status enum, notification types, deduplication index and unread query validation.

Before production, run backend tests, frontend build and authenticated integration tests against MongoDB. Confirm cookies are shared with the configured frontend origin and use HTTPS in production. The reminder scanner currently runs in each backend process; the unique notification key prevents duplicate records if multiple instances scan simultaneously.
