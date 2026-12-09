# MarketPulse — Company & Account Management (Phase 3)

## 1. Scope

This document describes the Phase 3 implementation of Module 2 from `architecture.md`.

A company is a B2B business account. It stores business profile information and is referenced by later Contacts, Leads, Activities, and Campaigns modules. This phase implements company CRUD, search, filters, sorting, backend pagination, record ownership/team scope, and archive/restore behavior.

The Activity Timeline component is intentionally an empty integration point. The Activities collection and activity API belong to a later module; this phase does not fabricate timeline events.

## 2. Request architecture

```text
React CompaniesPage / CompanyForm / CompanyDetailsPage
        |
        | Axios + HttpOnly session cookie + CSRF header
        v
Express /api/companies
        |
        v
authenticate -> authorize -> request validation
        |
        v
Company Controller -> Company Service -> Mongoose Company Model
        |
        v
MongoDB Companies collection
```

- **Routes:** endpoint definitions and middleware order.
- **Middleware:** verifies the Phase 2 session, role and request shape.
- **Controller:** maps service results to JSON and HTTP status codes.
- **Service:** enforces ownership, team scope, validation and archive rules.
- **Model:** defines fields, references, timestamps, validation and indexes.
- **React:** renders list, filters, form, details, loading, empty, success and error states.

## 3. Company data model

| Field | Type | Rule |
|---|---|---|
| name | String | Required, 2–160 characters |
| website | String | Optional; normalized host/path, HTTP(S) URL validation |
| industry | String | Optional, max 80 characters |
| location | String | Optional, max 120 characters |
| employeeCount | Number | Optional non-negative integer |
| annualRevenue | Number | Optional non-negative numeric estimate |
| companySize | Enum | Startup, Small, Medium, Large, Enterprise |
| accountStatus | Enum | Prospect, Active, Customer, Inactive, Churned |
| intentScore | Number | 0–100; defaults to 0; excluded from client writes |
| ownerUser | ObjectId → User | Server-controlled record owner |
| teamId | ObjectId → Team | Server-controlled team scope |
| createdBy / updatedBy | ObjectId → User | Audit references |
| isArchived | Boolean | Defaults false |
| archivedAt / archivedBy | Date / ObjectId | Archive audit fields |
| createdAt / updatedAt | Date | Mongoose timestamps |

**Project decisions where the architecture did not define exact values:** company-size and account-status enum choices are listed above. Annual revenue is stored as a numeric estimate; no currency conversion or currency field is implied. Website is normalized to a host/path string.

## 4. Record visibility and permissions

The backend derives scope from `req.user`, which is populated by Phase 2 authentication. The client cannot supply `ownerUser`, `teamId`, `createdBy`, `archivedBy`, or `intentScore`.

| Role | List / read | Create | Update | Archive | Restore |
|---|---|---|---|---|---|
| Admin | All companies | Yes | All | All | All |
| Sales Manager | Companies in own `teamId` | Yes | Own team | Own team | Own team |
| Sales Representative | Companies where `ownerUser` is self | Yes; owned by self | Own records | Own records | No |
| Marketing Manager | Active companies for audience selection | No | No | No | No |

Owner assignment:
- Sales Representatives cannot assign records to another user.
- Sales Managers may assign a company only to an active Sales Representative whose `teamId` matches the manager's team.
- Admin may assign a company to an active Sales Representative.
- Without an explicit owner assignment, the creating user becomes the owner.
- A Sales Manager with no team sees no company records.

The `teamId` comes from the selected owner or authenticated creator. It is never accepted from the browser.

## 5. API endpoints

All routes require a valid Phase 2 session cookie. State-changing routes also require the Phase 2 CSRF header.

| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| GET | `/api/companies` | Search/list/filter/sort/page | Authenticated; scoped by role |
| GET | `/api/companies/owners` | List assignable Sales Representatives | Admin, Sales Manager (team-scoped) |
| POST | `/api/companies` | Create | Admin, Sales Manager, Sales Representative |
| GET | `/api/companies/:companyId` | Read details | Authenticated; scoped by role |
| PUT | `/api/companies/:companyId` | Update | Admin, Sales Manager, owning Sales Representative |
| DELETE | `/api/companies/:companyId` | Archive | Admin, Sales Manager, owning Sales Representative |
| POST | `/api/companies/:companyId/restore` | Restore archived record | Admin, Sales Manager |

DELETE is a soft archive, not a permanent database deletion. Archived records remain available for future historical relationships and reporting. Active list queries exclude archived records by default. Admin and Sales Manager can request archived-only or all records with `includeArchived=true` or `includeArchived=all`.

## 6. List query parameters

| Parameter | Example | Validation |
|---|---|---|
| search | `search=ABC` | Literal substring search in name/website; max 100 chars |
| industry | `industry=Jewellery` | Exact case-insensitive match; max 120 chars |
| location | `location=Ahmedabad` | Case-insensitive substring; max 120 chars |
| companySize | `companySize=Medium` | Enum |
| accountStatus | `accountStatus=Prospect` | Enum |
| intentMin / intentMax | `intentMin=40&intentMax=70` | 0–100; min cannot exceed max |
| page | `page=1` | Integer 1–10000; default 1 |
| limit | `limit=20` | Integer 1–100; default 20 |
| sortBy | `sortBy=intentScore` | Allowlisted field only |
| sortOrder | `sortOrder=desc` | asc or desc |
| includeArchived | `includeArchived=false` | false, true, or all; elevated roles only for true/all |

No client-supplied MongoDB filter, projection, regular expression, sort object, or aggregation is accepted. Search strings are escaped before being used in a regular expression. The backend applies a maximum page size and bounded page number.

Example:

```http
GET /api/companies?search=ABC&industry=Jewellery&companySize=Medium&intentMin=40&intentMax=80&page=1&limit=20&sortBy=intentScore&sortOrder=desc
```

## 7. Example create request and response

The browser first obtains/retains the CSRF cookie using the Phase 2 flow. Axios sends the session cookie and CSRF header.

```http
POST /api/companies
Content-Type: application/json
X-CSRF-Token: <csrf-cookie-value>
```

```json
{
  "name": "ABC Jewellery Ltd.",
  "website": "https://abc.example",
  "industry": "Jewellery",
  "location": "Ahmedabad, India",
  "employeeCount": 120,
  "annualRevenue": 25000000,
  "companySize": "Medium",
  "accountStatus": "Prospect"
}
```

The response uses the standard API envelope and returns HTTP 201. The score is generated by the server, initially 0. Owner/team/audit values are derived from the authenticated user and are not supplied in the request.

```json
{
  "success": true,
  "data": {
    "company": {
      "_id": "<generated-company-id>",
      "name": "ABC Jewellery Ltd.",
      "website": "abc.example",
      "industry": "Jewellery",
      "location": "Ahmedabad, India",
      "employeeCount": 120,
      "annualRevenue": 25000000,
      "companySize": "Medium",
      "accountStatus": "Prospect",
      "intentScore": 0,
      "isArchived": false
    }
  },
  "message": "Company created successfully."
}
```

The response above is illustrative; MongoDB-generated IDs and timestamps are runtime values.

## 8. List response

```json
{
  "success": true,
  "data": {
    "companies": [],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 0,
      "totalPages": 0,
      "hasNextPage": false,
      "hasPreviousPage": false
    }
  }
}
```

## 9. Intent score protection

- Create requests cannot send `intentScore`.
- Update requests cannot send `intentScore`.
- Unknown/protected body fields are rejected with HTTP 400.
- The company CRUD service initializes the score to 0.
- The future Intent Scoring module must update the score through trusted backend logic after validating activities and applying the documented scoring rules.
- Filtering and sorting by score are read-only operations.

## 10. Error handling

| Status | Meaning |
|---|---|
| 400 | Invalid body, query, ID, enum, number, or URL |
| 401 | Missing/invalid/expired session |
| 403 | Role or ownership restriction |
| 404 | Company not found within caller's permitted scope |
| 409 | Duplicate key conflict if a future unique constraint is added |
| 500 | Generic internal server error; database details are not returned |

