// PERMISSIONS: every API action, tried as every kind of user, with the exact
// answer each one must get. Then a scan of EVERY response these tests received
// for data that must never leave the server.
//
//   anon        nobody logged in (also: a customer, who never logs in)
//   tempTech    technician still on the owner-given temporary password
//   deactivated technician the owner switched off (still holding an old cookie)
//   otherOwner  the owner of ANOTHER shop
//   otherTech   technician of this shop, NOT assigned to the job
//   tech        technician of this shop, assigned to the job
//   owner       the owner of this shop

import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  addTechnician,
  jobWithApprovedQuote,
  newClient,
  seen,
  signUpShop,
  startServer,
  stopServer,
} from './helpers.js';

const ROLES = ['anon', 'tempTech', 'deactivated', 'otherOwner', 'otherTech', 'tech', 'owner'];
const as = {}; // role → client
const ids = {}; // role → user id
const emails = {}; // role → their own email
let part; // a part of shop A with plenty of stock
let counter = 0;
const unique = () => `${Date.now()}-${(counter += 1)}`;

before(async () => {
  await startServer();
  const a = await signUpShop('Shop A');
  const b = await signUpShop('Shop B');
  as.owner = a.owner;
  ids.owner = a.user._id;
  as.otherOwner = b.owner;
  as.anon = newClient('anon');

  for (const role of ['tech', 'otherTech', 'deactivated']) {
    const { tech, user, email } = await addTechnician(a.owner, role);
    as[role] = tech;
    ids[role] = user._id;
    emails[role] = email;
  }
  await a.owner.patch(`/staff/${ids.deactivated}`, { isActive: false });

  const email = `temp-${unique()}@test.local`;
  emails.tempTech = email;
  const created = await a.owner.post('/staff', { name: 'Temp Tech', email, temporaryPassword: 'temporary-123' });
  ids.tempTech = created.data.user._id;
  as.tempTech = newClient('tempTech');
  await as.tempTech.post('/auth/login', { email, password: 'temporary-123' });

  part = (await a.owner.post('/parts', { name: 'Screen', costPrice: 900, stock: 1000 })).data.part;
});
after(stopServer);

// A fresh job in shop A, assigned to `tech`, price approved (₹3500), ₹1000 paid,
// one part used. Each mutating check gets its own, so checks can't affect each other.
async function freshJob() {
  const job = await jobWithApprovedQuote(as.owner, 3500);
  await as.owner.patch(`/jobs/${job._id}/assignee`, { userId: ids.tech });
  await as.owner.post(`/jobs/${job._id}/payments`, { amount: 1000, method: 'cash' });
  const withPart = await as.owner.post(`/jobs/${job._id}/parts`, { partId: part._id, quantity: 1 });
  const full = withPart.data.job;
  return {
    job: full,
    paymentId: full.payments[0]._id,
    entryId: full.partsUsed[0]._id,
    customerId: full.customer._id,
    phone: full.customer.phone,
  };
}

// Standard answers for logged-out / not-yet / switched-off users.
const LOCKED = { anon: 401, tempTech: 403, deactivated: 401 };
const OK = 'ok'; // any 2xx

