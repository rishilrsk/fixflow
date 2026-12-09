// INTEGRATION tests: the public tracking link (no login).

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

import { createJob, newClient, signUpShop, startServer, stopServer } from './helpers.js';

before(startServer);
after(stopServer);

test('the tracking page shows progress but never private details', async () => {
  const { owner } = await signUpShop();
  const job = await createJob(owner, '9123456780');
  const res = await newClient().get(`/track/${job.trackingToken}`);
  assert.equal(res.status, 200);
  assert.equal(res.data.jobNumber, job.jobNumber);

  const text = JSON.stringify(res.data);
  assert.ok(!text.includes('9123456780'), 'no customer phone number');
  assert.ok(!text.includes('Priya'), 'no customer name');
  assert.ok(!text.includes('Screen cracked'), 'no staff-side problem notes');
});

test('a wrong or malformed link → 404 with the same message', async () => {
  const wrong = await newClient().get('/track/AAAAAAAAAAAAAAAAAAAAAA');
  const malformed = await newClient().get('/track/not-a-token');
  assert.equal(wrong.status, 404);
  assert.equal(malformed.status, 404);
  assert.equal(wrong.data.message, malformed.data.message);
});

test('the customer can answer the price once', async () => {
  const { owner } = await signUpShop();
  const job = await createJob(owner);
  await owner.patch(`/jobs/${job._id}/status`, { status: 'DIAGNOSING' });
  await owner.patch(`/jobs/${job._id}/status`, { status: 'AWAITING_APPROVAL', estimate: { amount: 2500 } });

  const customer = newClient();
  const first = await customer.post(`/track/${job.trackingToken}/decision`, { decision: 'decline' });
  assert.equal(first.status, 200);
  assert.equal(first.data.status, 'RETURN_UNREPAIRED');
  const second = await customer.post(`/track/${job.trackingToken}/decision`, { decision: 'approve' });
  assert.equal(second.status, 409);
});
