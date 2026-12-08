// PartsPage: /parts, the spare-parts inventory.
//
// Everyone sees the stock (technicians need to know what's on the shelf).
// Only the owner adds parts, edits them and adds stock (D-143); the server
// refuses technicians anyway (requireRole). Stock goes DOWN only when a part
// is used on a job.

import { useState } from 'react';

import { useAuth } from '../hooks/useAuth.js';
import { useApi } from '../hooks/useApi.js';
import { createPartRequest, restockPartRequest, updatePartRequest } from '../api/parts.js';
import { toApiError } from '../api/client.js';
import { hasErrors, parseWhole, validatePart } from '../utils/validators.js';
import { formatRupees } from '../utils/format.js';
import { PageError, PageLoading } from '../components/ui/PageStatus.jsx';
import { TextField } from '../components/ui/TextField.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Alert } from '../components/ui/Alert.jsx';

export default function PartsPage() {
  const { user } = useAuth();
  const isOwner = user.role === 'owner';
  const { data, error, setData } = useApi('/parts');

  if (error) return <PageError error={error} />;
  if (!data) return <PageLoading />;

  // Put a changed or new part into the list, keeping it A–Z, without reloading.
  const upsert = (part) => {
    const others = data.parts.filter((p) => p._id !== part._id);
    setData({ parts: [...others, part].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })) });
  };
  const lowCount = data.parts.filter((part) => part.stock <= part.lowStockAt).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Parts</h1>
        <p className="mt-1 text-sm text-ink-500">
          {data.parts.length === 0
            ? 'No parts yet.'
            : `${data.parts.length} parts${lowCount > 0 ? ` · ${lowCount} running low` : ''}`}
          {!isOwner && ' Only the owner can add or restock parts.'}
        </p>
      </div>

      <div className={`grid gap-6 ${isOwner ? 'lg:grid-cols-3' : ''}`}>
        <section className="h-fit min-w-0 overflow-hidden rounded-xl bg-white ring-1 ring-ink-200 lg:col-span-2">
          {data.parts.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm text-ink-500">
              {isOwner ? 'Add the spare parts you keep on the shelf.' : 'The owner hasn’t added any parts yet.'}
            </p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {data.parts.map((part) => (
                <PartRow key={part._id} part={part} isOwner={isOwner} onChanged={upsert} />
              ))}
            </ul>
          )}
        </section>

        {isOwner && <AddPartForm onAdded={upsert} />}
      </div>
    </div>
  );
}

function PartRow({ part, isOwner, onChanged }) {
  const [mode, setMode] = useState(null); // null | 'restock' | 'edit'
  const low = part.stock <= part.lowStockAt;

  return (
    <li className="px-4 py-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-48 flex-1">
          <p className="text-sm font-semibold">{part.name}</p>
          <p className="mt-0.5 text-xs text-ink-500">Cost {formatRupees(part.costPrice)} each</p>
        </div>
        <p className={`text-sm font-semibold ${part.stock === 0 ? 'text-red-700' : low ? 'text-amber-700' : ''}`}>
          {part.stock} in stock
          {low && (
            <span className="ml-2 rounded-md bg-amber-50 px-1.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
              {part.stock === 0 ? 'Out' : 'Low'}
            </span>
          )}
        </p>
        {isOwner && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setMode(mode === 'restock' ? null : 'restock')}>
              Add stock
            </Button>
            <Button variant="ghost" onClick={() => setMode(mode === 'edit' ? null : 'edit')}>
              Edit
            </Button>
          </div>
        )}
      </div>

      {mode === 'restock' && (
        <RestockForm
          part={part}
          onDone={(updated) => {
            setMode(null);
            onChanged(updated);
          }}
        />
      )}
      {mode === 'edit' && (
        <EditPartForm
          part={part}
          onDone={(updated) => {
            setMode(null);
            onChanged(updated);
          }}
        />
      )}
    </li>
  );
}

