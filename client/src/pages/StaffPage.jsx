// StaffPage: /staff (OWNERS ONLY)
// Add technicians, deactivate/reactivate them, and reset a forgotten password.
//
// A technician never sets their first password here: the owner gives them a
// TEMPORARY one in person, and the app makes them choose their own at first
// login (D-127). Accounts are deactivated, never deleted (D-018), so their
// name stays on the job timelines.

import { useState } from 'react';
import { Navigate } from 'react-router';

import { useAuth } from '../hooks/useAuth.js';
import { useApi } from '../hooks/useApi.js';
import { createStaffRequest, resetStaffPasswordRequest, setStaffActiveRequest } from '../api/staff.js';
import { toApiError } from '../api/client.js';
import { checkNewPassword, hasErrors, validateNewStaff } from '../utils/validators.js';
import { formatDate } from '../utils/format.js';
import { PageError, PageLoading } from '../components/ui/PageStatus.jsx';
import { TextField } from '../components/ui/TextField.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Alert } from '../components/ui/Alert.jsx';

export default function StaffPage() {
  const { user } = useAuth();
  // Convenience only: the API refuses technicians anyway (requireRole).
  if (user.role !== 'owner') return <Navigate to="/" replace />;
  return <StaffManager />;
}

function StaffManager() {
  const { data, error, setData } = useApi('/staff');

  if (error) return <PageError error={error} />;
  if (!data) return <PageLoading />;

  // Put a changed or new member into the list without loading it again.
  const upsert = (member) => {
    const exists = data.staff.some((m) => m._id === member._id);
    setData({
      staff: exists ? data.staff.map((m) => (m._id === member._id ? member : m)) : [...data.staff, member],
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold">Staff</h1>
        <p className="mt-1 text-ink-600">
          Technicians see every job, and move forward only the jobs assigned to them.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="h-fit min-w-0 overflow-hidden panel lg:col-span-2">
          <ul className="divide-y divide-ink-100">
            {data.staff.map((member) => (
              <StaffRow key={member._id} member={member} onChanged={upsert} />
            ))}
          </ul>
        </section>

        <AddStaffForm onAdded={upsert} />
      </div>
    </div>
  );
}

function StaffRow({ member, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resetting, setResetting] = useState(false);
  const isOwner = member.role === 'owner';

  async function toggleActive() {
    const verb = member.isActive ? 'Deactivate' : 'Reactivate';
    if (member.isActive && !window.confirm(`${verb} ${member.name}? They'll be logged out at once.`)) return;
    setBusy(true);
    setError('');
    try {
      onChanged(await setStaffActiveRequest(member._id, !member.isActive));
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center gap-3">
        {/* min-w-48: on a phone the buttons wrap onto their own line instead of squeezing the name */}
        <div className="min-w-48 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-bold">
            {member.name}
            <Tag tone={isOwner ? 'dark' : 'plain'}>{isOwner ? 'Owner' : 'Technician'}</Tag>
            {!member.isActive && <Tag tone="red">Deactivated</Tag>}
            {member.isActive && member.mustChangePassword && <Tag tone="amber">Temporary password</Tag>}
          </p>
          <p className="mt-0.5 truncate text-sm text-ink-600">{member.email}</p>
          <p className="text-xs text-ink-500">
            {member.lastLoginAt ? `Last logged in ${formatDate(member.lastLoginAt)}` : 'Has not logged in yet'}
          </p>
        </div>

        {/* The owner's own account can't be changed here (the server refuses it too). */}
        {!isOwner && (
          <div className="flex gap-2">
            {member.isActive && (
              <Button variant="ghost" disabled={busy} onClick={() => setResetting((open) => !open)}>
                Reset password
              </Button>
            )}
            <Button variant={member.isActive ? 'danger' : 'outline'} loading={busy} onClick={toggleActive}>
              {member.isActive ? 'Deactivate' : 'Reactivate'}
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      )}
      {resetting && (
        <ResetPasswordForm
          member={member}
          onDone={(updated) => {
            setResetting(false);
            onChanged(updated);
          }}
        />
      )}
    </li>
  );
}

function ResetPasswordForm({ member, onDone }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const problem = checkNewPassword(password);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    try {
      onDone(await resetStaffPasswordRequest(member._id, password));
    } catch (err) {
      const apiError = toApiError(err);
      setError(apiError.fieldErrors.temporaryPassword ?? apiError.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-wrap items-start gap-2 rounded-md bg-ink-50 p-4">
      <TextField
        label={`New temporary password for ${member.name}`}
        name="temporaryPassword"
        type="password"
        autoComplete="new-password"
        hint="They'll be logged out everywhere and must choose their own at next login."
        placeholder="e.g. welcome-1234"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          setError('');
        }}
        error={error}
        className="min-w-0 flex-1"
        autoFocus
      />
      <Button type="submit" loading={saving} className="mt-[1.85rem] min-h-12">
        Save password
      </Button>
    </form>
  );
}

function AddStaffForm({ onAdded }) {
  const empty = { name: '', email: '', temporaryPassword: '' };
  const [values, setValues] = useState(empty);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [added, setAdded] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setAdded('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateNewStaff(values);
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      const member = await createStaffRequest(values);
      onAdded(member);
      setValues(empty);
      setAdded(`${member.name} can now log in with ${member.email} and the temporary password.`);
    } catch (err) {
      const apiError = toApiError(err);
      // 409 = that email already has an account (in any shop).
      if (apiError.status === 409) setFieldErrors({ email: apiError.message });
      else {
        setFieldErrors(apiError.fieldErrors);
        setFormError(apiError.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="h-fit panel p-5 sm:p-6">
      <h2 className="section-title">Add a technician</h2>
      <p className="mt-1 text-sm text-ink-600">
        Tell them the temporary password in person. They'll choose their own when they first log in.
      </p>
      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <Alert>{formError}</Alert>
        {added && (
          <Alert tone="success">{added}</Alert>
        )}
        <TextField label="Name" name="name" placeholder="e.g. Arun Prakash" value={values.name} onChange={handleChange} error={fieldErrors.name} />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="off"
          placeholder="e.g. arun@ravimobilecare.in"
          hint={fieldErrors.email ? undefined : 'They log in with this.'}
          value={values.email}
          onChange={handleChange}
          error={fieldErrors.email}
        />
        <TextField
          label="Temporary password"
          name="temporaryPassword"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters. Only for their first login."
          placeholder="e.g. welcome-1234"
          value={values.temporaryPassword}
          onChange={handleChange}
          error={fieldErrors.temporaryPassword}
        />
        <Button type="submit" loading={submitting} className="w-full">
          Add technician
        </Button>
      </form>
    </section>
  );
}

const TAG_TONES = {
  plain: 'bg-ink-100 text-ink-700',
  dark: 'bg-ink-900 text-white',
  red: 'bg-red-700 text-white',
  amber: 'bg-tag-300 text-ink-900',
};

function Tag({ tone, children }) {
  return <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${TAG_TONES[tone]}`}>{children}</span>;
}
