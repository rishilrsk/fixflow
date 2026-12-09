# FixFlow 🔧

[![Tests](https://github.com/rishilrsk/fixflow/actions/workflows/test.yml/badge.svg)](https://github.com/rishilrsk/fixflow/actions/workflows/test.yml)

A job tracker for small phone and laptop repair shops. Shops log every repair, move it through a
clear workflow, and customers follow the status through a private link: no app, no account,
no phone calls asking "is it ready?".

**Live demo:** https://fixflow-two-lilac.vercel.app
(the free API server sleeps when idle, so the first request can take up to a minute)

**Stack:** MongoDB · Express 5 · React 19 · Node.js · Socket.io · Tailwind CSS ·
deployed on Vercel, Render and MongoDB Atlas

## Features

**For the shop**
- **Job intake** with customer lookup by phone, a job number per shop (FF-1001, FF-1002…) and a
  **printable job slip** with a QR code to the customer's tracking page.
- **Repair workflow** as a state machine (received → checking → waiting for approval → repairing →
  ready → collected), with a timeline of who did what and when.
- **Staff and roles:** the owner adds technicians; technicians only move jobs assigned to them and
  have a **"Mine"** tab.
- **Money:** quotes the customer approves online, a **parts inventory** with race-safe stock, and
  payments (cash, UPI, card) with a running balance. Deleted payments stay on record, crossed out,
  with who deleted them and when.
- **Search** by job number, customer name or phone, or device.
- **Live updates:** when anyone in the shop changes a job, every open screen updates by itself.

**For the customer**
- A private **tracking link** (by WhatsApp or the QR on their slip) that shows progress in plain
  words, **updates live**, and lets them approve or decline the price. It never shows their phone
  number or the shop's notes.

## Security

- httpOnly, SameSite login cookie (JWT), bcrypt passwords, and fresh user checks on every request
  (deactivated staff are locked out at once).
- **Multi-tenancy:** every query is scoped by the shop from the verified login, never from the request.
- **"Log out of all devices"**, and a password change or reset ends other sessions; live connections
  are cut off at the same moment.
- **Rate limits** on every API route, with stricter ones on login, sign-up, password changes and
  tracking links.
- Input validation (Zod), Helmet headers, a strict Content Security Policy, and an origin guard so
  the API only answers requests that came through the website.
- Live connections need a 60-second **ticket** signed with a separate key, and the messages carry no
  data: screens reload through the normal, permission-checked API.

## Run locally

Requirements: Node.js 22.22+, MongoDB running locally (or a MongoDB Atlas URI).

**API** (terminal 1):
```bash
cd server
cp .env.example .env     # then set JWT_SECRET (see the comment in the file)
npm install
npm run dev              # http://localhost:5000/api/health
```

**Web app** (terminal 2):
```bash
cd client
npm install
npm run dev              # http://localhost:5173
```

The web app forwards `/api` requests (and live connections on `/socket.io`) to the API, so both
run as one site in development.

## Tests

36 automated tests: unit tests for the workflow rules, and integration tests that drive the real API
over HTTP and real live connections (sign-up and sessions, shops never seeing each other's data,
roles, payments and the audit trail, stock, the tracking link, live updates).

```bash
cd server
npm test                 # needs MongoDB on 127.0.0.1:27017
```

The tests use their own database (`fixflow_test`, emptied before each file) and refuse to run
against any database whose name doesn't contain "test". Set `TEST_MONGO_URI` to use another server.
GitHub Actions runs them, plus a production build of the web app, on every push.

## Deployment

| Part | Where | Notes |
|---|---|---|
| Web app | Vercel (`client/`) | `vercel.json` forwards `/api` to Render and sets the security headers. `client/.env.production` holds the public API address for live updates. |
| API | Render (`server/`) | Environment variables: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `ORIGIN_SECRET` (same value as in Vercel) and `CLIENT_ORIGIN` (the web app's address). See `server/.env.example`. |
| Database | MongoDB Atlas | |

Live updates connect from the browser straight to Render, because Vercel's forwarding doesn't
carry WebSocket connections.

## API

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | API and database status |
| POST | `/api/auth/register` | Public | Create a shop and its owner account |
| POST | `/api/auth/login` | Public | Log in (sets an httpOnly session cookie) |
| POST | `/api/auth/logout` | Anyone | Log out |
| POST | `/api/auth/logout-all` | Logged in | Log out of all devices (every session of this user ends) |
| GET | `/api/auth/me` | Logged in | Current user and shop |
| POST | `/api/auth/password` | Logged in | Change your password (other sessions are logged out) |
| GET | `/api/staff` | Owner | The shop's staff |
| POST | `/api/staff` | Owner | Add a technician with a temporary password |
| PATCH | `/api/staff/:id` | Owner | Deactivate or reactivate a technician |
| POST | `/api/staff/:id/reset-password` | Owner | Set a new temporary password |
| POST | `/api/jobs` | Logged in | Log a job (finds or creates the customer by phone) |
| GET | `/api/jobs?view=active&page=N` | Logged in | The shop's jobs, newest first, 20 per page (`view`: `active`, `ready`, `closed` or `mine`; omit for all; `q=` searches all jobs by number, customer name or phone, or device) |
| GET | `/api/jobs/:id` | Logged in | One job with its customer, timeline and allowed next steps |
| PATCH | `/api/jobs/:id/status` | Owner or assigned technician | Move a job to its next status (with an optional note; a price when asking the customer) |
| PATCH | `/api/jobs/:id/assignee` | Owner, or technician claiming an unassigned job | Assign or unassign a job |
| POST | `/api/jobs/:id/parts` | Owner or assigned technician | Use a part on a job (takes it from stock) |
| DELETE | `/api/jobs/:id/parts/:entryId` | Owner or assigned technician | Remove a part (back into stock) |
| POST | `/api/jobs/:id/payments` | Owner or assigned technician | Record a payment (cash, UPI, card) |
| DELETE | `/api/jobs/:id/payments/:paymentId` | Owner | Delete a payment entered by mistake (kept on record as deleted, with who and when) |
| GET | `/api/parts` | Logged in | The shop's parts and stock |
| POST | `/api/parts` | Owner | Add a part |
| PATCH | `/api/parts/:id` | Owner | Edit a part's name, cost or low-stock level |
| POST | `/api/parts/:id/restock` | Owner | Add stock |
| GET | `/api/customers/lookup?phone=` | Logged in | Find a customer by phone |
| GET | `/api/customers/:id` | Logged in | A customer and their jobs |
| GET | `/api/track/:token` | Public | Customer tracking page data (status, dates, quote, balance, shop contact) |
| POST | `/api/track/:token/decision` | Public | Customer approves or declines the quote (once) |
| GET | `/api/live/ticket` | Logged in | A 60-second ticket to open the shop's live connection |
| GET | `/api/track/:token/live-ticket` | Public | A 60-second ticket to hear about this one repair |

### Live events (Socket.io, path `/socket.io`)

Connect with `auth: { ticket }`. The server only sends:

| Event | Payload | Sent to |
|---|---|---|
| `job:changed` | `{ jobId }` | Every staff screen of the job's shop, and that job's tracking page |
| `parts:changed` | `{}` | Every staff screen of the shop |
