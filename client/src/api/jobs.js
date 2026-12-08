// jobs.js: the requests that CHANGE or look things up on demand.
// (Plain page loads use the useApi hook with a URL instead.)

import { api } from './client.js';

export async function createJobRequest(job) {
  const { data } = await api.post('/jobs', job);
  return data.job;
}

export async function lookupCustomerRequest(phone) {
  // `params` lets axios encode the value safely (spaces, +, etc.).
  const { data } = await api.get('/customers/lookup', { params: { phone } });
  return data.customer; // null = new customer
}

// estimate = { amount, details } only when asking the customer (→ AWAITING_APPROVAL).
export async function changeStatusRequest(jobId, status, note, estimate) {
  const { data } = await api.patch(`/jobs/${jobId}/status`, { status, note, estimate });
  return data; // { job, nextStatuses, canChangeStatus, billing }
}

// userId = a staff member's id, or null to unassign.
export async function assignJobRequest(jobId, userId) {
  const { data } = await api.patch(`/jobs/${jobId}/assignee`, { userId });
  return data; // { job, nextStatuses, canChangeStatus }
}

// ── Phase 6b: parts and payments. Each returns { job, nextStatuses, canChangeStatus, billing }.
export async function addPartToJobRequest(jobId, partId, quantity) {
  const { data } = await api.post(`/jobs/${jobId}/parts`, { partId, quantity });
  return data;
}

export async function removePartFromJobRequest(jobId, entryId) {
  const { data } = await api.delete(`/jobs/${jobId}/parts/${entryId}`);
  return data;
}

export async function addPaymentRequest(jobId, amount, method) {
  const { data } = await api.post(`/jobs/${jobId}/payments`, { amount, method });
  return data;
}

export async function deletePaymentRequest(jobId, paymentId) {
  const { data } = await api.delete(`/jobs/${jobId}/payments/${paymentId}`);
  return data;
}

// The CUSTOMER's answer from the public tracking page (no login).
export async function decideEstimateRequest(token, decision) {
  const { data } = await api.post(`/track/${token}/decision`, { decision });
  return data; // the updated tracking view
}