// Each check: how to call it, and what each role must get back.
const CHECKS = [
  // ── account ──
  { name: 'GET /auth/me', call: (c) => c.get('/auth/me'),
    expect: { anon: 401, tempTech: OK, deactivated: 401, otherOwner: OK, otherTech: OK, tech: OK, owner: OK } },
  { name: 'GET /live/ticket', call: (c) => c.get('/live/ticket'),
    expect: { ...LOCKED, otherOwner: OK, otherTech: OK, tech: OK, owner: OK } },

  // ── jobs ──
  { name: 'GET /jobs', call: (c) => c.get('/jobs'),
    expect: { ...LOCKED, otherOwner: OK, otherTech: OK, tech: OK, owner: OK } },
  { name: 'POST /jobs', call: (c) => c.post('/jobs', {
      customer: { phone: '9000011111', name: 'Perm Test' },
      device: { type: 'phone', brand: 'Moto', model: 'G' },
      problem: 'Speaker crackles',
    }),
    expect: { ...LOCKED, otherOwner: OK, otherTech: OK, tech: OK, owner: OK } },
  { name: 'GET /jobs/:id', fresh: true, call: (c, x) => c.get(`/jobs/${x.job._id}`),
    expect: { ...LOCKED, otherOwner: 404, otherTech: OK, tech: OK, owner: OK } },
  { name: 'PATCH /jobs/:id/status', fresh: true,
    call: (c, x) => c.patch(`/jobs/${x.job._id}/status`, { status: 'WAITING_FOR_PARTS' }),
    expect: { ...LOCKED, otherOwner: 404, otherTech: 403, tech: OK, owner: OK } },
  { name: 'PATCH /jobs/:id/assignee (take it)', fresh: true,
    call: (c, x, role) => c.patch(`/jobs/${x.job._id}/assignee`, { userId: ids[role] ?? ids.owner }),
    // otherTech: the job is already the tech's → 409. otherOwner: the person
    // isn't in their shop → 400 (nothing changes, nothing about the job is revealed).
    expect: { ...LOCKED, otherOwner: 400, otherTech: 409, tech: OK, owner: OK } },
  { name: 'PATCH /jobs/:id/assignee (give to someone else)', fresh: true,
    call: (c, x) => c.patch(`/jobs/${x.job._id}/assignee`, { userId: ids.otherTech }),
    // otherTech passes their OWN id here, so it's a claim of a taken job → 409.
    expect: { ...LOCKED, otherOwner: 400, otherTech: 409, tech: 403, owner: OK } },
  { name: 'POST /jobs/:id/parts', fresh: true,
    call: (c, x) => c.post(`/jobs/${x.job._id}/parts`, { partId: part._id, quantity: 1 }),
    expect: { ...LOCKED, otherOwner: 404, otherTech: 403, tech: OK, owner: OK } },
  { name: 'DELETE /jobs/:id/parts/:entryId', fresh: true,
    call: (c, x) => c.delete(`/jobs/${x.job._id}/parts/${x.entryId}`),
    expect: { ...LOCKED, otherOwner: 404, otherTech: 403, tech: OK, owner: OK } },
  { name: 'POST /jobs/:id/payments', fresh: true,
    call: (c, x) => c.post(`/jobs/${x.job._id}/payments`, { amount: 500, method: 'upi' }),
    expect: { ...LOCKED, otherOwner: 404, otherTech: 403, tech: OK, owner: OK } },
  { name: 'DELETE /jobs/:id/payments/:id', fresh: true,
    call: (c, x) => c.delete(`/jobs/${x.job._id}/payments/${x.paymentId}`),
    expect: { ...LOCKED, otherOwner: 404, otherTech: 403, tech: 403, owner: OK } },

  // ── customers ──
  { name: 'GET /customers/:id', fresh: true, call: (c, x) => c.get(`/customers/${x.customerId}`),
    expect: { ...LOCKED, otherOwner: 404, otherTech: OK, tech: OK, owner: OK } },
  { name: 'GET /customers/lookup', fresh: true, call: (c, x) => c.get(`/customers/lookup?phone=${x.phone}`),
    expect: { ...LOCKED, otherOwner: OK, otherTech: OK, tech: OK, owner: OK } }, // otherOwner: null (checked below)

  // ── parts ──
  { name: 'GET /parts', call: (c) => c.get('/parts'),
    expect: { ...LOCKED, otherOwner: OK, otherTech: OK, tech: OK, owner: OK } },
  { name: 'POST /parts', call: (c) => c.post('/parts', { name: `Battery ${unique()}`, costPrice: 400 }),
    expect: { ...LOCKED, otherOwner: OK, otherTech: 403, tech: 403, owner: OK } },
  { name: 'PATCH /parts/:id', call: (c) => c.patch(`/parts/${part._id}`, { lowStockAt: 3 }),
    expect: { ...LOCKED, otherOwner: 404, otherTech: 403, tech: 403, owner: OK } },
  { name: 'POST /parts/:id/restock', call: (c) => c.post(`/parts/${part._id}/restock`, { quantity: 1 }),
    expect: { ...LOCKED, otherOwner: 404, otherTech: 403, tech: 403, owner: OK } },

  // ── staff (owner only) ──
  { name: 'GET /staff', call: (c) => c.get('/staff'),
    expect: { ...LOCKED, otherOwner: OK, otherTech: 403, tech: 403, owner: OK } },
  { name: 'POST /staff', call: (c) => c.post('/staff', { name: 'New Tech', email: `n-${unique()}@test.local`, temporaryPassword: 'temporary-123' }),
    expect: { ...LOCKED, otherOwner: OK, otherTech: 403, tech: 403, owner: OK } },
  { name: 'PATCH /staff/:id', call: (c) => c.patch(`/staff/${ids.otherTech}`, { isActive: true }),
    expect: { ...LOCKED, otherOwner: 404, otherTech: 403, tech: 403, owner: OK } },
  { name: 'POST /staff/:id/reset-password', victim: true,
    call: (c, x) => c.post(`/staff/${x.victimId}/reset-password`, { temporaryPassword: 'another-temp-1' }),
    expect: { ...LOCKED, otherOwner: 404, otherTech: 403, tech: 403, owner: OK } },
  { name: "PATCH /staff/:id on the OWNER's own account", call: (c) => c.patch(`/staff/${ids.owner}`, { isActive: false }),
    expect: { ...LOCKED, otherOwner: 404, otherTech: 403, tech: 403, owner: 404 } },
];

