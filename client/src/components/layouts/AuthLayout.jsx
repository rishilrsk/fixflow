// AuthLayout: the frame around the log-in, sign-up and change-password pages.
//
// Left (desktop) / top (phone): a pegboard with a big yellow repair tag hanging
// on it, which swings once when the page opens, and the three steps of how
// FixFlow works. Right / below: the form.
//
// The sign-up page writes the shop name onto the tag as it's typed. The page
// reaches the tag through the Outlet's `context`: a value a layout hands to
// whichever page it is showing (read there with useOutletContext()).

import { useState } from 'react';
import { Link, Outlet } from 'react-router';
import { Logo } from '../Logo.jsx';
import { HangingTag } from '../HangingTag.jsx';
import { Torch } from '../Torch.jsx';

const STEPS = [
  { title: 'Log the repair', text: 'When a device comes in, note the customer, the device and the fault.' },
  { title: 'Update it as you work', text: 'Checking, waiting for parts, ready: one tap each.' },
  { title: 'The customer follows along', text: 'They open a private link on their phone. No more "is it ready?" calls.' },
];

export function AuthLayout() {
  const [shopName, setShopName] = useState('');

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="pegboard relative isolate flex flex-col overflow-hidden px-6 pt-6 pb-8 text-white sm:px-10 lg:p-12">
        <Torch />
        <Link to="/" aria-label="FixFlow home"><Logo tone="light" /></Link>

        <div className="mt-8 flex items-start gap-6 lg:mt-12 lg:flex-col lg:items-center lg:gap-14">
          {/* An EXAMPLE job, so aria-hidden: screen readers skip it. */}
          <div aria-hidden="true">
            <HangingTag
              size="lg"
              topLine={shopName.trim() || 'Your shop'}
              number="FF-1042"
              title="Samsung Galaxy S21"
              subtitle="Screen cracked"
              badge="Ready for pickup"
            />
          </div>

          <ol className="hidden max-w-sm space-y-6 lg:block">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-tag-400 font-display text-lg font-bold text-ink-900">
                  {index + 1}
                </span>
                <div>
                  <p className="font-display text-xl font-semibold">{step.title}</p>
                  <p className="mt-0.5 text-sm text-ink-200">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-1 max-w-56 font-display text-2xl font-semibold leading-tight sm:max-w-xs sm:text-3xl lg:hidden">
            Every repair in your shop, tracked from counter to pickup.
          </p>
        </div>
      </aside>

      <main className="flex flex-col px-6 py-10 sm:px-12">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center lg:py-10">
          <Outlet context={{ setShopName }} />
        </div>
      </main>
    </div>
  );
}
