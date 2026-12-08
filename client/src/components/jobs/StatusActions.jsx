// StatusActions: the "Next step" card on a job page.
//
// It shows ONLY the moves the server says are allowed (nextStatuses), so a
// button for an impossible move can't even appear. The server still checks
// every request: the buttons are convenience, the API is the guard.

import { useState } from 'react';

import { changeStatusRequest } from '../../api/jobs.js';
import { toApiError } from '../../api/client.js';
import { FINAL_STATUSES, actionLabel, statusLabel } from '../../utils/jobStatus.js';
import { checkRupees, parseWhole } from '../../utils/validators.js';
import { formatRupees } from '../../utils/format.js';
import { TextField } from '../ui/TextField.jsx';
import { Button } from '../ui/Button.jsx';
import { Alert } from '../ui/Alert.jsx';

export function StatusActions({ job, nextStatuses, canChangeStatus, billing, onChanged }) {
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');
  // The quote, typed when diagnosis is done (D-141).
  const [price, setPrice] = useState('');
  const [details, setDetails] = useState('');
  const [priceError, setPriceError] = useState('');
  const [formError, setFormError] = useState(null); // { message, stale }
  const [pending, setPending] = useState(null); // the status being saved

  if (nextStatuses.length === 0) {
    return (
      <section className="rounded-xl bg-white p-6 ring-1 ring-ink-200">
        <h2 className="font-semibold">This job is closed</h2>
        <p className="mt-1 text-sm text-ink-500">It's {statusLabel(job.status).toLowerCase()}; no further steps.</p>
      </section>
    );
  }

  // Technicians move only the jobs assigned to them (D-132). The server says
  // whether THIS user may, so we explain instead of showing buttons that would fail.
  if (!canChangeStatus) {
    return (
      <section className="rounded-xl bg-white p-6 ring-1 ring-ink-200">
        <h2 className="font-semibold">Next step</h2>
        <p className="mt-1 text-sm text-ink-500">
          {job.assignedTo
            ? `Only ${job.assignedTo.name} (assigned) or the owner can move this job forward.`
            : 'Assign this job to yourself to start working on it.'}
        </p>
      </section>
    );
  }

  async function move({ status, noteRequired }) {
    if (noteRequired && !note.trim()) {
      setNoteError('Please give a reason');
      return;
    }
    const asksCustomer = status === 'AWAITING_APPROVAL';
    if (asksCustomer) {
      const problem = checkRupees(price, { label: 'Price' });
      if (problem) {
        setPriceError(problem);
        return;
      }
    }
    // Handing over with money still owed is allowed (regulars pay later), but
    // never by accident (D-146).
    const unpaid = status === 'DELIVERED' && billing?.balance > 0 ? ` ${formatRupees(billing.balance)} is still unpaid.` : '';
    if (FINAL_STATUSES.includes(status) && !window.confirm(`${actionLabel(job.status, status)}?${unpaid} This can't be undone.`)) {
      return;
    }

    setPending(status);
    setNoteError('');
    setFormError(null);
    try {
      const estimate = asksCustomer ? { amount: parseWhole(price), details: details.trim() || undefined } : undefined;
      const updated = await changeStatusRequest(job._id, status, note.trim() || undefined, estimate);
      setNote('');
      onChanged(updated); // the page shows the job the server sent back
    } catch (error) {
      const apiError = toApiError(error);
      setNoteError(apiError.fieldErrors.note ?? '');
      setPriceError(apiError.fieldErrors['estimate.amount'] ?? '');
      // 409 = Conflict. This page only offers allowed moves, so a 409 means the
      // job changed since the page loaded (a colleague moved it). 403 = it was
      // reassigned meanwhile. Either way, a refresh shows the truth.
      const stale = apiError.status === 409 || apiError.status === 403;
      setFormError({
        message: stale ? 'This job was updated by someone else since you opened it.' : apiError.message,
        stale,
      });
    } finally {
      setPending(null);
    }
  }

  // The first move is the normal "forward" step; cancelling is always separate.
  const moves = nextStatuses.filter((next) => next.status !== 'CANCELLED');
  const cancel = nextStatuses.find((next) => next.status === 'CANCELLED');
  const quoting = nextStatuses.some((next) => next.status === 'AWAITING_APPROVAL');

  return (
    <section className="space-y-4 rounded-xl bg-white p-6 ring-1 ring-ink-200">
      <h2 className="font-semibold">Next step</h2>

      {formError && (
        <Alert>
          {formError.message}{' '}
          {formError.stale && (
            <button type="button" onClick={() => window.location.reload()} className="font-semibold underline">
              Refresh
            </button>
          )}
        </Alert>
      )}

      {quoting && (
        <div className="grid gap-4 rounded-lg bg-ink-50 p-4 sm:grid-cols-3">
          <TextField
            label="Price to quote (₹)"
            name="price"
            inputMode="numeric"
            placeholder="e.g. 4500"
            value={price}
            onChange={(event) => {
              setPrice(event.target.value);
              setPriceError('');
            }}
            error={priceError}
          />
          <TextField
            label="What we'll do (the customer sees this)"
            name="details"
            maxLength={500}
            placeholder="e.g. Replace screen, 3 months warranty"
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            className="sm:col-span-2"
          />
        </div>
      )}

      <TextField
        label="Note (optional; required to cancel or decline)"
        name="note"
        type="textarea"
        rows={2}
        maxLength={500}
        placeholder="e.g. Ordered a replacement screen from the supplier"
        value={note}
        onChange={(event) => {
          setNote(event.target.value);
          setNoteError('');
        }}
        error={noteError}
      />

      <div className="flex flex-wrap gap-2">
        {moves.map((next, index) => (
          <Button
            key={next.status}
            variant={index === 0 ? 'accent' : 'outline'}
            loading={pending === next.status}
            disabled={pending !== null}
            onClick={() => move(next)}
          >
            {actionLabel(job.status, next.status)}
          </Button>
        ))}
        {cancel && (
          <Button
            variant="danger"
            className="sm:ml-auto"
            loading={pending === 'CANCELLED'}
            disabled={pending !== null}
            onClick={() => move(cancel)}
          >
            Cancel job
          </Button>
        )}
      </div>
    </section>
  );
}
