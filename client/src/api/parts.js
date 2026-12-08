// parts.js: the inventory. Listing is open to all staff; changes are owner-only.

import { api } from './client.js';

export async function createPartRequest(part) {
  const { data } = await api.post('/parts', part);
  return data.part;
}

export async function updatePartRequest(partId, fields) {
  const { data } = await api.patch(`/parts/${partId}`, fields);
  return data.part;
}

export async function restockPartRequest(partId, quantity) {
  const { data } = await api.post(`/parts/${partId}/restock`, { quantity });
  return data.part;
}
