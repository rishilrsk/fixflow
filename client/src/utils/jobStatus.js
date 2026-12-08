// jobStatus.js: how each status LOOKS and what its buttons SAY.
//
// The RULES (which move is allowed) live only on the server
// (server/src/workflow/jobStatus.js). The API sends each job's allowed next
// steps, so this file holds words and colours, never rules.

export const STATUS = {
  // Colour families: blue = just in / checking, amber = waiting on someone,
  // teal = being worked on, green = ready, rose = going back unrepaired.
  RECEIVED: { label: 'Received', className: 'bg-sky-50 text-sky-800 ring-sky-200' },
  DIAGNOSING: { label: 'Diagnosing', className: 'bg-indigo-50 text-indigo-800 ring-indigo-200' },
  AWAITING_APPROVAL: { label: 'Awaiting approval', className: 'bg-amber-50 text-amber-900 ring-amber-300' },
  IN_REPAIR: { label: 'In repair', className: 'bg-brand-50 text-brand-700 ring-brand-100' },
  WAITING_FOR_PARTS: { label: 'Waiting for parts', className: 'bg-amber-50 text-amber-900 ring-amber-300' },
  READY_FOR_PICKUP: { label: 'Ready for pickup', className: 'bg-emerald-50 text-emerald-800 ring-emerald-300' },
  RETURN_UNREPAIRED: { label: 'Return unrepaired', className: 'bg-rose-50 text-rose-800 ring-rose-200' },
  DELIVERED: { label: 'Delivered', className: 'bg-ink-100 text-ink-700 ring-ink-200' },
  CANCELLED: { label: 'Cancelled', className: 'bg-ink-100 text-ink-500 ring-ink-200 line-through' },
};

export const statusLabel = (status) => STATUS[status]?.label ?? status;

// Button text for a move, keyed "FROM>TO": the same target can mean different
// things ("Parts arrived" vs "Customer approved" both lead to IN_REPAIR).
const ACTIONS = {
  'RECEIVED>DIAGNOSING': 'Start diagnosis',
  'DIAGNOSING>AWAITING_APPROVAL': 'Diagnosis done: ask customer',
  'AWAITING_APPROVAL>IN_REPAIR': 'Customer approved',
  'AWAITING_APPROVAL>RETURN_UNREPAIRED': 'Customer declined',
  'IN_REPAIR>READY_FOR_PICKUP': 'Repair done: ready for pickup',
  'IN_REPAIR>WAITING_FOR_PARTS': 'Waiting for parts',
  'WAITING_FOR_PARTS>IN_REPAIR': 'Parts arrived',
  'READY_FOR_PICKUP>DELIVERED': 'Handed to customer',
  'READY_FOR_PICKUP>IN_REPAIR': 'Fault came back',
  'RETURN_UNREPAIRED>DELIVERED': 'Handed back to customer',
};

export function actionLabel(from, to) {
  if (to === 'CANCELLED') return 'Cancel job';
  return ACTIONS[`${from}>${to}`] ?? statusLabel(to);
}

// Moves that can't be undone get a "Are you sure?" first.
export const FINAL_STATUSES = ['DELIVERED', 'CANCELLED'];

// The jobs list tabs. Values match the API's ?view=
export const TABS = [
  { view: 'active', label: 'Active' },
  { view: 'ready', label: 'Ready' },
  { view: 'closed', label: 'Closed' },
  { view: 'mine', label: 'Mine' }, // my open jobs (assigned to me)
];

// ── Customer-facing wording (public tracking page) ──────────────────
// Customers don't know shop jargon, so each status gets a plain sentence.
export const CUSTOMER_TEXT = {
  RECEIVED: "We've received your device.",
  DIAGNOSING: 'A technician is checking what needs fixing.',
  AWAITING_APPROVAL: 'Your repair price is ready. Tell the shop below whether to go ahead.',
  IN_REPAIR: 'Your device is being repaired.',
  WAITING_FOR_PARTS: "We're waiting for a part to arrive.",
  READY_FOR_PICKUP: 'Your device is ready! You can collect it from the shop.',
  RETURN_UNREPAIRED: 'Your device was not repaired and is ready to collect.',
  DELIVERED: 'Collected. Thank you!',
  CANCELLED: 'This repair was cancelled.',
};

// The tracking page's history, in the customer's words (not shop words like
// "Diagnosing" or "Return unrepaired").
export const CUSTOMER_STEP = {
  RECEIVED: 'Device received',
  DIAGNOSING: 'Checking what needs fixing',
  AWAITING_APPROVAL: 'Price sent to you',
  IN_REPAIR: 'Repair started',
  WAITING_FOR_PARTS: 'Waiting for a part',
  READY_FOR_PICKUP: 'Ready to collect',
  RETURN_UNREPAIRED: 'Not repaired, ready to collect',
  DELIVERED: 'Collected',
  CANCELLED: 'Cancelled',
};

// The simple progress bar on the tracking page: 5 steps the customer understands.
export const PROGRESS_STEPS = ['Received', 'Checking', 'Repairing', 'Ready', 'Collected'];
export const PROGRESS_INDEX = {
  RECEIVED: 0,
  DIAGNOSING: 1,
  AWAITING_APPROVAL: 1,
  IN_REPAIR: 2,
  WAITING_FOR_PARTS: 2,
  READY_FOR_PICKUP: 3,
  RETURN_UNREPAIRED: 3,
  DELIVERED: 4,
  // CANCELLED: no progress bar
};
