// PartsUsedCard: the spare parts used on this job.
//
// Adding a part takes it out of stock on the server (atomically, never below
// zero, D-143); removing it puts it back. The name and cost shown are the
// SNAPSHOT saved on the job, so a later price change doesn't rewrite history.

import { useState } from 'react';

import { useApi } from '../../hooks/useApi.js';
import { addPartToJobRequest, removePartFromJobRequest } from '../../api/jobs.js';
import { toApiError } from '../../api/client.js';
import { parseWhole } from '../../utils/validators.js';
import { formatRupees } from '../../utils/format.js';
import { Button } from '../ui/Button.jsx';
import { Alert } from '../ui/Alert.jsx';

const CLOSED = ['DELIVERED', 'CANCELLED'];

export function PartsUsedCard({ job, canWork, onChanged }) {
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState(null);
  const editable = canWork && !CLOSED.includes(job.status);
  const totalCost = job.partsUsed.reduce((sum, entry) => sum + entry.costPrice * entry.quantity, 0);

  async function remove(entry) {
    if (!window.confirm(`Remove ${entry.quantity} × ${entry.name}? It goes back into stock.`)) return;
    setRemoving(entry._id);
    setError('');
    try {
      onChanged(await removePartFromJobRequest(job._id, entry._id));
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setRemoving(null);
    }
  }

  // Nothing to show and nothing to do: skip the card entirely.
  if (job.partsUsed.length === 0 && !editable) return null;

  return (
    <section className="rounded-xl bg-white p-6 ring-1 ring-ink-200">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-semibold">Parts used</h2>
        {totalCost > 0 && <p className="text-sm text-ink-500">Cost {formatRupees(totalCost)}</p>}
      </div>

      {job.partsUsed.length === 0 ? (
        <p className="mt-1 text-sm text-ink-500">None yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-ink-100">
          {job.partsUsed.map((entry) => (
            <li key={entry._id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="font-medium">
                  {entry.quantity} × {entry.name}
                </p>
                <p className="text-xs text-ink-500">
                  {formatRupees(entry.costPrice)} each · added by {entry.addedBy?.name}
                </p>
              </div>
              {editable && (
                <Button variant="ghost" loading={removing === entry._id} onClick={() => remove(entry)}>
                  Remove
                </Button>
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
      {/* key: reload the stock list after every change, so "in stock" numbers stay true */}
      {editable && <AddPartForm key={job.partsUsed.length} job={job} onChanged={onChanged} />}
    </section>
  );
}

function AddPartForm({ job, onChanged }) {
  const { data, error: loadError } = useApi('/parts');
  const [partId, setPartId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (loadError) return <p className="mt-3 text-sm text-red-700">Couldn't load your parts list.</p>;
  if (data && data.parts.length === 0) {
    return <p className="mt-3 text-sm text-ink-500">Your inventory is empty. The owner adds parts on the Parts page.</p>;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const count = parseWhole(quantity);
    if (!partId) return setError('Choose a part');
    if (!count || count > 100) return setError('Quantity must be between 1 and 100');
    setSaving(true);
    setError('');
    try {
      onChanged(await addPartToJobRequest(job._id, partId, count));
    } catch (err) {
      setError(toApiError(err).message); // e.g. "Only 1 × iPhone 12 screen left in stock"
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-wrap items-end gap-2 border-t border-ink-100 pt-4">
      <div className="min-w-48 flex-1">
        <label htmlFor="part" className="mb-1.5 block text-sm font-medium text-ink-700">
          Add a part
        </label>
        <select
          id="part"
          value={partId}
          disabled={!data}
          onChange={(event) => {
            setPartId(event.target.value);
            setError('');
          }}
          className="block w-full rounded-lg bg-white px-3 py-2.5 text-sm ring-1 ring-inset ring-ink-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">{data ? 'Choose a part…' : 'Loading…'}</option>
          {data?.parts.map((part) => (
            <option key={part._id} value={part._id} disabled={part.stock === 0}>
              {part.name} ({part.stock === 0 ? 'out of stock' : `${part.stock} in stock`})
            </option>
          ))}
        </select>
      </div>
      <div className="w-20">
        <label htmlFor="quantity" className="mb-1.5 block text-sm font-medium text-ink-700">
          Qty
        </label>
        <input
          id="quantity"
          inputMode="numeric"
          value={quantity}
          onChange={(event) => {
            setQuantity(event.target.value);
            setError('');
          }}
          className="block w-full rounded-lg bg-white px-3 py-2.5 text-sm ring-1 ring-inset ring-ink-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>
      <Button type="submit" variant="outline" loading={saving}>
        Add
      </Button>
      {error && (
        <p role="alert" className="w-full text-xs text-red-600">
          {error}
        </p>
      )}
    </form>
  );
}
