# Phase 2 — Authentication and User Management

This document describes the implemented Module 1 behavior. It complements `architecture.md` and `implementation.md`.

## Selected session design

- JWT access token: signed with HS256, issuer `marketpulse-api`, audience `marketpulse-web`, and a short configured expiry (default 15 minutes).
- Browser transport: `mp_access` cookie with HttpOnly, SameSite=Strict, Secure in production, and Path=/.
- Server session: MongoDB `AuthSession` record stores the user, SHA-256 hash of a random session ID, expiry, and revocation time. The JWT contains only `sub` (user ID) and `sid` (random session ID).
- CSRF: `GET /api/auth/csrf` sets a readable `mp_csrf` cookie and returns the token. React sends the same value in `X-CSRF-Token` on unsafe methods. The backend compares them with `timingSafeEqual`.
- CORS: one explicit `CLIENT_ORIGIN`, with credentials enabled. Do not use wildcard origins with credentials.
- Deployment: serve frontend and API on the same site for SameSite=Strict cookie behavior, and use HTTPS. If deployment topology changes, revisit cookie SameSite and CSRF settings together.

The CSRF cookie is intentionally readable by frontend JavaScript; the access-token cookie is not. Do not log either cookie or the CSRF header.

## Architecture

```mermaid
flowchart TD
  Browser[React Browser] -->|Cookie + CSRF header| API[Express API]
  API --> RL[Login/Register Rate Limiter]
  API --> CSRF[CSRF Middleware]
  API --> JWT[JWT Authentication Middleware]
  JWT --> Session[(MongoDB AuthSession)]
  JWT --> User[(MongoDB Users)]
  API --> Role[Role Authorization]
  Role --> Controller[Controller]
  Controller --> Service[Auth Service]
  Service --> User
  Service --> Session
```

## Registration workflow

1. React requests `GET /api/auth/csrf`.
2. React submits name, email, and password to `POST /api/auth/register` with the CSRF header.
3. Rate limiter and CSRF middleware run before the controller.
4. Public registration is disabled unless `PUBLIC_REGISTRATION_ENABLED=true`.
5. If enabled, the controller rejects unexpected fields and always creates the role `Sales Representative`. A client-supplied role is rejected; it cannot create an Admin.
6. The service normalizes email, checks duplicates, hashes the password with bcrypt cost 12, and saves the user.
7. The response contains a safe user object, never a password hash. Registration does not automatically log the user in.

## Login workflow

1. React submits email/password to `POST /api/auth/login`.
2. Rate limiting, CSRF validation, and input validation run.
3. The service looks up the normalized email and compares the password with bcrypt.
4. Invalid email/password and inactive accounts receive the same generic 401 message.
5. The service creates a random session ID and stores only its SHA-256 hash in MongoDB.
6. The backend signs a short-lived JWT and sets it in the HttpOnly cookie. The JSON response contains only the safe user and expiry.

## Logout and session lifecycle

- `POST /api/auth/logout` requires a valid JWT, active session, and CSRF header. It marks the session revoked and clears both cookies.
- Every protected request verifies the JWT signature, algorithm, issuer, audience, and expiration, then checks the corresponding MongoDB session and active user.
- Password change verifies the current password, stores a new bcrypt hash, revokes all sessions for that user, and clears the current cookies.
- Admin role changes and account deactivation revoke the target user's sessions.
- Session expiry is also enforced by JWT expiry and the database expiry field; MongoDB TTL cleanup is asynchronous, so middleware checks the date itself.

## Password and user model

`User` fields: name, normalized unique email, passwordHash (select:false), role, isActive, optional teamId, timestamps. Passwords are hashed with bcrypt cost 12. Passwords are never decrypted. Login uses bcrypt compare. Password input is limited to 72 UTF-8 bytes because bcrypt has a 72-byte input limit.

Roles:
- Admin
- Sales Manager
- Sales Representative
- Marketing Manager

Safe API user shape: id, name, email, role, isActive, teamId. No password hash is selected or returned by normal user queries.

## Routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/auth/csrf` | Public | Issue CSRF token cookie |
| POST | `/api/auth/register` | Public, when enabled | Create Sales Representative |
| POST | `/api/auth/login` | Public | Authenticate and set cookie |
| POST | `/api/auth/logout` | Authenticated + CSRF | Revoke current session |
| GET | `/api/auth/me` | Authenticated | Current safe user |
| PUT | `/api/auth/me` | Authenticated + CSRF | Update own name/email |
| PUT | `/api/auth/me/password` | Authenticated + CSRF | Change own password; revoke sessions |
| GET | `/api/users?page=1&limit=20` | Admin | List users, max 50/page |
| POST | `/api/users` | Admin + CSRF | Create user with selected role |
| PATCH | `/api/users/:userId` | Admin + CSRF | Change role or active status |

## Role and record-level authorization

