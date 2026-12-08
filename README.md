# FixFlow 🔧

A job tracker for small phone and laptop repair shops. Shops log every repair, move it through a
clear workflow, and customers follow the status through a secret link: no app, no account,
no phone calls asking "is it ready?".

**Stack:** MongoDB · Express 5 · React · Node.js

> 🚧 Work in progress. Done so far: **server foundation**, **authentication**, and the **React app shell** (sign-up, login, dashboard).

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
| POST | `/api/jobs` | Logged in | Log a job (finds or creates the customer by phone) |
| GET | `/api/jobs?view=active&page=N` | Logged in | The shop's jobs, newest first, 20 per page (`view`: `active`, `ready` or `closed`; omit for all) |
| GET | `/api/jobs/:id` | Logged in | One job with its customer, timeline and allowed next steps |
| GET | `/api/track/:token` | Public | Customer tracking page data (status, dates, shop contact) |
| PATCH | `/api/jobs/:id/status` | Logged in | Move a job to its next status (with an optional note) |
| GET | `/api/customers/lookup?phone=` | Logged in | Find a customer by phone |
| GET | `/api/customers/:id` | Logged in | A customer and their jobs |
