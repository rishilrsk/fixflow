// INTEGRATION tests: shops must never see each other's data (multi-tenancy, T-02).

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

import { createJob, signUpShop, startServer, stopServer } from './helpers.js';

before(startServer);
after(stopServer);

test("shop B cannot read, list or change shop A's job", async () => {
  const a = await signUpShop('Shop A');
  const b = await signUpShop('Shop B');
  const job = await createJob(a.owner);

  assert.equal((await b.owner.get(`/jobs/${job._id}`)).status, 404, 'looks like it does not exist');
  assert.equal((await b.owner.patch(`/jobs/${job._id}/status`, { status: 'DIAGNOSING' })).status, 404);
  const list = await b.owner.get('/jobs');
  assert.equal(list.data.jobs.length, 0);
});

test('a shopId sent in the body is ignored: the login decides the shop', async () => {
  const a = await signUpShop('Shop A');
  const b = await signUpShop('Shop B');
  const res = await b.owner.post('/jobs', {
    shopId: a.shop._id, // trying to create a job inside shop A
    customer: { phone: '9000000001', name: 'Sneaky Sam' },
    device: { type: 'phone', brand: 'Nokia', model: '3310' },
    problem: 'Does not turn on',
  });
  assert.equal(res.status, 201);
  assert.equal((await a.owner.get('/jobs')).data.jobs.length, 0, "nothing appeared in shop A");
  assert.equal((await b.owner.get('/jobs')).data.jobs.length, 1);
});

test('job numbers count separately per shop', async () => {
  const a = await signUpShop('Shop A');
  const b = await signUpShop('Shop B');
  const jobA = await createJob(a.owner);
  const jobB = await createJob(b.owner);
  assert.equal(jobA.jobNumber, jobB.jobNumber);
});