describe('who can do what', () => {
  for (const check of CHECKS) {
    test(check.name, async () => {
      const results = {};
      for (const role of ROLES) {
        const ctx = check.fresh ? await freshJob() : {};
        if (check.victim) {
          // Denied roles aim at an existing technician; the owner at a throwaway one.
          ctx.victimId = role === 'owner'
            ? (await as.owner.post('/staff', { name: 'Victim', email: `v-${unique()}@test.local`, temporaryPassword: 'temporary-123' })).data.user._id
            : ids.otherTech;
        }
        const res = await check.call(as[role], ctx, role);
        const wanted = check.expect[role];
        results[role] = res.status;
        const good = wanted === OK ? res.status >= 200 && res.status < 300 : res.status === wanted;
        assert.ok(good, `${role}: expected ${wanted}, got ${res.status} ${JSON.stringify(res.data)}`);
      }
    });
  }
});

describe("another shop's owner sees nothing of shop A", () => {
  test('job list, search, lookup, staff and parts contain only their own shop', async () => {
    const x = await freshJob();
    const list = await as.otherOwner.get('/jobs');
    assert.ok(!list.data.jobs.some((j) => j._id === x.job._id));
    const search = await as.otherOwner.get(`/jobs?q=${x.job.jobNumber}`);
    assert.ok(!search.data.jobs.some((j) => j._id === x.job._id), 'search stays inside the shop');
    const lookup = await as.otherOwner.get(`/customers/lookup?phone=${x.phone}`);
    assert.equal(lookup.data.customer, null);
    const staff = await as.otherOwner.get('/staff');
    assert.ok(!staff.data.staff.some((u) => u._id === ids.tech));
    const parts = await as.otherOwner.get('/parts');
    assert.ok(!parts.data.parts.some((p) => p._id === part._id));
  });

  test("a technician can't be assigned to another shop's job, nor another shop's staff to ours", async () => {
    const x = await freshJob();
    const bStaff = (await as.otherOwner.get('/staff')).data.staff;
    const res = await as.owner.patch(`/jobs/${x.job._id}/assignee`, { userId: bStaff[0]._id });
    assert.equal(res.status, 400);
  });

  test("another shop's part can't be used on our job", async () => {
    const x = await freshJob();
    const bPart = (await as.otherOwner.post('/parts', { name: `B part ${unique()}`, costPrice: 10, stock: 5 })).data.part;
    const res = await as.owner.post(`/jobs/${x.job._id}/parts`, { partId: bPart._id, quantity: 1 });
    assert.equal(res.status, 400);
    const bParts = (await as.otherOwner.get('/parts')).data.parts;
    assert.equal(bParts.find((p) => p._id === bPart._id).stock, 5, "shop B's stock untouched");
  });
});

