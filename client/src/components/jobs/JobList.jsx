// JobList: the list of job rows used on the dashboard, the jobs page and the customer page.
// Each row is a link to the job. `showCustomer={false}` hides the customer
// (pointless on the customer's own page).

import { Link } from 'react-router';
import { StatusBadge } from './StatusBadge.jsx';
import { deviceName, formatDate } from '../../utils/format.js';

export function JobList({ jobs, showCustomer = true }) {
  return (
    <ul className="divide-y divide-ink-100">
      {jobs.map((job) => (
        <li key={job._id}>
          <Link
            to={`/jobs/${job._id}`}
            className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-ink-50 sm:px-6"
          >
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm">
                <span className="font-mono font-semibold">{job.jobNumber}</span>
                <span className="truncate text-ink-600">{deviceName(job.device)}</span>
              </p>
              <p className="mt-0.5 truncate text-xs text-ink-500">
                {showCustomer && job.customer ? `${job.customer.name} · ` : ''}
                {job.problem}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <StatusBadge status={job.status} />
              <span className="text-xs text-ink-500">
                {job.assignedTo ? `${job.assignedTo.name} · ` : ''}
                {formatDate(job.createdAt)}
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
