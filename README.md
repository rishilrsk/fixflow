# FixFlow 🔧

A job tracker for small phone and laptop repair shops. Shops log every repair, move it through a
clear workflow, and customers follow the status through a secret link: no app, no account,
no phone calls asking "is it ready?".

**Stack:** MongoDB · Express 5 · React · Node.js

> 🚧 Work in progress. Currently: **Phase 0: Foundations** ✅

## Run locally

Requirements: Node.js 22+, MongoDB running locally (or a MongoDB Atlas URI).

```bash
cd server
cp .env.example .env     # then edit values if needed
npm install
npm run dev
```

Check: http://localhost:5000/api/health