The backend is authoritative. `authenticate` attaches the database user to `req.user`; `authorize` checks the role against an allowlist. The current Module 1 user API is Admin-only. Self-profile routes always use `req.user._id`; they do not accept a user ID from the browser, preventing one user from editing another user's profile. Admin cannot demote/deactivate their own account, and the last active Admin cannot be demoted/deactivated.

Business-record scopes (Sales Manager team records, Sales Representative assigned leads, Marketing Manager campaigns) belong to their respective future module services because those collections and routes are not part of Module 1 yet. When those modules are added, every read/update/delete-by-ID must include the user's team/assignment scope in the database query. A role check by itself is not a record-level check.

## Bootstrap the first administrator

Public registration cannot create an Admin. Configure these temporary backend environment values:

- `BOOTSTRAP_ADMIN_NAME`
- `BOOTSTRAP_ADMIN_EMAIL`
- `BOOTSTRAP_ADMIN_PASSWORD` (12–72 UTF-8 bytes)

Then run from `backend/`:

```bash
npm run bootstrap:admin
```

The script creates an Admin only if no Admin exists. Remove the bootstrap password from the environment after use. Do not commit it or paste it into a pull request.

## Postman setup and positive/negative cases

1. Set collection variable `baseUrl` to `http://localhost:5000`.
2. Enable cookie handling in Postman (Postman cookie jar).
3. Call `GET {{baseUrl}}/api/auth/csrf`. Copy `data.csrfToken` to collection variable `csrfToken`.
4. For every POST/PUT/PATCH request, add header `X-CSRF-Token: {{csrfToken}}`. Cookies should be sent by the cookie jar.
5. Login using `POST /api/auth/login` JSON `{"email":"admin@example.com","password":"your-local-password"}`. Do not paste real credentials into shared collections.
6. Call `GET /api/auth/me`; verify safe profile fields only.
7. Call `GET /api/users` as Admin; expect 200.
8. Create a Sales Representative with `POST /api/users`; then log in as that user and retry `GET /api/users`; expect 403.
9. Call `POST /api/auth/logout`; retry `GET /api/auth/me`; expect 401.
10. Test invalid credentials, missing CSRF, invalid/malformed/expired JWT, inactive user, duplicate email, invalid role, unknown fields, weak/oversized password, and attempts to demote/deactivate the last Admin.

Example login request:

```http
POST /api/auth/login
Content-Type: application/json
X-CSRF-Token: <csrf-token>
```

```json
{"email":"admin@example.com","password":"your-local-password"}
```

Successful response (cookie is set separately):

```json
{"success":true,"data":{"user":{"id":"...","name":"Admin User","email":"admin@example.com","role":"Admin","isActive":true,"teamId":null},"expiresAt":"..."}}
```

Unauthorized example: a Sales Representative calling `GET /api/users` receives HTTP 403 with `{"success":false,"message":"You do not have permission to perform this action."}`.

## Security decisions and limitations

- Login and registration share a 10-attempt / 15-minute in-memory rate limiter. For multiple backend instances, configure a shared rate-limit store.
- Access JWT is not stored in localStorage or sessionStorage.
- CSRF protection uses a double-submit cookie/header pair, strict SameSite cookie, and explicit CORS origin. Keep frontend/API deployment same-site.
- No refresh token is implemented; the user signs in again after expiry.
- Admin bootstrap is an explicit one-time operational step.
- No business module collection exists yet, so team/assigned lead/campaign data scopes must be enforced when those modules are built.
- Unit tests cover token claims, CSRF token comparison, session-ID hashing, and input validation. Full MongoDB/API integration tests and browser tests still need to be run in a local environment.

## File map

- `backend/src/models/User.js` — user schema, role enum, bcrypt helpers.
- `backend/src/models/AuthSession.js` — revocable server-side session.
- `backend/src/services/authService.js` — registration, login, password change, session revocation, bootstrap.
- `backend/src/controllers/authController.js` — HTTP handlers.
- `backend/src/routes/authRoutes.js`, `userRoutes.js` — API routes and rate limit.
- `backend/src/middleware/authenticate.js` — JWT and session verification.
- `backend/src/middleware/authorize.js` — role allowlist.
- `backend/src/middleware/csrf.js` — CSRF double-submit check.
- `backend/src/utils/auth.js` — JWT, session hash, CSRF and constant-time helpers.
- `backend/src/scripts/bootstrapAdmin.js` — first Admin setup.
- `frontend/src/context/AuthContext.jsx` — shared authentication state.
- `frontend/src/components/ProtectedRoute.jsx`, `RoleGuard.jsx` — client navigation guards only.
- `frontend/src/pages/LoginPage.jsx`, `RegisterPage.jsx`, `ProfilePage.jsx`, `AdminUsersPage.jsx` — authentication UI.
- `backend/tests/auth-utils.test.js` — focused unit tests.
