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

export async function changeStatusRequest(jobId, status, note) {
  const { data } = await api.patch(`/jobs/${jobId}/status`, { status, note });
  return data; // { job, nextStatuses }
}

// userId = a staff member's id, or null to unassign.
export async function assignJobRequest(jobId, userId) {
  const { data } = await api.patch(`/jobs/${jobId}/assignee`, { userId });
  return data; // { job, nextStatuses, canChangeStatus }
}
