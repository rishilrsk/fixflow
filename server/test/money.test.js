// INTEGRATION tests: quotes, parts stock and payments (Phase 6b) and the
// payment audit trail (Phase 7).

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

import { addTechnician, createJob, jobWithApprovedQuote, signUpShop, startServer, stopServer } from './helpers.js';

before(startServer);
after(stopServer);

test('payments add up, and you cannot take more than is owed', async () => {
  const { owner } = await signUpShop();
  const job = await jobWithApprovedQuote(owner, 3500);

  const first = await owner.post(`/jobs/${job._id}/payments`, { amount: 1000, method: 'upi' });
  assert.equal(first.status, 200);
  assert.deepEqual(first.data.billing, { total: 3500, paid: 1000, balance: 2500 });

  const tooMuch = await owner.post(`/jobs/${job._id}/payments`, { amount: 2600, method: 'cash' });
  assert.equal(tooMuch.status, 400);
  assert.match(tooMuch.data.message, /2500/, 'says how much is still due');
});

test('no payments before the customer approved a price', async () => {
  const { owner } = await signUpShop();
  const job = await createJob(owner);
  const res = await owner.post(`/jobs/${job._id}/payments`, { amount: 500, method: 'cash' });
  assert.ok(res.status >= 400 && res.status < 500, `refused (got ${res.status})`);
});

test('deleting a payment keeps an audit trail: who and when', async () => {
  const { owner, user } = await signUpShop();
  const job = await jobWithApprovedQuote(owner, 3500);
  const paid = await owner.post(`/jobs/${job._id}/payments`, { amount: 1500, method: 'card' });
  const paymentId = paid.data.job.payments[0]._id;

  const res = await owner.delete(`/jobs/${job._id}/payments/${paymentId}`);
  assert.equal(res.status, 200);
  assert.deepEqual(res.data.billing, { total: 3500, paid: 0, balance: 3500 }, 'no longer counts');

  const kept = res.data.job.payments.find((p) => p._id === paymentId);
  assert.ok(kept, 'the payment is still in the list');
  assert.ok(kept.deletedAt, 'with the time it was deleted');
  assert.equal(kept.deletedBy.name, user.name, 'and who deleted it');
  assert.equal(kept.amount, 1500, 'and what it was');

  const twice = await owner.delete(`/jobs/${job._id}/payments/${paymentId}`);
  assert.equal(twice.status, 404, 'a deleted payment cannot be deleted (subtracted) again');
});

test('two deletes at the same moment subtract only once', async () => {
  const { owner } = await signUpShop();
  const job = await jobWithApprovedQuote(owner, 3500);
  const paid = await owner.post(`/jobs/${job._id}/payments`, { amount: 1000, method: 'cash' });
  const paymentId = paid.data.job.payments[0]._id;

  const results = await Promise.all([
    owner.delete(`/jobs/${job._id}/payments/${paymentId}`),
    owner.delete(`/jobs/${job._id}/payments/${paymentId}`),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 404]);
  const after = await owner.get(`/jobs/${job._id}`);
  assert.equal(after.data.billing.paid, 0, 'not -1000');
});

test('only the owner can delete a payment', async () => {
  const { owner } = await signUpShop();
  const { tech, user } = await addTechnician(owner);
  const job = await jobWithApprovedQuote(owner, 2000);
  await owner.patch(`/jobs/${job._id}/assignee`, { userId: user._id });
  const paid = await tech.post(`/jobs/${job._id}/payments`, { amount: 500, method: 'cash' });
  assert.equal(paid.status, 200, 'the assigned technician may record it');

  const res = await tech.delete(`/jobs/${job._id}/payments/${paid.data.job.payments[0]._id}`);
  assert.equal(res.status, 403);
});

test('using a part takes it from stock; removing it puts it back', async () => {
  const { owner } = await signUpShop();
  const job = await jobWithApprovedQuote(owner, 4000);
  const part = (await owner.post('/parts', { name: 'Redmi Note 12 screen', costPrice: 1800, stock: 2 })).data.part;

  const used = await owner.post(`/jobs/${job._id}/parts`, { partId: part._id, quantity: 2 });
  assert.equal(used.status, 200);
  let parts = (await owner.get('/parts')).data.parts;
  assert.equal(parts[0].stock, 0);

  const more = await owner.post(`/jobs/${job._id}/parts`, { partId: part._id, quantity: 1 });
  assert.equal(more.status, 409, 'cannot use stock that is not there');

  await owner.delete(`/jobs/${job._id}/parts/${used.data.job.partsUsed[0]._id}`);
  parts = (await owner.get('/parts')).data.parts;
  assert.equal(parts[0].stock, 2);
});

test('a technician can only move jobs assigned to them', async () => {
  const { owner } = await signUpShop();
  const { tech, user } = await addTechnician(owner);
  const job = await createJob(owner);

  assert.equal((await tech.patch(`/jobs/${job._id}/status`, { status: 'DIAGNOSING' })).status, 403);
  await owner.patch(`/jobs/${job._id}/assignee`, { userId: user._id });
  assert.equal((await tech.patch(`/jobs/${job._id}/status`, { status: 'DIAGNOSING' })).status, 200);
});

test('the workflow refuses impossible moves', async () => {
  const { owner } = await signUpShop();
  const job = await createJob(owner);
  const res = await owner.patch(`/jobs/${job._id}/status`, { status: 'DELIVERED' });
  assert.ok(res.status === 409 || res.status === 400, `refused (got ${res.status})`);
});
