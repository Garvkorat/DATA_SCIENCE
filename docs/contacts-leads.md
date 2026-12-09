# MarketPulse — Contact & Lead Management (Phase 4)

## 1. Scope and architecture basis

This phase implements Module 3 from `architecture.md`: company contacts, sales leads, representative assignment, the required lead funnel, and interaction history.

The architecture describes:
- A Company has many Contacts and many Leads.
- A Contact may be referenced by one or more Leads.
- A Sales Representative may own many Leads.
- Required stages are New → Contacted → Qualified → Proposal → Negotiation → Converted or Lost.
- Contacts and leads are protected by authenticated role/team/record scope.

This implementation deliberately does not create notifications. The architecture places notification delivery in the Tasks and Notifications module; the lead assignment API returns the updated assignment now, and durable notification delivery can be connected in that later phase. No notification is claimed to have been sent.

## 2. Database relationships

```text
Company
  _id
   | 1
   |---------------------*
   |                     |
 Contact               Lead
   _id                   _id
   | 1                   | *
   |                     |---- company -> Company._id
   |                     |---- contact -> Contact._id
   |                     |---- assignedTo -> User._id
   |                     |---- teamId -> team scope copied from assignee
   |
   * Lead.contact -> Contact._id

User (Sales Representative)
   _id
    |
    * Lead.assignedTo
```

- `Contact.company` is a required ObjectId reference to Company.
- `Lead.company` and `Lead.contact` are required ObjectId references.
- `Lead.assignedTo` is a required ObjectId reference to User.
- `LeadInteraction.lead` references Lead; it stores interaction events separately.
- Lead stage history is embedded in Lead because it is a short, bounded sequence of funnel transitions and should be saved atomically with the current stage.
- Company/contact names, phone numbers and other complete profile data are not copied into Lead. API responses populate only display fields.

## 3. Data models

### Contact

| Field | Type | Rule |
|---|---|---|
| firstName | String | Required, 1–80 |
| lastName | String | Optional, max 80 |
| email | String | Optional, lowercase, validated format |
| phone | String | Optional, max 30 |
| jobTitle | String | Optional, max 100 |
| department | String | Optional, max 80 |
| company | ObjectId → Company | Required |
| ownerUser | ObjectId → User | Derived from company |
| teamId | ObjectId → Team | Derived from company; team scope identifier |
| notes | String | Optional, max 2,000 |
| isArchived | Boolean | Soft archive |
| createdBy / updatedBy | ObjectId → User | Audit references |
| timestamps | Date | Mongoose createdAt/updatedAt |

### Lead

| Field | Type | Rule |
|---|---|---|
| title | String | Required, 3–160 |
| description | String | Optional, max 4,000 |
| company | ObjectId → Company | Required |
| contact | ObjectId → Contact | Required; must belong to company |
| assignedTo | ObjectId → User | Required active Sales Representative |
| teamId | ObjectId → Team | Derived from assignee/company |
| status | Enum | Required stage, default New |
| priority | Enum | Low, Medium, High |
| estimatedValue | Number | Optional, non-negative |
| expectedCloseDate | Date | Optional |
| source | String | Optional, max 80 |
| stageHistory | Embedded subdocuments | Stage, changedAt, changedBy, note |
| isArchived | Boolean | Soft archive |
| createdBy / updatedBy | ObjectId → User | Audit references |
| timestamps | Date | Mongoose timestamps |

### LeadInteraction

| Field | Type | Rule |
|---|---|---|
| lead | ObjectId → Lead | Required |
| type | Enum | Call, Email, Meeting, Note, Demo, Other |
| summary | String | Required, 2–160 |
| details | String | Optional, max 3,000 |
| occurredAt | Date | Defaults to current time |
| createdBy | ObjectId → User | Authenticated user |
| timestamps | Date | Mongoose timestamps |

## 4. Role and record access

| Role | Contacts | Leads | Assign / reassign |
|---|---|---|---|
| Admin | All contacts | All leads | Any active Sales Representative |
| Sales Manager | Contacts in own team | Leads in own team | Active Sales Representative in own team |
| Sales Representative | Contacts attached to companies they own | Leads assigned to self | Create for self only; cannot reassign |
| Marketing Manager | No access in this sales module | No access in this sales module | Not permitted |

The architecture does not specify separate CRM permissions for Marketing Manager. This phase limits the module to the sales roles rather than silently granting access to private contact and lead information.

A Sales Representative cannot read another representative's lead by guessing its ObjectId. Sales Manager access is based on the lead's server-stored teamId. Company and contact references are validated against the caller's accessible company scope.

## 5. Contact API

