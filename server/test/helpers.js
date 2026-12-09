// helpers.js: shared tools for the API tests.
//
//   startServer()  connects to the (emptied) test database and starts the real
//                  app on a random free port, live updates included
//   newClient()    a tiny browser stand-in: sends JSON and remembers the login cookie
//   signUpShop()   registers a shop and returns its logged-in owner

import mongoose from 'mongoose';

import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { startLive } from '../src/live/live.js';

let server;
let io;
export let baseUrl;

export async function startServer() {
  console.log = () => {}; // keep the test output clean (connection messages etc.)
  await connectDB();
  await mongoose.connection.dropDatabase(); // every test file starts from nothing
  // dropDatabase also removed the indexes; unique rules (one email, one job
  // number per shop...) are indexes, so build them again.
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));

  server = app.listen(0); // 0 = "any free port"
  await new Promise((resolve) => server.once('listening', resolve));
  io = startLive(server);
  baseUrl = `http://127.0.0.1:${server.address().port}`;
}

export async function stopServer() {
  await new Promise((resolve) => io.close(resolve)); // closes the HTTP server too
  await mongoose.connection.close();
}

// Every response any test client received, for the "does anything leak?" checks.
export const seen = [];

export function newClient(label = '') {
  let cookie = '';

  async function request(method, path, body) {
    const response = await fetch(`${baseUrl}/api${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(cookie && { cookie }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    // Remember (or forget) the login cookie, like a browser would.
    for (const header of response.headers.getSetCookie()) {
      const [pair] = header.split(';');
      cookie = pair.endsWith('=') ? '' : pair; // "ff_session=" means "deleted"
    }
    const data = await response.json().catch(() => null);
    seen.push({ label, method, path, status: response.status, data });
    return { status: response.status, data, headers: response.headers };
  }

  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body ?? {}),
    patch: (path, body) => request('PATCH', path, body ?? {}),
    delete: (path) => request('DELETE', path),
    get cookie() {
      return cookie;
    },
    set cookie(value) {
      cookie = value;
    },
  };
}

let counter = 0;
export const PASSWORD = 'correct-horse-9';

export async function signUpShop(name = 'Test Shop') {
  counter += 1;
  const owner = newClient();
  const email = `owner${counter}-${Date.now()}@test.local`;
  const res = await owner.post('/auth/register', {
    shopName: name,
    ownerName: 'Olive Owner',
    email,
    password: PASSWORD,
  });
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.data)}`);
  return { owner, email, user: res.data.user, shop: res.data.shop };
}

// A technician in the owner's shop, already past the temporary password.
export async function addTechnician(owner, name = 'Tara Tech') {
  counter += 1;
  const email = `tech${counter}-${Date.now()}@test.local`;
  const created = await owner.post('/staff', { name, email, temporaryPassword: 'temporary-123' });
  if (created.status !== 201) throw new Error(`add technician failed: ${JSON.stringify(created.data)}`);
  const tech = newClient(name);
  await tech.post('/auth/login', { email, password: 'temporary-123' });
  await tech.post('/auth/password', { currentPassword: 'temporary-123', newPassword: PASSWORD });
  return { tech, email, user: created.data.user };
}

export async function createJob(client, phone = '9876543210') {
  const res = await client.post('/jobs', {
    customer: { phone, name: 'Priya Sharma' },
    device: { type: 'phone', brand: 'Redmi', model: 'Note 12' },
    problem: 'Screen cracked after a fall',
  });
  if (res.status !== 201) throw new Error(`create job failed: ${JSON.stringify(res.data)}`);
  return res.data.job;
}

// Received → checking → price sent → customer approves online. Returns the job.
export async function jobWithApprovedQuote(owner, amount = 3500) {
  const job = await createJob(owner);
  await owner.patch(`/jobs/${job._id}/status`, { status: 'DIAGNOSING' });
  await owner.patch(`/jobs/${job._id}/status`, { status: 'AWAITING_APPROVAL', estimate: { amount } });
  const customer = newClient();
  const decided = await customer.post(`/track/${job.trackingToken}/decision`, { decision: 'approve' });
  if (decided.status !== 200) throw new Error(`approve failed: ${JSON.stringify(decided.data)}`);
  return job;
}
