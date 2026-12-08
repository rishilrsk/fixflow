// AssigneeCard: who is working on this job.
//
//   Owner      → a dropdown of the shop's active staff (or "Unassigned").
//   Technician → the assignee's name, plus "Assign to me" if nobody has it yet.
//
// The server enforces the same rules (D-131); this only decides what to show.

import { useState } from 'react';

import { useAuth } from '../../hooks/useAuth.js';
import { useApi } from '../../hooks/useApi.js';
import { assignJobRequest } from '../../api/jobs.js';
import { toApiError } from '../../api/client.js';
import { Button } from '../ui/Button.jsx';
import { Alert } from '../ui/Alert.jsx';

export function AssigneeCard({ job, onChanged }) {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function assign(userId) {
    setSaving(true);
    setError('');
    try {
      onChanged(await assignJobRequest(job._id, userId)); // page shows the job the server sent back
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-xl bg-white p-6 ring-1 ring-ink-200">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-500">Assigned to</h2>
      {error && (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      )}
      {user.role === 'owner' ? (
        <OwnerPicker job={job} saving={saving} onPick={assign} />
      ) : (
        <>
          <p className="mt-1 font-semibold">{job.assignedTo?.name ?? 'Nobody yet'}</p>
          {!job.assignedTo && (
            <Button variant="outline" className="mt-4 w-full" loading={saving} onClick={() => assign(user._id)}>
              Assign to me
            </Button>
          )}
        </>
      )}
    </section>
  );
}

function OwnerPicker({ job, saving, onPick }) {
  // Its own small request, made only for owners (technicians may not list staff).
  const { data, error } = useApi('/staff');
  const current = job.assignedTo?._id ?? '';

  if (error) return <p className="mt-1 text-sm text-red-700">Couldn't load your staff list.</p>;

  // Active staff, plus the current assignee even if they've since been
  // deactivated, so the dropdown still shows the truth.
  const options = (data?.staff ?? []).filter((member) => member.isActive || member._id === current);

  return (
    <>
      <label htmlFor="assignee" className="sr-only">
        Assigned to
      </label>
      <select
        id="assignee"
        value={current}
        disabled={!data || saving}
        onChange={(event) => onPick(event.target.value || null)} // "" = Unassigned → null
        className="mt-2 block w-full rounded-lg bg-white px-3 py-2.5 text-sm ring-1 ring-inset ring-ink-300 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60"
      >
        <option value="">Unassigned</option>
        {/* Before the list arrives, still show the current name rather than "Unassigned". */}
        {!data && job.assignedTo && <option value={current}>{job.assignedTo.name}</option>}
        {options.map((member) => (
          <option key={member._id} value={member._id}>
            {member.name}
            {member.role === 'owner' ? ' (you)' : ''}
            {member.isActive ? '' : ' (deactivated)'}
          </option>
        ))}
      </select>
    </>
  );
}
