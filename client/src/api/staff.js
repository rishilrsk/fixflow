// staff.js: the owner's staff-management requests (all owner-only on the server).

import { api } from './client.js';

export async function createStaffRequest(member) {
  const { data } = await api.post('/staff', member);
  return data.user;
}

export async function setStaffActiveRequest(userId, isActive) {
  const { data } = await api.patch(`/staff/${userId}`, { isActive });
  return data.user;
}

export async function resetStaffPasswordRequest(userId, temporaryPassword) {
  const { data } = await api.post(`/staff/${userId}/reset-password`, { temporaryPassword });
  return data.user;
}