The existing centralized Express error handler maps Mongoose validation/cast errors to safe 400 responses and hides unexpected server errors.

## 11. Postman test plan

Set a Postman environment with `baseUrl`, authenticated cookies, and a CSRF header value obtained from `GET /api/auth/csrf`. Log in as each role to establish that role's session cookie.

1. **Create:** Admin creates ABC Jewellery Ltd.; expect 201 and `intentScore: 0`.
2. **Reject client score:** POST with `intentScore: 95`; expect 400.
3. **Reject forged ownership:** POST with `teamId` or `ownerUser`; expect 400.
4. **List:** GET `/api/companies?page=1&limit=20`; expect paginated response.
5. **Search:** GET with `search=ABC`; expect only matching permitted companies.
6. **Filter:** use industry, location, size, account status, and intent range.
7. **Sort:** sort by `intentScore` ascending and descending.
8. **Pagination:** create enough records; verify page boundaries and no duplicate rows between pages.
9. **Invalid query:** use `limit=10000`, unsupported `sortBy`, malformed range; expect 400.
10. **Read:** GET the created company ID; expect 200 for an authorized role.
11. **Update:** change industry/location; expect 200 and updated data.
12. **Archive:** DELETE the company; expect 200 and `isArchived: true`.
13. **Default list:** verify archived record no longer appears.
14. **Restore:** Admin/Sales Manager POST restore endpoint; verify record returns to active list.
15. **Sales Representative isolation:** rep A cannot read, update, or archive rep B's company ID; expect 404.
16. **Sales Manager isolation:** manager A cannot access manager B's team records; expect 404.
17. **Marketing role:** can list/read active accounts but create/update/archive returns 403.
18. **Unauthenticated:** clear cookies and call list endpoint; expect 401.
19. **CSRF:** call POST/PUT/DELETE without valid CSRF header; expect 403.
20. **Validation:** invalid website, negative revenue, fractional employee count, oversized strings and invalid enum; expect 400.

Use separate test users with known `teamId` values. Do not test team isolation with users whose team assignments are unknown.

## 12. Frontend verification

- Sign in as each role and open `/companies`.
- Verify loading state while the API request is pending.
- Verify empty state for an account with no visible companies.
- Search by company name and website; change industry, location, size, status and intent range.
- Change sorting and page forward/back.
- Create a company and confirm the details page displays server-returned data.
- Attempt invalid form input; verify browser and backend validation messages.
- Edit a company and verify the updated values persist after refresh.
- Archive a company and confirm it disappears from the active list.
- Confirm Marketing Manager sees no create/edit/archive controls.
- Test mobile widths, keyboard navigation, visible focus, table horizontal scrolling, and confirmation before archive.

## 13. Files added or updated

Backend:
- `src/models/Company.js`
- `src/routes/companyRoutes.js`
- `src/controllers/companyController.js`
- `src/services/companyService.js`
- `src/middleware/validateCompany.js`
- `src/app.js` (mounts `/api/companies`)
- `tests/company-validation.test.js`
- `tests/company-scope.test.js`

Frontend:
- `src/services/companyService.js`
- `src/constants/companyOptions.js`
- `src/components/companies/CompanyFilters.jsx`
- `src/components/companies/CompanyTable.jsx`
- `src/components/companies/CompanyForm.jsx`
- `src/components/companies/ActivityTimeline.jsx`
- `src/pages/CompaniesPage.jsx`
- `src/pages/CompanyDetailsPage.jsx`
- `src/App.jsx`, `src/pages/DashboardPage.jsx`, `src/styles.css`

## 14. Current verification status

Source files and focused Node test cases have been added to the Phase 3 feature branch. The GitHub connector edits files directly; it does not run npm, connect to MongoDB, launch a browser, or execute Postman. Therefore backend tests, frontend build, database integration, and manual role-isolation checks must still be run locally before merge.
