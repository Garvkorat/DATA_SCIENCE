# MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform

**Current status: Phase 1 foundation only.** Authentication and the eight business modules are planned for later phases and are not implemented yet.

## Documentation
- [System architecture](./architecture.md)
- [Implementation rules](./implementation.md)

## Stack
React, JavaScript, Vite, React Router, Axios, Node.js, Express, MongoDB, Mongoose. JWT, bcrypt and Socket.IO are project requirements for later implementation stages.

## Prerequisites
Install Node.js LTS, npm, Git, and MongoDB Community Server or create a MongoDB Atlas database.

## Backend setup
```bash
cd backend
npm install
```
Copy `.env.example` to `.env`. Generate a private JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Put the generated value in `JWT_SECRET` in `backend/.env`. Set `MONGODB_URI` to your local or Atlas connection string. Start MongoDB, then run:
```bash
npm run dev
```

## Frontend setup
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Copy `frontend/.env.example` to `frontend/.env` if you need to change the API URL. Open the Vite URL shown in the terminal (normally http://localhost:5173).

## Verify
- Open http://localhost:5000/api/health and check `success: true` and database `connected`.
- Open the frontend and check the API/database connection status.
- Visit http://localhost:5173/about to test React Router.
- Run `npm run build` in `frontend`.

Only public settings belong in `VITE_*` variables. Never put secrets in frontend environment variables. Real `.env` files are ignored by Git.