describe('customers (tracking link)', () => {
  test('the link only answers for its own job, and a staff login adds nothing', async () => {
    const x = await freshJob();
    const page = await as.anon.get(`/track/${x.job.trackingToken}`);
    assert.equal(page.status, 200);
    // A tracking token is not a login: no staff route accepts it.
    const asCookie = newClient('anon');
    asCookie.cookie = `ff_session=${x.job.trackingToken}`;
    assert.equal((await asCookie.get('/jobs')).status, 401);
  });

  test('the decision endpoint only works while the shop is waiting for an answer', async () => {
    const x = await freshJob(); // already approved
    const res = await as.anon.post(`/track/${x.job.trackingToken}/decision`, { decision: 'decline' });
    assert.equal(res.status, 409);
  });
});

describe('nothing sensitive ever leaves the server', () => {
  // Fields that must never appear in ANY response.
  const NEVER = ['passwordHash', 'password', 'temporaryPassword', 'passwordChangedAt', 'sessionsRevokedAt', 'jobCounter', '__v'];
  // Extra fields the PUBLIC tracking endpoints must never show.
  const NOT_PUBLIC = ['customer', 'serial', 'note', 'changedBy', 'assignedTo', 'partsUsed', 'payments',
    'costPrice', 'problem', 'trackingToken', 'shopId', '_id', 'email', 'accessories', 'amountPaid'];

  function keysOf(value, found = new Set()) {
    if (Array.isArray(value)) value.forEach((v) => keysOf(v, found));
    else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) {
        found.add(k);
        keysOf(v, found);
      }
    }
    return found;
  }

  test('no password hashes, secrets or internal counters in any response', () => {
    assert.ok(seen.length > 200, `scanned ${seen.length} responses`);
    for (const r of seen) {
      const keys = keysOf(r.data);
      for (const k of NEVER) assert.ok(!keys.has(k), `${r.method} ${r.path} (${r.label}) leaked "${k}"`);
    }
  });

  test('the public tracking endpoints show only the allow-listed fields', () => {
    const tracking = seen.filter((r) => r.path.startsWith('/track/') && !r.path.endsWith('/live-ticket'));
    assert.ok(tracking.length > 0);
    for (const r of tracking) {
      const keys = keysOf(r.data);
      for (const k of NOT_PUBLIC) assert.ok(!keys.has(k), `${r.method} ${r.path} leaked "${k}"`);
    }
  });

  test("a technician never receives anyone else's email address", () => {
    const techResponses = seen.filter((x) => Object.hasOwn(emails, x.label));
    assert.ok(techResponses.length > 50, `checked ${techResponses.length} technician responses`);
    for (const r of techResponses) {
      const found = JSON.stringify(r.data ?? '').match(/[\w.+-]+@test\.local/g) ?? [];
      const others = found.filter((e) => e !== emails[r.label]);
      assert.deepEqual(others, [], `${r.method} ${r.path} (${r.label}) showed ${others}`);
    }
  });

  test('errors never include stack traces or internal messages', () => {
    for (const r of seen.filter((x) => x.status >= 400)) {
      const keys = keysOf(r.data);
      assert.ok(!keys.has('stack'), `${r.method} ${r.path} sent a stack trace`);
    }
  });
});

