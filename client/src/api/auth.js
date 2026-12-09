// auth.js: one small function per auth endpoint.
// Components call these instead of writing URLs themselves, so if an endpoint
// ever changes, there's exactly one place to update.

import { api } from './client.js';

export async function registerRequest(form) {
  const { data } = await api.post('/auth/register', form);
  return data; // { user, shop }
}

export async function loginRequest(credentials) {
  const { data } = await api.post('/auth/login', credentials);
  return data; // { user, shop }
}

export async function logoutRequest() {
  await api.post('/auth/logout');
}

// "Log out of all devices" (Phase 7): every session of this user ends, this one too.
export async function logoutAllRequest() {
  await api.post('/auth/logout-all');
}

export async function meRequest() {
  const { data } = await api.get('/auth/me');
  return data; // { user, shop }
}

export async function changePasswordRequest(passwords) {
  const { data } = await api.post('/auth/password', passwords);
  return data.user; // mustChangePassword is now false
}