All routes require the Phase 2 session cookie. POST, PUT and DELETE require the CSRF header.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/contacts` | Search and list permitted contacts |
| POST | `/api/contacts` | Create contact |
| GET | `/api/contacts/:contactId` | Read contact |
| PUT | `/api/contacts/:contactId` | Update contact |
| DELETE | `/api/contacts/:contactId` | Soft archive contact |

List query parameters: `search`, `companyId`, `page`, `limit`, `sortBy`, `sortOrder`. Page is bounded to 1–10,000; limit is 1–100 (default 20). Search is escaped literal text, not a client-provided regex.

### Contact create request

```http
POST /api/contacts
Content-Type: application/json
X-CSRF-Token: <csrf-cookie-value>
```

```json
{
  "firstName": "Rahul",
  "lastName": "Sharma",
  "email": "rahul@example.com",
  "phone": "+91 98765 43210",
  "jobTitle": "Purchase Manager",
  "department": "Procurement",
  "companyId": "<company-object-id>",
  "notes": "Interested in a product demonstration."
}
```

The server validates that the company exists, is active, and is visible to the caller. Owner and team values are copied from that Company record. Client-supplied owner/team/audit fields are rejected.

## 6. Lead API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/leads` | Search/filter/paginate permitted leads |
| POST | `/api/leads` | Create lead in New stage |
| GET | `/api/leads/:leadId` | Read lead details and stage history |
| PUT | `/api/leads/:leadId` | Update editable business fields |
| DELETE | `/api/leads/:leadId` | Soft archive lead |
| PATCH | `/api/leads/:leadId/assignment` | Reassign lead (Admin/Sales Manager) |
| PATCH | `/api/leads/:leadId/status` | Validated stage transition |
| GET | `/api/leads/:leadId/interactions` | Read interaction history |
| POST | `/api/leads/:leadId/interactions` | Record an interaction |

List filters: `search`, `status`, `companyId`, `assignedToId`, `priority`, `page`, `limit`, `sortBy`, `sortOrder`. Pagination is backend-side with default 20 and maximum 100. Sorting is allowlisted.

### Lead create request

```json
{
  "title": "Jewellery Software Requirement",
  "description": "ABC Jewellery is evaluating inventory and sales software.",
  "companyId": "<company-object-id>",
  "contactId": "<contact-object-id>",
  "assignedToId": "<active-sales-representative-object-id>",
  "priority": "High",
  "estimatedValue": 250000,
  "expectedCloseDate": "2027-02-28",
  "source": "Referral"
}
```

The backend checks:
1. The company exists, is not archived, and is visible to the caller.
2. The contact exists, is not archived, and belongs to exactly that company.
3. The assignee exists, is active, and has the Sales Representative role.
4. A Sales Manager can assign only to an active representative in the same team.
5. A Sales Representative can create only for a company they own and is assigned to self.
6. Admin can assign to any active Sales Representative.
7. Initial status and initial stage-history entry are created by the server; the client cannot set status, teamId, owner, stage history or audit fields.

Admin and Sales Manager must explicitly choose an active Sales Representative. A Sales Representative is automatically assigned to their own lead. This avoids accidentally assigning a lead to an Admin or Manager who owns a company record.

## 7. Lead lifecycle and timestamps

The implementation follows the exact sequential funnel in the architecture:

| Current stage | Allowed next stage |
|---|---|
| New | Contacted |
| Contacted | Qualified |
| Qualified | Proposal |
| Proposal | Negotiation |
| Negotiation | Converted or Lost |
| Converted | None (terminal) |
| Lost | None (terminal) |

A transition that skips a stage, moves backward, or reopens a terminal lead returns HTTP 409. The implementation does not silently permit early Lost transitions because the supplied architecture diagram places Lost after Negotiation.

When a stage changes:
1. React sends PATCH with the requested next stage and optional note.
2. Express authenticates the session, checks role, validates body and CSRF.
3. Lead Service loads the lead inside the caller's record scope.
4. Service checks the transition against the current persisted stage.
5. Mongoose updates `status`, appends `{ stage, changedAt, changedBy, note }` to `stageHistory`, and updates `updatedBy`.
6. MongoDB persists current stage and history together in the same Lead document.
7. API returns the updated lead.
8. React updates its local lead state and redraws the stage/history.

The Lead schema enables Mongoose optimistic concurrency to reduce lost updates when two users try to change the same lead concurrently. A conflict should be refreshed and retried only after the user sees the latest stage.

## 8. Interaction history

Interactions are stored in a separate LeadInteraction collection, not appended as an unbounded array. Each record identifies its lead, interaction type, summary, details, occurrence date and creator.

Interactions are paginated (default 20, maximum 100). Users can record calls, emails, meetings, notes and demos. Closed leads (Converted/Lost) are read-only for new interaction entries in this phase.

Stage-change notes are stored in the embedded stageHistory entry. General sales follow-ups are stored as LeadInteraction documents.

