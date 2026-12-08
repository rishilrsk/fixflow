# FixFlow 🔧

A job tracker for small phone and laptop repair shops. Shops log every repair, move it through a
clear workflow, and customers follow the status through a secret link: no app, no account,
no phone calls asking "is it ready?".

**Stack:** MongoDB · Express 5 · React · Node.js

> 🚧 Work in progress. Done so far: **server foundation** and **authentication** (shop sign-up, login, sessions).

## Run locally

Requirements: Node.js 22+, MongoDB running locally (or a MongoDB Atlas URI).

```bash
cd server
cp .env.example .env     # then edit values if needed
npm install
npm run dev
```

Check: http://localhost:5000/api/health

## API

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | API and database status |
| POST | `/api/auth/register` | Public | Create a shop and its owner account |
| POST | `/api/auth/login` | Public | Log in (sets an httpOnly session cookie) |
| POST | `/api/auth/logout` | Anyone | Log out |
| GET | `/api/auth/me` | Logged in | Current user and shop |
