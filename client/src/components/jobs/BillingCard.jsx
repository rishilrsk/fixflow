// BillingCard: the money side of a job (D-139, D-144).
//
//   Quote   → what was quoted, and whether the customer approved it
//   Paid    → each payment (cash / UPI / card), who recorded it, when
//   Balance → quote − paid. The SERVER computes all three (`billing`);
//             this card only shows them.
//
// Recording a payment: the owner or the assigned technician (canWork).
// Deleting one (a mistake): the owner only.

import { useState } from 'react';

import { useAuth } from '../../hooks/useAuth.js';
import { addPaymentRequest, deletePaymentRequest } from '../../api/jobs.js';
import { toApiError } from '../../api/client.js';
import { checkRupees, parseWhole } from '../../utils/validators.js';
import { PAYMENT_METHOD_LABELS, formatDateTime, formatRupees } from '../../utils/format.js';
import { TextField } from '../ui/TextField.jsx';
import { Button } from '../ui/Button.jsx';
import { Alert } from '../ui/Alert.jsx';

export function BillingCard({ job, billing, canWork, onChanged }) {
  const { user } = useAuth();
  const [error, setError] = useState('');
  const { estimate } = job;

  async function removePayment(payment) {
    if (!window.confirm(`Delete the ${formatRupees(payment.amount)} payment? Use this only for a mistake.`)) return;
    setError('');
    try {
      onChanged(await deletePaymentRequest(job._id, payment._id));
    } catch (err) {
      setError(toApiError(err).message);
    }
  }

  return (
    <section className="rounded-xl bg-white p-6 ring-1 ring-ink-200">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-500">Money</h2>

      {!estimate ? (
        <p className="mt-1 text-sm text-ink-500">No quote yet. You'll enter one when the diagnosis is done.</p>
      ) : (
        <>
          <div className="mt-1 flex items-baseline justify-between gap-3">
            <p className="text-2xl font-semibold">{formatRupees(estimate.amount)}</p>
            <QuoteState job={job} billing={billing} />
          </div>
          {estimate.details && <p className="mt-1 text-sm text-ink-600">{estimate.details}</p>}
        </>
      )}

      {billing.total !== null && (
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-100 pt-4 text-sm">
          <div>
            <dt className="text-ink-500">Paid</dt>
            <dd className="font-semibold">{formatRupees(billing.paid)}</dd>
          </div>
          <div>
            <dt className="text-ink-500">Balance</dt>
            <dd className={`font-semibold ${billing.balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              {billing.balance > 0 ? formatRupees(billing.balance) : 'Fully paid'}
            </dd>
          </div>
        </dl>
      )}

      {job.payments.length > 0 && (
        <ul className="mt-4 space-y-2 border-t border-ink-100 pt-4">
          {job.payments.map((payment) => (
            <li key={payment._id} className="flex items-start justify-between gap-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium">
                  {formatRupees(payment.amount)} · {PAYMENT_METHOD_LABELS[payment.method]}
                </p>
                <p className="text-xs text-ink-500">
                  {payment.recordedBy?.name} · {formatDateTime(payment.at)}
                </p>
              </div>
              {user.role === 'owner' && (
                <button
                  type="button"
                  onClick={() => removePayment(payment)}
                  className="shrink-0 text-xs font-semibold text-red-700 hover:underline"
                >
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {error && (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      )}

      {/* key: a fresh, empty form after every change to the balance */}
      {canWork && billing.balance > 0 && (
        <PaymentForm key={billing.balance} job={job} balance={billing.balance} onChanged={onChanged} />
      )}
    </section>
  );
}

function QuoteState({ job, billing }) {
  if (billing.total !== null) return <span className="text-xs font-semibold text-emerald-700">Approved</span>;
  if (job.status === 'AWAITING_APPROVAL') return <span className="text-xs font-semibold text-amber-700">Waiting for the customer</span>;
  return <span className="text-xs font-semibold text-ink-500">Not due</span>; // declined or cancelled
}

function PaymentForm({ job, balance, onChanged }) {
  // The full balance is the most common payment, so it's filled in already.
  const [amount, setAmount] = useState(String(balance));
  const [method, setMethod] = useState('cash');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const problem = checkRupees(amount, { label: 'Amount', max: balance });
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError('');
    try {
      onChanged(await addPaymentRequest(job._id, parseWhole(amount), method));
    } catch (err) {
      const apiError = toApiError(err);
      setError(apiError.fieldErrors.amount ?? apiError.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3 border-t border-ink-100 pt-4">
      <TextField
        label="Record a payment (₹)"
        name="amount"
        inputMode="numeric"
        value={amount}
        onChange={(event) => {
          setAmount(event.target.value);
          setError('');
        }}
        error={error}
      />
      <fieldset>
        <legend className="sr-only">Payment method</legend>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
            <label
              key={value}
              className={`cursor-pointer rounded-lg px-3 py-2 text-center text-sm font-medium ring-1 ring-inset has-focus-visible:ring-2 has-focus-visible:ring-brand-500 ${
                method === value ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-700 ring-ink-300 hover:bg-ink-50'
              }`}
            >
              <input
                type="radio"
                name="method"
                value={value}
                checked={method === value}
                onChange={() => setMethod(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <Button type="submit" variant="outline" loading={saving} className="w-full">
        Record payment
      </Button>
    </form>
  );
}
