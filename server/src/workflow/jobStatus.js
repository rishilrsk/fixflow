// jobStatus.js: the job workflow as a STATE MACHINE (D-004).
//
// A state machine is just: a fixed list of states, plus a fixed list of which
// state may follow which. Anything not listed is impossible, so nobody can jump
// a job from "Received" straight to "Delivered" (T-10).
//
// This file is plain data and one function: no database, no Express. The
// service enforces it; the API sends the allowed next steps to the React app,
// so the rules exist in exactly one place.

export const JOB_STATUSES = Object.freeze([
  'RECEIVED',
  'DIAGNOSING',
  'AWAITING_APPROVAL',
  'IN_REPAIR',
  'WAITING_FOR_PARTS',
  'READY_FOR_PICKUP',
  'RETURN_UNREPAIRED',
  'DELIVERED',
  'CANCELLED',
]);

// from → the statuses it may move to. An empty list = final.
const TRANSITIONS = Object.freeze({
  RECEIVED: ['DIAGNOSING', 'CANCELLED'],
  DIAGNOSING: ['AWAITING_APPROVAL', 'CANCELLED'],
  AWAITING_APPROVAL: ['IN_REPAIR', 'RETURN_UNREPAIRED', 'CANCELLED'], // approved / declined
  IN_REPAIR: ['WAITING_FOR_PARTS', 'READY_FOR_PICKUP', 'CANCELLED'],
  WAITING_FOR_PARTS: ['IN_REPAIR', 'CANCELLED'], // parts arrived
  READY_FOR_PICKUP: ['DELIVERED', 'IN_REPAIR', 'CANCELLED'], // fault came back before pickup
  RETURN_UNREPAIRED: ['DELIVERED'], // declined repair, device handed back
  DELIVERED: [],
  CANCELLED: [],
});

// Moves that close a job without a repair must say why.
export const NOTE_REQUIRED = Object.freeze(['CANCELLED', 'RETURN_UNREPAIRED']);

// The three tabs of the jobs list.
export const STATUS_GROUPS = Object.freeze({
  active: ['RECEIVED', 'DIAGNOSING', 'AWAITING_APPROVAL', 'IN_REPAIR', 'WAITING_FOR_PARTS'],
  ready: ['READY_FOR_PICKUP', 'RETURN_UNREPAIRED'], // both wait for the customer to collect
  closed: ['DELIVERED', 'CANCELLED'],
});

export function canTransition(from, to) {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

// What the React app needs to draw the buttons for a job.
export function nextStatuses(from) {
  return (TRANSITIONS[from] ?? []).map((status) => ({ status, noteRequired: NOTE_REQUIRED.includes(status) }));
}
