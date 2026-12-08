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
      <section className="panel p-5 sm:p-6">
        <h2 className="section-title">This job is closed</h2>
        <p className="mt-1 text-sm text-ink-600">It's {statusLabel(job.status).toLowerCase()}. There's nothing left to do.</p>
      </section>
    );
  }

  // Technicians move only the jobs assigned to them (D-132). The server says
  // whether THIS user may, so we explain instead of showing buttons that would fail.
  if (!canChangeStatus) {
    return (
      <section className="panel p-5 sm:p-6">
        <h2 className="section-title">Next step</h2>
        <p className="mt-1 text-sm text-ink-600">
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
  // Handing the device over while money is still owed is allowed (D-146), but
  // worth seeing BEFORE pressing the button, not only in the confirm pop-up.
  const owedAtHandover = moves.some((next) => next.status === 'DELIVERED') && billing?.balance > 0;
  const cancel = nextStatuses.find((next) => next.status === 'CANCELLED');
  const quoting = nextStatuses.some((next) => next.status === 'AWAITING_APPROVAL');

  return (
    <section className="panel space-y-5 border-t-4 border-t-brand-600 p-5 sm:p-6">
      <div>
        <h2 className="section-title">Next step</h2>
        <p className="mt-0.5 text-sm text-ink-600">Pick what just happened. The customer's tracking page updates straight away.</p>
      </div>

      {formError && (
        <Alert>
          {formError.message}{' '}
          {formError.stale && (
            <button type="button" onClick={() => window.location.reload()} className="font-bold underline">
              Refresh
            </button>
          )}
        </Alert>
      )}

      {owedAtHandover && (
        <Alert tone="warning" title={`${formatRupees(billing.balance)} is still unpaid`}>
          Record the payment in the Money box before you hand the device over.
        </Alert>
      )}

      {quoting && (
        <div className="grid gap-4 rounded-md bg-tag-100 p-4 sm:grid-cols-3">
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
        label="Note (needed only to cancel or decline)"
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
            variant={index === 0 ? 'primary' : 'outline'}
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