function RestockForm({ part, onDone }) {
  const [quantity, setQuantity] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const count = parseWhole(quantity);
    if (!count) return setError('Enter how many arrived');
    setSaving(true);
    try {
      onDone(await restockPartRequest(part._id, count));
    } catch (err) {
      setError(toApiError(err).fieldErrors.quantity ?? toApiError(err).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-wrap items-start gap-2 rounded-lg bg-ink-50 p-4">
      <TextField
        label={`How many ${part.name} arrived?`}
        name="quantity"
        inputMode="numeric"
        value={quantity}
        onChange={(event) => {
          setQuantity(event.target.value);
          setError('');
        }}
        error={error}
        className="min-w-0 flex-1"
        autoFocus
      />
      <Button type="submit" loading={saving} className="mt-7">
        Add
      </Button>
    </form>
  );
}

function EditPartForm({ part, onDone }) {
  const [values, setValues] = useState({
    name: part.name,
    costPrice: String(part.costPrice),
    lowStockAt: String(part.lowStockAt),
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validatePart(values);
    if (hasErrors(errors)) return setFieldErrors(errors);
    setSaving(true);
    setFormError('');
    try {
      onDone(
        await updatePartRequest(part._id, {
          name: values.name.trim(),
          costPrice: parseWhole(values.costPrice),
          lowStockAt: parseWhole(values.lowStockAt),
        })
      );
    } catch (err) {
      const apiError = toApiError(err);
      if (apiError.status === 409) setFieldErrors({ name: apiError.message });
      else {
        setFieldErrors(apiError.fieldErrors);
        setFormError(apiError.message);
      }
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 grid gap-3 rounded-lg bg-ink-50 p-4 sm:grid-cols-3">
      {formError && (
        <div className="sm:col-span-3">
          <Alert>{formError}</Alert>
        </div>
      )}
      <TextField label="Name" name="name" value={values.name} onChange={handleChange} error={fieldErrors.name} />
      <TextField
        label="Cost price (₹)"
        name="costPrice"
        inputMode="numeric"
        value={values.costPrice}
        onChange={handleChange}
        error={fieldErrors.costPrice}
      />
      <TextField
        label="Low stock at"
        name="lowStockAt"
        inputMode="numeric"
        value={values.lowStockAt}
        onChange={handleChange}
        error={fieldErrors.lowStockAt}
      />
      <Button type="submit" loading={saving} className="sm:col-span-3 sm:justify-self-start">
        Save changes
      </Button>
    </form>
  );
}

function AddPartForm({ onAdded }) {
  const empty = { name: '', costPrice: '', stock: '0', lowStockAt: '2' };
  const [values, setValues] = useState(empty);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validatePart(values);
    if (hasErrors(errors)) return setFieldErrors(errors);
    setSubmitting(true);
    setFormError('');
    try {
      onAdded(
        await createPartRequest({
          name: values.name.trim(),
          costPrice: parseWhole(values.costPrice),
          stock: parseWhole(values.stock),
          lowStockAt: parseWhole(values.lowStockAt),
        })
      );
      setValues(empty);
    } catch (err) {
      const apiError = toApiError(err);
      if (apiError.status === 409) setFieldErrors({ name: apiError.message });
      else {
        setFieldErrors(apiError.fieldErrors);
        setFormError(apiError.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="h-fit rounded-xl bg-white p-6 ring-1 ring-ink-200">
      <h2 className="font-semibold">Add a part</h2>
      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <Alert>{formError}</Alert>
        <TextField
          label="Name"
          name="name"
          placeholder="e.g. iPhone 12 screen"
          value={values.name}
          onChange={handleChange}
          error={fieldErrors.name}
        />
        <TextField
          label="Cost price (₹ each)"
          name="costPrice"
          inputMode="numeric"
          hint="What you pay the supplier"
          value={values.costPrice}
          onChange={handleChange}
          error={fieldErrors.costPrice}
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="In stock now"
            name="stock"
            inputMode="numeric"
            value={values.stock}
            onChange={handleChange}
            error={fieldErrors.stock}
          />
          <TextField
            label="Low stock at"
            name="lowStockAt"
            inputMode="numeric"
            value={values.lowStockAt}
            onChange={handleChange}
            error={fieldErrors.lowStockAt}
          />
        </div>
        <Button type="submit" loading={submitting} className="w-full">
          Add part
        </Button>
      </form>
    </section>
  );
}
