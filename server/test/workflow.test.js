// UNIT tests: the job state machine on its own. No database, no server:
// just "given this input, is the answer right?".

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { JOB_STATUSES, canTransition, nextStatuses } from '../src/workflow/jobStatus.js';

test('the normal repair path is allowed step by step', () => {
  const path = ['RECEIVED', 'DIAGNOSING', 'AWAITING_APPROVAL', 'IN_REPAIR', 'READY_FOR_PICKUP', 'DELIVERED'];
  for (let i = 0; i < path.length - 1; i += 1) {
    assert.equal(canTransition(path[i], path[i + 1]), true, `${path[i]} → ${path[i + 1]}`);
  }
});

test('skipping steps is refused', () => {
  assert.equal(canTransition('RECEIVED', 'DELIVERED'), false);
  assert.equal(canTransition('DIAGNOSING', 'IN_REPAIR'), false); // no repair without an approved price
});

test('delivered and cancelled are final', () => {
  for (const status of JOB_STATUSES) {
    assert.equal(canTransition('DELIVERED', status), false);
    assert.equal(canTransition('CANCELLED', status), false);
  }
});

test('unknown statuses are never allowed', () => {
  assert.equal(canTransition('MADE_UP', 'DELIVERED'), false);
  assert.deepEqual(nextStatuses('MADE_UP'), []);
});

test('closing without a repair needs a note', () => {
  const next = nextStatuses('AWAITING_APPROVAL');
  assert.equal(next.find((n) => n.status === 'CANCELLED').noteRequired, true);
  assert.equal(next.find((n) => n.status === 'IN_REPAIR').noteRequired, false);
});
