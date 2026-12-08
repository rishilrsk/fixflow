# FixFlow 🔧

A job tracker for small phone and laptop repair shops. Shops log every repair, move it through a
clear workflow, and customers follow the status through a secret link: no app, no account,
no phone calls asking "is it ready?".

**Live demo:** https://fixflow-two-lilac.vercel.app
(the free API server sleeps when idle, so the first request can take up to a minute)

**Stack:** MongoDB · Express 5 · React · Node.js · deployed on Vercel, Render and MongoDB Atlas

> 🚧 Work in progress. Done so far: **authentication**, **job intake** with customer lookup, the **repair workflow**
> (state machine + timeline), **public tracking links** for customers, **staff & roles** (technician accounts,
> job assignment, technicians move only their own jobs), and **money**: quotes customers approve online, a parts
> inventory with race-safe stock, and recorded payments with a running balance. Also **job search** (number, customer
> name or phone, device), a **"Mine" tab** for each technician, and a **printable job slip** with a QR code to the
> tracking page.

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

The web app proxies `/api` requests to the API, so both run as one site in development.

## API

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | API and database status |
| POST | `/api/auth/register` | Public | Create a shop and its owner account |
| POST | `/api/auth/login` | Public | Log in (sets an httpOnly session cookie) |
| POST | `/api/auth/logout` | Anyone | Log out |
| GET | `/api/auth/me` | Logged in | Current user and shop |
| POST | `/api/auth/password` | Logged in | Change your password (other sessions are logged out) |
| GET | `/api/staff` | Owner | The shop's staff |
| POST | `/api/staff` | Owner | Add a technician with a temporary password |
| PATCH | `/api/staff/:id` | Owner | Deactivate or reactivate a technician |
| POST | `/api/staff/:id/reset-password` | Owner | Set a new temporary password |
| POST | `/api/jobs` | Logged in | Log a job (finds or creates the customer by phone) |
| GET | `/api/jobs?view=active&page=N` | Logged in | The shop's jobs, newest first, 20 per page (`view`: `active`, `ready`, `closed` or `mine`; omit for all; `q=` searches all jobs by number, customer name or phone, or device) |
| GET | `/api/jobs/:id` | Logged in | One job with its customer, timeline and allowed next steps |
| GET | `/api/track/:token` | Public | Customer tracking page data (status, dates, quote, balance, shop contact) |
| POST | `/api/track/:token/decision` | Public | Customer approves or declines the quote (once) |
| GET | `/api/parts` | Logged in | The shop's parts and stock |
| POST | `/api/parts` | Owner | Add a part |
| PATCH | `/api/parts/:id` | Owner | Edit a part's name, cost or low-stock level |
| POST | `/api/parts/:id/restock` | Owner | Add stock |
| PATCH | `/api/jobs/:id/status` | Owner or assigned technician | Move a job to its next status (with an optional note; a price when asking the customer) |
| PATCH | `/api/jobs/:id/assignee` | Owner, or technician claiming an unassigned job | Assign or unassign a job |
| POST | `/api/jobs/:id/parts` | Owner or assigned technician | Use a part on a job (takes it from stock) |
| DELETE | `/api/jobs/:id/parts/:entryId` | Owner or assigned technician | Remove a part (back into stock) |
| POST | `/api/jobs/:id/payments` | Owner or assigned technician | Record a payment (cash, UPI, card) |
| DELETE | `/api/jobs/:id/payments/:paymentId` | Owner | Delete a payment entered by mistake |
| GET | `/api/customers/lookup?phone=` | Logged in | Find a customer by phone |
| GET | `/api/customers/:id` | Logged in | A customer and their jobs |
