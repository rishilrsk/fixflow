// INTEGRATION tests: accounts and sessions, through the real HTTP API.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

import { PASSWORD, addTechnician, newClient, signUpShop, startServer, stopServer } from './helpers.js';

before(startServer);
after(stopServer);

test('register → 201, logged in straight away', async () => {
  const { owner, user } = await signUpShop();
  assert.equal(user.role, 'owner');
  assert.equal(user.passwordHash, undefined, 'the password hash never leaves the API');
  const me = await owner.get('/auth/me');
  assert.equal(me.status, 200);
});

test('the same email twice → 409', async () => {
  const { email } = await signUpShop();
  const again = await newClient().post('/auth/register', {
    shopName: 'Copy Shop',
    ownerName: 'Someone Else',
    email,
    password: PASSWORD,
  });
  assert.equal(again.status, 409);
});

test('wrong password → 401, same message as an unknown email', async () => {
  const { email } = await signUpShop();
  const wrong = await newClient().post('/auth/login', { email, password: 'not-the-password' });
  const unknown = await newClient().post('/auth/login', { email: 'nobody@test.local', password: 'whatever-1' });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.data.message, unknown.data.message);
});

test('no cookie → 401 on protected routes', async () => {
  const res = await newClient().get('/jobs');
  assert.equal(res.status, 401);
});

test('a forged or tampered cookie → 401', async () => {
  const client = newClient();
  client.cookie = 'ff_session=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.bad-signature';
  assert.equal((await client.get('/auth/me')).status, 401);
});

test('"log out of all devices" ends every session, including this one', async () => {
  const { owner, email } = await signUpShop();
  const laptop = newClient();
  await laptop.post('/auth/login', { email, password: PASSWORD });
  // Tokens carry their issue time in whole seconds; wait so the revocation is clearly later.
  await new Promise((resolve) => setTimeout(resolve, 1100));
  const phoneCookie = owner.cookie;

  const res = await owner.post('/auth/logout-all');
  assert.equal(res.status, 200);
  assert.equal(owner.cookie, '', 'this device lost its cookie');

  assert.equal((await laptop.get('/auth/me')).status, 401, 'the other device is logged out');
  const stolen = newClient();
  stolen.cookie = phoneCookie; // someone who copied the old cookie
  assert.equal((await stolen.get('/auth/me')).status, 401, 'an old copy of the cookie is useless');

  // Logging in again afterwards works normally.
  const again = newClient();
  assert.equal((await again.post('/auth/login', { email, password: PASSWORD })).status, 200);
  assert.equal((await again.get('/auth/me')).status, 200);
});

test('a deactivated technician is locked out at once', async () => {
  const { owner } = await signUpShop();
  const { tech, user } = await addTechnician(owner);
  assert.equal((await tech.get('/jobs')).status, 200);
  await owner.patch(`/staff/${user._id}`, { isActive: false });
  assert.equal((await tech.get('/jobs')).status, 401);
});

test('a technician cannot use owner-only routes', async () => {
  const { owner } = await signUpShop();
  const { tech } = await addTechnician(owner);
  assert.equal((await tech.get('/staff')).status, 403);
  assert.equal((await tech.post('/parts', { name: 'Screen', costPrice: 900 })).status, 403);
});

test('every API response carries rate-limit headers (global limit)', async () => {
  const res = await newClient().get('/jobs');
  assert.ok(res.headers.get('ratelimit-policy') || res.headers.get('ratelimit'), 'RateLimit header present');
});
