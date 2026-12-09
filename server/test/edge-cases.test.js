// EDGE CASES: hostile or odd input, double clicks and races, and workflow abuse.
// Each test states what SHOULD happen; a failure here is a bug.

import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  PASSWORD,
  addTechnician,
  baseUrl,
  createJob,
  jobWithApprovedQuote,
  newClient,
  signUpShop,
  startServer,
  stopServer,
} from './helpers.js';

let shop; // { owner, email, user, shop }

before(async () => {
  await startServer();
  shop = await signUpShop('Edge Shop');
});
after(stopServer);

const isClientError = (status) => status >= 400 && status < 500;

describe('hostile or broken input never crashes the API (no 500s)', () => {
  test('bad JSON, wrong content, too large', async () => {
    const raw = (body, type = 'application/json') =>
      fetch(`${baseUrl}/api/auth/login`, { method: 'POST', headers: { 'content-type': type }, body });
    assert.equal((await raw('{not json')).status, 400);
    assert.equal((await raw('x'.repeat(20_000))).status, 413);
    assert.equal((await raw(JSON.stringify({ email: 'a'.repeat(15_000) }))).status, 413);
    assert.ok(isClientError((await raw('email=a&password=b', 'application/x-www-form-urlencoded')).status));
  });

  test('MongoDB operators instead of values ("NoSQL injection")', async () => {
    const c = newClient();
    const login = await c.post('/auth/login', { email: { $gt: '' }, password: { $gt: '' } });
    assert.equal(login.status, 400);
    const lookup = await shop.owner.get('/customers/lookup?phone[$ne]=1');
    assert.equal(lookup.status, 400);
    const job = await shop.owner.post('/jobs', {
      customer: { phone: { $ne: null }, name: 'X Y' },
      device: { type: 'phone', brand: 'A', model: 'B' },
      problem: 'Hostile body',
    });
    assert.equal(job.status, 400);
  });

  test('extra fields are ignored: no role, shop or price smuggling', async () => {
    const c = newClient();
    const reg = await c.post('/auth/register', {
      shopName: 'Sneaky', ownerName: 'Sam Sneak', email: `sneak-${Date.now()}@test.local`, password: PASSWORD,
      role: 'admin', shopId: shop.shop._id, isActive: false, __proto__: { polluted: true },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.role, 'owner');
    assert.notEqual(reg.data.user.shopId, shop.shop._id);
    assert.equal(({}).polluted, undefined, 'Object.prototype untouched');

    const tech = await shop.owner.post('/staff', {
      name: 'Wannabe Owner', email: `wb-${Date.now()}@test.local`, temporaryPassword: 'temporary-123', role: 'owner',
    });
    assert.equal(tech.data.user.role, 'technician');

    const job = await shop.owner.post('/jobs', {
      customer: { phone: '9000000777', name: 'Field Test' },
      device: { type: 'phone', brand: 'A', model: 'B' },
      problem: 'Smuggled fields',
      status: 'DELIVERED', jobNumber: 'FF-1', trackingToken: 'chosen-by-attacker', amountPaid: 999999,
    });
    assert.equal(job.status, 201);
    assert.equal(job.data.job.status, 'RECEIVED');
    assert.notEqual(job.data.job.jobNumber, 'FF-1');
    assert.notEqual(job.data.job.trackingToken, 'chosen-by-attacker');
    assert.equal(job.data.job.amountPaid, 0);
  });

  test('malformed and unknown ids → 400/404, never 500', async () => {
    for (const path of ['/jobs/not-an-id', '/jobs/123', '/customers/zzz', '/jobs/000000000000000000000000',
      '/customers/000000000000000000000000']) {
      const res = await shop.owner.get(path);
      assert.ok([400, 404].includes(res.status), `${path} → ${res.status}`);
    }
    const r1 = await shop.owner.patch('/parts/nope', { lowStockAt: 1 });
    assert.ok([400, 404].includes(r1.status));
    const r2 = await shop.owner.delete('/jobs/000000000000000000000000/payments/nope');
    assert.ok([400, 404].includes(r2.status));
  });

  test('odd page, view and search values', async () => {
    for (const query of ['page=abc', 'page=-5', 'page=0', 'page=1.5', 'page=99999', 'page=1e30',
      'page=99999999999999999999', 'view=__proto__', 'view=constructor', 'view[]=a&view[]=b',
      'q[$ne]=x', 'q=.*', 'q=(((', 'q=' + 'a'.repeat(5000), 'q=%00', 'q=😀']) {
      const res = await shop.owner.get(`/jobs?${query}`);
      assert.equal(res.status, 200, `/jobs?${query} → ${res.status} ${JSON.stringify(res.data)}`);
      assert.ok(Array.isArray(res.data.jobs));
    }
  });

  test('money must be whole, positive rupees within limits', async () => {
    const job = await jobWithApprovedQuote(shop.owner, 3000);
    for (const amount of [0, -100, 10.5, '100', null, 1e12, Number.MAX_SAFE_INTEGER]) {
      const res = await shop.owner.post(`/jobs/${job._id}/payments`, { amount, method: 'cash' });
      assert.equal(res.status, 400, `amount ${amount} → ${res.status}`);
    }
    assert.equal((await shop.owner.post(`/jobs/${job._id}/payments`, { amount: 100, method: 'bitcoin' })).status, 400);
    const quote = await createJob(shop.owner);
    await shop.owner.patch(`/jobs/${quote._id}/status`, { status: 'DIAGNOSING' });
    for (const amount of [0, -1, 2.5, 99_000_000]) {
      const res = await shop.owner.patch(`/jobs/${quote._id}/status`, { status: 'AWAITING_APPROVAL', estimate: { amount } });
      assert.equal(res.status, 400, `quote ${amount} → ${res.status}`);
    }
  });

  test('text: blank, too long, scripts and emoji', async () => {
    const make = (name, problem) => shop.owner.post('/jobs', {
      customer: { phone: '9000001234', name }, device: { type: 'phone', brand: 'A', model: 'B' }, problem,
    });
    assert.equal((await make('   ', 'Valid problem')).status, 400);
    assert.equal((await make('Valid Name', '    ')).status, 400);
    assert.equal((await make('Valid Name', 'x'.repeat(1001))).status, 400);
    // Scripts are stored as plain text (React shows them as text, never runs them).
    const xss = await make('Asha 😀', '<img src=x onerror=alert(1)> <script>alert(2)</script>');
    assert.equal(xss.status, 201);
    assert.equal(xss.data.job.problem, '<img src=x onerror=alert(1)> <script>alert(2)</script>');
  });

  test('emails are case-insensitive and trimmed: no duplicate accounts by capital letters', async () => {
    const res = await newClient().post('/auth/register', {
      shopName: 'Case Shop', ownerName: 'Case Owner', email: `  ${shop.email.toUpperCase()}  `, password: PASSWORD,
    });
    assert.equal(res.status, 409);
    const login = await newClient().post('/auth/login', { email: shop.email.toUpperCase(), password: PASSWORD });
    assert.equal(login.status, 200);
  });

  test('very long passwords are refused (bcrypt only reads 72 bytes)', async () => {
    const long = await newClient().post('/auth/register', {
      shopName: 'Long', ownerName: 'Long Pass', email: `long-${Date.now()}@test.local`, password: 'é'.repeat(40),
    });
    assert.equal(long.status, 400);
    const login = await newClient().post('/auth/login', { email: shop.email, password: 'x'.repeat(10_000) });
    assert.ok(isClientError(login.status));
  });
});

describe('double clicks and two people at the same moment', () => {
  test('five identical status changes at once → exactly one succeeds', async () => {
    const job = await createJob(shop.owner);
    const results = await Promise.all(
      Array.from({ length: 5 }, () => shop.owner.patch(`/jobs/${job._id}/status`, { status: 'DIAGNOSING' }))
    );
    assert.equal(results.filter((r) => r.status === 200).length, 1);
    const after = await shop.owner.get(`/jobs/${job._id}`);
    assert.equal(after.data.job.statusHistory.length, 2, 'one RECEIVED + one DIAGNOSING');
  });

  test('two intakes for the same NEW phone at once → one customer, two jobs', async () => {
    const body = {
      customer: { phone: '9555500001', name: 'Twin Intake' },
      device: { type: 'phone', brand: 'A', model: 'B' }, problem: 'Race at the counter',
    };
    const [a, b] = await Promise.all([shop.owner.post('/jobs', body), shop.owner.post('/jobs', body)]);
    assert.deepEqual([a.status, b.status], [201, 201]);
    assert.equal(a.data.job.customer._id, b.data.job.customer._id);
    assert.notEqual(a.data.job.jobNumber, b.data.job.jobNumber);
  });

  test('ten intakes at once → ten different job numbers', async () => {
    const results = await Promise.all(Array.from({ length: 10 }, (_, i) => shop.owner.post('/jobs', {
      customer: { phone: `95555100${String(i).padStart(2, '0')}`, name: 'Many At Once' },
      device: { type: 'phone', brand: 'A', model: 'B' }, problem: 'Busy morning',
    })));
    const numbers = new Set(results.map((r) => r.data.job.jobNumber));
    assert.equal(numbers.size, 10);
  });

  test('two technicians take the last part at the same moment → one gets it, stock never negative', async () => {
    const { tech: t1, user: u1 } = await addTechnician(shop.owner, 'Racer One');
    const { tech: t2, user: u2 } = await addTechnician(shop.owner, 'Racer Two');
    const part = (await shop.owner.post('/parts', { name: `Last one ${Date.now()}`, costPrice: 100, stock: 1 })).data.part;
    const j1 = await jobWithApprovedQuote(shop.owner);
    const j2 = await jobWithApprovedQuote(shop.owner);
    await shop.owner.patch(`/jobs/${j1._id}/assignee`, { userId: u1._id });
    await shop.owner.patch(`/jobs/${j2._id}/assignee`, { userId: u2._id });
    const [a, b] = await Promise.all([
      t1.post(`/jobs/${j1._id}/parts`, { partId: part._id, quantity: 1 }),
      t2.post(`/jobs/${j2._id}/parts`, { partId: part._id, quantity: 1 }),
    ]);
    assert.deepEqual([a.status, b.status].sort(), [200, 409]);
    const parts = (await shop.owner.get('/parts')).data.parts;
    assert.equal(parts.find((p) => p._id === part._id).stock, 0);
  });

  test('two "Assign to me" at once → one wins', async () => {
    const { tech: t1 } = await addTechnician(shop.owner, 'Claim One');
    const { tech: t2 } = await addTechnician(shop.owner, 'Claim Two');
    const job = await createJob(shop.owner);
    const me1 = (await t1.get('/auth/me')).data.user._id;
    const me2 = (await t2.get('/auth/me')).data.user._id;
    const [a, b] = await Promise.all([
      t1.patch(`/jobs/${job._id}/assignee`, { userId: me1 }),
      t2.patch(`/jobs/${job._id}/assignee`, { userId: me2 }),
    ]);
    assert.deepEqual([a.status, b.status].sort(), [200, 409]);
  });

  test('payments recorded at the same moment can never add up to more than the price', async () => {
    const job = await jobWithApprovedQuote(shop.owner, 1000);
    const results = await Promise.all(
      Array.from({ length: 5 }, () => shop.owner.post(`/jobs/${job._id}/payments`, { amount: 400, method: 'cash' }))
    );
    const after = (await shop.owner.get(`/jobs/${job._id}`)).data;
    assert.ok(after.billing.paid <= 1000, `paid ${after.billing.paid}`);
    assert.equal(after.billing.paid, results.filter((r) => r.status === 200).length * 400);
  });

  test('the customer taps "approve" and "decline" at once → exactly one counts', async () => {
    const job = await createJob(shop.owner);
    await shop.owner.patch(`/jobs/${job._id}/status`, { status: 'DIAGNOSING' });
    await shop.owner.patch(`/jobs/${job._id}/status`, { status: 'AWAITING_APPROVAL', estimate: { amount: 900 } });
    const c = newClient();
    const results = await Promise.all([
      c.post(`/track/${job.trackingToken}/decision`, { decision: 'approve' }),
      c.post(`/track/${job.trackingToken}/decision`, { decision: 'decline' }),
      c.post(`/track/${job.trackingToken}/decision`, { decision: 'approve' }),
    ]);
    assert.equal(results.filter((r) => r.status === 200).length, 1);
  });

  test('two sign-ups with the same email at once → one account, no orphan shop', async () => {
    const email = `race-${Date.now()}@test.local`;
    const body = { shopName: 'Race Shop', ownerName: 'Racer', email, password: PASSWORD };
    const [a, b] = await Promise.all([newClient().post('/auth/register', body), newClient().post('/auth/register', body)]);
    assert.deepEqual([a.status, b.status].sort(), [201, 409]);
    const { Shop } = await import('../src/models/Shop.js');
    assert.equal(await Shop.countDocuments({ name: 'Race Shop' }), 1, 'the losing sign-up left no shop behind');
  });
});

describe('workflow and money rules can not be bent', () => {
  test('closed jobs: no status change, no parts, no new payments when nothing is due', async () => {
    const job = await createJob(shop.owner);
    await shop.owner.patch(`/jobs/${job._id}/status`, { status: 'CANCELLED', note: 'Customer withdrew' });
    assert.equal((await shop.owner.patch(`/jobs/${job._id}/status`, { status: 'DIAGNOSING' })).status, 409);
    const part = (await shop.owner.post('/parts', { name: `Closed ${Date.now()}`, costPrice: 1, stock: 5 })).data.part;
    assert.equal((await shop.owner.post(`/jobs/${job._id}/parts`, { partId: part._id, quantity: 1 })).status, 409);
    assert.equal((await shop.owner.post(`/jobs/${job._id}/payments`, { amount: 1, method: 'cash' })).status, 409);
  });

  test('cancelling or declining needs a reason', async () => {
    const job = await createJob(shop.owner);
    assert.equal((await shop.owner.patch(`/jobs/${job._id}/status`, { status: 'CANCELLED' })).status, 400);
    assert.equal((await shop.owner.patch(`/jobs/${job._id}/status`, { status: 'CANCELLED', note: '   ' })).status, 400);
  });

  test('asking the customer needs a price', async () => {
    const job = await createJob(shop.owner);
    await shop.owner.patch(`/jobs/${job._id}/status`, { status: 'DIAGNOSING' });
    assert.equal((await shop.owner.patch(`/jobs/${job._id}/status`, { status: 'AWAITING_APPROVAL' })).status, 400);
  });

  test('a technician cannot take a job that is already closed', async () => {
    const { tech, user } = await addTechnician(shop.owner, 'Late Claimer');
    const job = await createJob(shop.owner);
    await shop.owner.patch(`/jobs/${job._id}/status`, { status: 'CANCELLED', note: 'Gone' });
    const res = await tech.patch(`/jobs/${job._id}/assignee`, { userId: user._id });
    assert.equal(res.status, 409);
  });

  test('a deactivated technician cannot be given new jobs', async () => {
    const { user } = await addTechnician(shop.owner, 'Leaving Soon');
    await shop.owner.patch(`/staff/${user._id}`, { isActive: false });
    const job = await createJob(shop.owner);
    assert.equal((await shop.owner.patch(`/jobs/${job._id}/assignee`, { userId: user._id })).status, 400);
  });

  test('reactivating a technician does not bring their OLD sessions back', async () => {
    const { tech, user } = await addTechnician(shop.owner, 'Suspicious');
    const stolenCookie = tech.cookie; // e.g. left logged in on a lost phone
    await new Promise((r) => setTimeout(r, 1100)); // token times are in whole seconds
    await shop.owner.patch(`/staff/${user._id}`, { isActive: false });
    await shop.owner.patch(`/staff/${user._id}`, { isActive: true });
    const thief = newClient();
    thief.cookie = stolenCookie;
    assert.equal((await thief.get('/auth/me')).status, 401, 'the old cookie must stay dead');
  });

  test('deleting a payment on a delivered job keeps the balance honest', async () => {
    const job = await jobWithApprovedQuote(shop.owner, 1000);
    const paid = await shop.owner.post(`/jobs/${job._id}/payments`, { amount: 1000, method: 'cash' });
    await shop.owner.patch(`/jobs/${job._id}/status`, { status: 'READY_FOR_PICKUP' });
    await shop.owner.patch(`/jobs/${job._id}/status`, { status: 'DELIVERED' });
    const del = await shop.owner.delete(`/jobs/${job._id}/payments/${paid.data.job.payments[0]._id}`);
    assert.equal(del.status, 200);
    assert.deepEqual(del.data.billing, { total: 1000, paid: 0, balance: 1000 });
  });
});

describe('rate limits really stop guessing', () => {
  // Last on purpose: it uses up this test file's login allowance.
  test('the 11th wrong password within 15 minutes → 429', async () => {
    let last;
    for (let i = 0; i < 11; i += 1) {
      last = await newClient().post('/auth/login', { email: shop.email, password: `wrong-${i}` });
    }
    assert.equal(last.status, 429);
    const right = await newClient().post('/auth/login', { email: shop.email, password: PASSWORD });
    assert.equal(right.status, 429, 'even the right password waits: the guesser cannot tell');
  });
});
