# Phase 6 — Buying Intent Scoring Engine

## Architecture basis

This implementation follows Module 5 in `architecture.md`: calculate a rules-based company score from Module 4 Activities, use the fixed point map, cap at 100, classify the score, persist an explainable breakdown, and avoid repeating high-intent notifications during recalculation.

This is a deterministic rules engine, not machine learning or a trained prediction.

## Exact server-side point map

| Stored activity event | Points |
|---|---:|
| `homepage_visit` | 5 |
| `product_page_visit` | 10 |
| `pricing_page_visit` | 20 |
| `brochure_download` | 15 |
| `contact_form_submission` | 30 |
| `repeated_visit` | 10 |

The map is shared with Phase 5 in `backend/src/utils/activityRules.js`. The scoring engine recalculates points from each stored `eventType`; it does not accept points or a score from React and does not rely on a possibly stale client value.

## Classification and cap

| Final score | Category |
|---:|---|
| 0–39 | Low Intent |
| 40–69 | Medium Intent |
| 70–100 | High Intent |

The raw total is retained in the breakdown as `uncappedScore`; `intentScore` and `cappedScore` never exceed 100.

## Event lifecycle

```mermaid
sequenceDiagram
 actor Visitor
 participant Demo as Phase 5 Demo Tracker
 participant API as POST /api/activities
 participant AS as Activity Service
 participant DB as MongoDB Activities
 participant IS as Intent Scoring Service
 participant C as MongoDB Companies
 participant N as Notification Service

 Visitor->>Demo: Performs a tracked action
 Demo->>API: Event + idempotencyKey (no points)
 API->>AS: Validate and accept event
 AS->>DB: Insert once using unique idempotencyKey
 AS->>IS: Recalculate associated company
 IS->>DB: Aggregate stored event types and association types
 IS->>IS: Apply fixed points, cap, classify, build breakdown
 IS->>C: Optimistic version-checked score update
 IS->>N: Create notification if verified score crosses 70
 API-->>Demo: Saved activity and recalculated score status
```

## Calculation algorithm

1. Match Activities whose `company` equals the company ObjectId.
2. Group stored records by `eventType` and `associationType`.
3. Multiply each event count by the fixed server point map.
4. Sum all event points to get `uncappedScore`.
5. Calculate `score = min(uncappedScore, 100)`.
6. Classify the capped score using the exact ranges above.
7. Store score, category, per-event counts, per-event points and totals on Company.
8. Use a compare-and-set update on the Company's `__v` version. If another calculation changed the record, retry from fresh data (up to five attempts).

The engine recomputes from persisted Activities. It never performs `company.intentScore += activity.points`. This makes a repeated recalculation idempotent: the same stored Activity documents produce the same score.

## Company fields

- `intentScore`: authoritative capped score, 0–100.
- `intentCategory`: Low Intent, Medium Intent, or High Intent.
- `intentScoreBreakdown.activityCounts`: count per event type.
- `intentScoreBreakdown.activityPoints`: points contributed by each event type.
- `intentScoreBreakdown.totalActivities`: total associated activity documents.
- `intentScoreBreakdown.uncappedScore`: sum before the cap.
- `intentScoreBreakdown.cappedScore`: final 0–100 score.
- `intentScoreBreakdown.verifiedActivityCount` and `verifiedScore`: subset associated through a trusted/verified source.
- `intentScoreBreakdown.simulatedActivityCount`: records linked through the Phase 5 demo's simulated company selector.
- `intentScoreBreakdown.calculatedAt`: latest calculation time.
- `intentHighIntentSince`: beginning of the current verified high-intent episode; cleared when verified score drops below 70.

## API integration

### Automatic recalculation

When `POST /api/activities` accepts an event with a company reference, the Activity Service calls the Intent Scoring Service after persistence. Duplicate requests also cause a recalculation attempt so an earlier transient score-update failure can be repaired without inserting a second activity.

Unassociated activities (no Company ObjectId) are stored in Activities but do not update a company score.

### Manual recalculation

`POST /api/intent/companies/:companyId/recalculate`

Requires authentication, CSRF validation and one of Admin, Sales Manager or Sales Representative. The service checks the same company visibility scope as the Company module. React does not submit a score or breakdown.

The existing `GET /api/companies/:companyId` response includes `intentScore`, `intentCategory` and `intentScoreBreakdown`.