## 9. React implementation

- `ContactsPage`: searchable contact table, loading/empty/error/success feedback, archive action.
- `ContactForm`: create/edit contact and choose an accessible company.
- `ContactDetailsPage`: contact and company profile.
- `LeadsPage`: search/filter lead table and pagination.
- `LeadForm`: select company, then only contacts for that company; choose an assignee where permitted.
- `LeadDetailsPage`: company/contact summary, stage history, status control, assignment control and interactions.
- `LeadStatusControl`: only offers next valid stage choices.
- `LeadAssignmentDialog`: uses the bounded Phase 3 assignable-owner endpoint.
- `LeadInteractions`: paginated history and add-interaction form.

React route guards hide the sales CRM pages from Marketing Manager, but backend service scope and role checks remain authoritative.

## 10. Postman test plan

Authenticate using the Phase 2 login flow and preserve cookies. Obtain the CSRF cookie and send its value in `X-CSRF-Token` for writes.

### Contacts
1. Create Rahul Sharma for an accessible company → 201.
2. Create contact with missing companyId → 400.
3. Create contact for unknown/archived/out-of-scope company → 404.
4. Submit ownerUser/teamId/createdBy → 400.
5. Search contacts with literal characters such as `.*` → literal match only.
6. Request limit 101 or page 0 → 400.
7. Sales Representative reads another company's contact → 404.
8. Move a contact already referenced by a lead to a different company → 409.
9. Archive a contact → 200; record remains in MongoDB.

### Leads
1. Create lead with company and contact from same accessible company → 201, status New.
2. Use a contact from another company → 400.
3. Use an archived contact/company → 400/404.
4. Assign inactive/non-representative user → 400.
5. Sales Manager assigns to another team → 403.
6. Sales Representative tries to assign another user → 403.
7. Sales Representative reads another rep's lead → 404.
8. Send status/teamId/assignedTo/createdBy/stageHistory in ordinary create/update → 400.
9. New → Contacted → Qualified → Proposal → Negotiation → Converted → accepted.
10. New → Proposal, backward transition, or Converted → New → 409.
11. Negotiation → Lost → accepted.
12. Record Call/Email/Meeting interaction → 201; invalid type → 400.
13. List leads with limit 101 or unknown sort field → 400.
14. Archive lead → 200; no hard deletion.

## 11. Frontend verification checklist

Run these manual checks in a browser after the backend and MongoDB are running:

- [ ] Admin can list contacts/leads, create records, select an assignee and reassign an open lead.
- [ ] Sales Manager sees only team-scoped contacts/leads and only their team's active representatives in assignment selectors.
- [ ] Sales Representative sees only contacts for owned companies and leads assigned to self; the assignment control is not shown.
- [ ] Marketing Manager is redirected away from the private Contacts and Leads routes.
- [ ] Create a contact from a company, open its details, edit it, and archive it.
- [ ] Create a lead by selecting a company and then a contact from that same company.
- [ ] Confirm the form requires an assignee for Admin and Sales Manager, while a Sales Representative is self-assigned.
- [ ] Move a lead through every valid stage and confirm the history refreshes with actor and timestamp.
- [ ] Attempt an invalid stage jump and confirm the UI displays the server error without changing the stage.
- [ ] Reassign an open lead and confirm the assigned representative updates after refresh.
- [ ] Add Call, Email, Meeting, Note and Demo interactions; confirm history appears newest first.
- [ ] Check loading, empty, success and error states, keyboard focus, and mobile horizontal table scrolling.

## 12. Edge cases and safe errors

| Case | Result |
|---|---|
| Invalid ObjectId | 400 |
| Missing or invalid session | 401 |
| Role/team/record scope violation | 403 or scoped 404 |
| Company not visible/active | 404 |
| Contact doesn't belong to selected company | 400 |
| Invalid lead transition | 409 |
| Closed lead edit/reassignment | 409 |
| Contact company change after lead reference exists | 409 |
| Invalid enum/date/number | 400 |
| Duplicate or stale concurrent update | Safe conflict response |
| Unexpected database failure | Generic 500; no raw MongoDB error exposed |

The centralized Phase 2 error handler hides database details. All list endpoints use server-side pagination and allowlisted sort keys.

## 12. Scope boundary

- No notification is emitted on lead assignment yet. The architecture describes a Notification Service, but the persistent notification feature belongs to the later Tasks and Notifications module. This phase leaves a clear integration point without claiming delivery.
- No permanent delete is performed; contacts and leads are soft archived to preserve references and history.
- No email/call provider integration is included. Interaction history is manually recorded.
- The teamId is a scope identifier read from the authenticated User and Company documents. This repository does not yet include a Team CRUD/model module.
