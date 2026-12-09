# Phase 5 — Website Activity and Visitor Tracking

## Goal

The demo ERP website sends a small, allowlisted set of visitor events to MarketPulse. Express validates the event, calculates its points from a server-owned map, prevents duplicate processing, and stores it in MongoDB's `Activities` collection.

This is an educational demonstration. A visitor ID and session ID are random pseudonymous browser identifiers; neither proves a person's identity. A company association submitted by the demo is marked `simulated`.

## Event and point map

| Event type | Required page | Server points |
|---|---|---:|
| `homepage_visit` | `home` | 5 |
| `product_page_visit` | `product` | 10 |
| `pricing_page_visit` | `pricing` | 20 |
| `brochure_download` | `brochure` | 15 |
| `contact_form_submission` | `contact` | 30 |
| `repeated_visit` | Current page | 10 |

The client may submit only the first five event types. The server creates `repeated_visit` after it detects that the same pseudonymous visitor ID has activity in an earlier, different session. Points are never accepted from the request body.

## Lifecycle

```mermaid
sequenceDiagram
 actor V as Visitor
 participant W as Demo Website
 participant API as POST /api/activities
 participant L as Rate Limiter + Validator
 participant S as Activity Service
 participant DB as MongoDB Activities
 V->>W: Opens Pricing page
 W->>W: Reuse visitorId; create sessionId and idempotencyKey
 W->>API: Event JSON (no points)
 API->>L: Rate limit and validate IDs, event, page, timestamp
 L->>S: Validated event
 S->>S: Check idempotencyKey
 S->>S: Map pricing_page_visit to 20 points
 S->>DB: Insert Activity
 DB-->>S: Saved activity
 S-->>API: Accepted / duplicate ignored
 API-->>W: Safe result
```

If the same visitor ID returns with a different session ID, the service adds one server-generated `repeated_visit` activity for that session. A deterministic SHA-256 key makes that derived event idempotent too.

## Activity document

Important fields:

- `company`: optional Company ObjectId; only a demo association, not verified identity.
- `visitorId`: random pseudonymous browser identifier.
- `sessionId`: random session identifier.
- `eventType`: allowlisted event name.
- `page`: allowlisted page matching the event.
- `points`: server-calculated point snapshot.
- `idempotencyKey`: unique key preventing duplicate inserts.
- `associationType`: `none` or `simulated`.
- `eventAt`: validated event timestamp.
- `createdAt` / `updatedAt`: Mongoose timestamps.

Indexes support unique idempotency keys, company timelines, and visitor/session lookup.

## API

### Public event ingestion

`POST /api/activities`

No login is required because the demo website is public. The endpoint has an IP-based rate limit of 60 requests per 15 minutes and strict body validation. It returns no company profile or private company fields.

Example request:

```json
{
  "visitorId": "visitor_demo_123456789",
  "sessionId": "session_demo_123456789",
  "eventType": "pricing_page_visit",
  "page": "pricing",
  "idempotencyKey": "a9f2d72c-7f38-4c2d-9b2e-5c91e6f71f31",
  "occurredAt": "2026-12-09T08:30:00.000Z"
}
```

Do not send `points`, `intentScore`, arbitrary metadata, company names, emails, or IP addresses. An optional `companyId` may be sent for the demo; the backend checks that it references an active Company and labels the link simulated. This is not a secure real-world identity match.

Successful response is HTTP 201 for a new event, or HTTP 200 when the idempotency key was already processed. The response includes `duplicate` and `repeatedVisitRecorded`.

### Private activity history

`GET /api/activities?page=1&limit=20&companyId=<ObjectId>`

Requires authentication and one of Admin, Sales Manager, or Sales Representative:
- Admin: all activity records.
- Sales Manager: activities associated with active companies in their team.
- Sales Representative: activities associated with active companies they own.
- Marketing Manager: denied; this module does not expose private activity history to that role.

Pagination is bounded to 100 records per page.

## Demo website

Open `/demo`:
- Home, Product, and Pricing navigation create page-visit events.
- Download brochure creates `brochure_download`.
- Submit demo enquiry creates `contact_form_submission`; no personal data is collected.
- Browser localStorage holds the pseudonymous visitor ID; sessionStorage holds the session ID.
- Each action gets a fresh UUID idempotency key.
- The optional Company ObjectId field is explicitly labelled as simulated.

## Postman test plan

1. Submit a valid homepage visit; expect 201 and `points: 5`.
2. Submit Product, Pricing, Brochure, and Contact events; verify server point values 10, 20, 15, and 30.
3. Add `points: 999`; expect 400 because the field is protected.
4. Send an unknown event or mismatched page; expect 400.
5. Send `eventType: repeated_visit`; expect 400 because only the server creates it.
6. Re-send the exact same idempotency key; expect 200 with `duplicate: true` and no second Activity.
7. Reuse a visitorId with a new sessionId; expect the first accepted event plus one server-generated `repeated_visit` record.
8. Re-send events in that same session; expect no second repeated-visit signal for that session.
9. Send malformed visitor/session IDs, invalid companyId, or an out-of-window timestamp; expect 400.
10. Exceed the public rate limit; expect 429.
11. Call GET history without a session; expect 401.
12. Verify Admin, Sales Manager and Sales Representative see only their permitted history; Marketing Manager receives 403.

## Security and limitations

- The server owns the point map; client points and intent scores are rejected.
- Unique idempotency index is the final protection against concurrent duplicate inserts.
- Rate limiting is an abuse barrier, not proof of a human visitor. In multi-instance deployment, use a shared rate-limit store and configure Express proxy trust only for known trusted proxies.
- IP addresses are not persisted by this feature and are not treated as company identity.
- Visitor/session IDs are pseudonymous and can be cleared or forged by a browser user.
- A supplied company ObjectId is an explicitly simulated association. It must not be represented as verified buyer/company identity.
- The Activity collection stores point snapshots for the future Buying Intent Scoring module. Phase 5 does not update `Company.intentScore`; that belongs to the next module.
- The repeated-visit rule is a demonstration heuristic: same visitorId observed in a different session. It is not cross-device identity.

## Verification status

Unit tests cover the server event map and request validation. Run `cd backend && npm test`, `cd frontend && npm install && npm run build`, MongoDB integration checks, browser checks and the Postman cases above before calling the phase release-ready.