## Duplicate prevention and recalculation

- Phase 5's unique Activity `idempotencyKey` prevents a retried event request with the same key from inserting another Activity document.
- The score is derived from the Activity collection, not incremented. Calling recalculation many times does not add the same document's points repeatedly.
- MongoDB's Activity document is counted once in the aggregation.
- If a client submits the same real-world action with a *different* idempotency key, the backend cannot prove it is the same action from the available demo data; it is treated as a separate event. The tracker must reuse the original key when retrying the same request.
- Company `__v` compare-and-set updates prevent concurrent recalculations from overwriting a newer score snapshot. The service retries up to five times, then returns HTTP 409.

## High-intent notification policy

The Phase 5 public tracker can attach only a `simulated` company association. A browser visitor ID or company ObjectId supplied by a public client does not verify a real buyer or company relationship.

For that reason:
- The displayed company score includes all associated validated activities, including simulated demo activities.
- A sales notification is created only when the **verified activity subset** crosses from below 70 to 70 or above. The same point map and 100-point cap apply to that subset.
- Phase 5 public ingestion never sets `associationType: "verified"`; only a future trusted server-side attribution source may do so.
- The Company stores `intentHighIntentSince` for the current verified high-intent episode. Recalculations while it remains high reuse that timestamp.
- The Notification collection has a unique `dedupeKey` based on company and transition timestamp. Duplicate attempts are ignored by the unique index.
- If verified score falls below 70, the transition marker resets. A later new crossing is a new episode and can create a new notification.

Phase 6 adds durable high-intent notification persistence only. The complete notification history API, unread/read controls, and Socket.IO delivery remain part of the later Notifications module. A stored notification is not proof that a realtime push was delivered.

## Examples

### ABC Jewellery

| Activity | Points |
|---|---:|
| Homepage visit | 5 |
| Product page visit | 10 |
| Pricing page visit | 20 |
| Brochure download | 15 |
| **Total** | **50** |

Final score: **50 — Medium Intent**.

If ABC Jewellery later submits the contact form, add 30 points. New total = 80, so the company becomes **High Intent**.

### Cap

Four contact form submissions produce 120 raw points. The breakdown retains `uncappedScore: 120`, but the final company score is **100 — High Intent**.

### Threshold checks

- 39 → Low Intent
- 40 → Medium Intent
- 69 → Medium Intent
- 70 → High Intent

## Unit tests

Run:

```powershell
cd backend
npm test
```

The focused `backend/tests/intent-scoring.test.js` covers the exact six weights, the ABC example, threshold boundaries, 100-point cap, empty history, deterministic recalculation, simulated-versus-verified breakdown, and notification transition rule.

MongoDB integration, concurrent-write testing, browser build, and Postman checks still need to be run locally.

## Postman verification

1. Create a test company and note its ObjectId.
2. Submit a valid Phase 5 pricing event with that companyId and a fresh idempotencyKey.
3. Fetch `GET /api/companies/:companyId`; expect score 20, Low Intent, and pricing count 1.
4. Submit homepage (+5), product (+10), brochure (+15); expect score 50, Medium Intent.
5. Submit contact form (+30); expect score 80, High Intent.
6. Call manual recalculation repeatedly; the score and counts must remain unchanged.
7. Retry an earlier event using its original idempotencyKey; no extra Activity or points should appear.
8. Create enough distinct activities to exceed 100; expect capped score 100 and uncapped breakdown above 100.
9. Try to submit `intentScore`, `intentCategory`, or `intentScoreBreakdown` through Company create/update; backend validation must reject protected fields.
10. Call manual recalculation as an unauthorized role or against another user's company; expect 403/404 according to record visibility.
11. Verify simulated events do not create a sales notification. A trusted test fixture with verified events crossing 70 should create one Notification; repeat recalculation and verify no duplicate document.
12. Force concurrent recalculation requests and confirm the final stored score matches the complete Activity set.

## Security and scope

- Score, category, and breakdown are backend-owned fields.
- Event points are re-derived from the fixed map; stored client values are never accepted.
- Company visibility is enforced server-side for manual recalculation.
- Public simulated attribution is explicitly not a verified buyer identity.
- Rules-based scoring is not ML and should not be described as predictive model output.
- The score is a prioritization signal, not proof that a company will buy.
