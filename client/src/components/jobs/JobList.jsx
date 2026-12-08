// JobList: the list of job rows used on the dashboard, the jobs page and the customer page.
// Each row is a link to the job. `showCustomer={false}` hides the customer
// (pointless on the customer's own page).
//
// Row layout: the job number as a yellow tag, then the device in bold (the thing
// on the bench), then who it belongs to and what's wrong. Status on the right,
// or under the text on a phone (so names aren't cut short).

import { Link } from 'react-router';
import { StatusBadge } from './StatusBadge.jsx';
import { JobTag } from './JobTag.jsx';
import { deviceName, formatDate } from '../../utils/format.js';

export function JobList({ jobs, showCustomer = true }) {
  return (
    <ul className="divide-y divide-ink-100">
      {jobs.map((job) => (
        <li key={job._id}>
          <Link
            to={`/jobs/${job._id}`}
            className="flex items-start gap-3 px-4 py-4 transition-colors hover:bg-tag-100/60 focus-visible:bg-tag-100/60 sm:gap-4 sm:px-5"
          >
            <JobTag number={job.jobNumber} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{deviceName(job.device)}</p>
              <p className="mt-0.5 truncate text-sm text-ink-600">
                {showCustomer && job.customer && <span className="text-ink-900">{job.customer.name}: </span>}
                {job.problem}
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500 sm:hidden">
                <StatusBadge status={job.status} />
                {formatDate(job.createdAt)}
              </p>
            </div>
            <div className="hidden shrink-0 flex-col items-end gap-1.5 sm:flex">
              <StatusBadge status={job.status} />
              <span className="text-xs text-ink-500">
                {formatDate(job.createdAt)}
                {job.assignedTo && <span className="hidden sm:inline">, {job.assignedTo.name}</span>}
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
