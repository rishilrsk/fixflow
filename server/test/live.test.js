// INTEGRATION tests: live updates (Socket.io). A real live connection, like a
// browser tab would open, checking who hears what.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { io as connect } from 'socket.io-client';

import { addTechnician, baseUrl, createJob, newClient, signUpShop, startServer, stopServer } from './helpers.js';

before(startServer);
after(stopServer);

// Opens a live connection with the given ticket. Resolves once connected,
// rejects if the server refuses.
function openLive(ticket) {
  const socket = connect(baseUrl, { transports: ['websocket'], auth: { ticket }, reconnection: false });
  return new Promise((resolve, reject) => {
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', (error) => {
      socket.close();
      reject(error);
    });
  });
}

// Collects every event a socket receives, so a test can check what arrived.
function listen(socket) {
  const heard = [];
  socket.onAny((event, payload) => heard.push({ event, ...payload }));
  return heard;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 300));

async function staffSocket(client) {
  const { data } = await client.get('/live/ticket');
  return openLive(data.ticket);
}

test('no ticket, or a made-up one → the connection is refused', async () => {
  await assert.rejects(openLive(undefined));
  await assert.rejects(openLive('not-a-real-ticket'));
});

test('a login cookie value cannot be used as a ticket', async () => {
  const { owner } = await signUpShop();
  const loginToken = owner.cookie.split('=')[1];
  await assert.rejects(openLive(loginToken));
});

test('a ticket needs a login', async () => {
  assert.equal((await newClient().get('/live/ticket')).status, 401);
});

test("a change in shop A reaches shop A's screens, and never shop B's", async () => {
  const a = await signUpShop('Shop A');
  const b = await signUpShop('Shop B');
  const socketA = await staffSocket(a.owner);
  const socketB = await staffSocket(b.owner);
  const heardA = listen(socketA);
  const heardB = listen(socketB);

  const job = await createJob(a.owner);
  await a.owner.patch(`/jobs/${job._id}/status`, { status: 'DIAGNOSING' });
  await settle();

  assert.deepEqual(
    heardA.map((h) => h.event),
    ['job:changed', 'job:changed'],
    'shop A heard the new job and the status change'
  );
  assert.equal(heardA[0].jobId, job._id);
  assert.deepEqual(heardB, [], 'shop B heard nothing');
  socketA.close();
  socketB.close();
});

test('the messages carry no job data, only which job changed', async () => {
  const { owner } = await signUpShop();
  const socket = await staffSocket(owner);
  const heard = listen(socket);
  await createJob(owner);
  await settle();
  assert.deepEqual(Object.keys(heard[0]).sort(), ['event', 'jobId']);
  socket.close();
});

test("a customer hears about their own repair only", async () => {
  const { owner } = await signUpShop();
  const mine = await createJob(owner, '9000000001');
  const other = await createJob(owner, '9000000002');

  const { data } = await newClient().get(`/track/${mine.trackingToken}/live-ticket`);
  const customer = await openLive(data.ticket);
  const heard = listen(customer);

  await owner.patch(`/jobs/${other._id}/status`, { status: 'DIAGNOSING' });
  await owner.patch(`/jobs/${mine._id}/status`, { status: 'DIAGNOSING' });
  await settle();

  assert.deepEqual(heard, [{ event: 'job:changed', jobId: mine._id }]);
  customer.close();
});

test('"log out of all devices" cuts off live connections at once', async () => {
  const { owner, email } = await signUpShop();
  const laptop = newClient();
  await laptop.post('/auth/login', { email, password: 'correct-horse-9' });
  const socket = await staffSocket(laptop);
  const disconnected = new Promise((resolve) => socket.once('disconnect', resolve));

  await owner.post('/auth/logout-all');
  assert.equal(await disconnected, 'io server disconnect');
});

test('a deactivated technician is cut off and cannot reconnect', async () => {
  const { owner } = await signUpShop();
  const { tech, user } = await addTechnician(owner);
  const ticket = (await tech.get('/live/ticket')).data.ticket;
  const socket = await openLive(ticket);
  const disconnected = new Promise((resolve) => socket.once('disconnect', resolve));

  await owner.patch(`/staff/${user._id}`, { isActive: false });
  assert.equal(await disconnected, 'io server disconnect');
  await assert.rejects(openLive(ticket), 'even with a ticket that has not expired yet');
});
