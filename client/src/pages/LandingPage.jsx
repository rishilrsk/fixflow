// LandingPage: what a visitor who isn't logged in sees at "/". It explains, in
// plain words for people who aren't "computer people", what FixFlow is, how a
// repair moves through it, who uses it, and answers the usual worries.
//
// Movement (each one has a job, and none plays if the visitor's device asks for
// reduced motion):
//   - three job tags drop onto a hook rail when the page opens, and swing again
//     when you point at or tap them (HangingTag `interactive`);
//   - in "How it works", a phone shows the customer's view and changes as you
//     scroll through the steps (IntersectionObserver, below);
//   - the questions open and close smoothly (the `faq` styles in index.css).
//
// No invented numbers, reviews or customer logos: only true statements.

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { Logo } from '../components/Logo.jsx';
import { HangingTag } from '../components/HangingTag.jsx';
import { PhoneScreen } from '../components/landing/PhoneScreen.jsx';
import { Torch } from '../components/Torch.jsx';

const STEPS = [
  {
    title: 'A customer hands over their phone',
    text: 'Type their phone number, the device and what’s wrong. FixFlow gives the repair a number, like FF-1042, and prints a slip with a QR code for the customer to keep.',
  },
  {
    title: 'They approve the price on their phone',
    text: 'When you know what the repair costs, enter the price. The customer sees it on their tracking link and taps “Yes, repair it” or “No, thanks”. No phone tag.',
  },
  {
    title: 'You update it as you work',
    text: 'Repair started, waiting for a part, ready: one tap each. Everyone in the shop sees the same list, and the customer’s page changes straight away.',
  },
  {
    title: 'They collect it and pay',
    text: 'Record cash, UPI or card. FixFlow keeps track of what’s been paid and what’s still owed, so nothing is forgotten at the counter.',
  },
];

const PEOPLE = [
  {
    who: 'The shop owner',
    points: [
      'Sets up the shop and adds their technicians',
      'Sees every repair, and who is working on it',
      'Keeps the parts shelf and the money in order',
    ],
  },
  {
    who: 'Technicians',
    points: [
      'Log in on their own phone or the shop computer',
      'See the jobs given to them in a “Mine” list',
      'Move a repair along with one tap',
    ],
  },
  {
    who: 'Your customers',
    points: [
      'Get a link by WhatsApp or scan the QR on their slip',
      'See where their device is, in plain words',
      'Approve the price and know what to pay at pickup',
    ],
  },
];

const QUESTIONS = [
  {
    q: 'Do my customers need to install an app?',
    a: 'No. They open a normal web link, from WhatsApp or by scanning the QR code on their slip. It works on any phone with a browser, and they don’t need an account.',
  },
  {
    q: 'I’m not good with computers. Is it hard to use?',
    a: 'It’s built for the counter, not for an office. Every box shows an example of what to type, the next step is always one button, and the words are the ones you already use in the shop.',
  },
  {
    q: 'Does it work on my phone?',
    a: 'Yes. FixFlow works on phones, tablets and computers. There’s nothing to download: open the website and log in.',
  },
  {
    q: 'What does it cost?',
    a: 'Nothing. FixFlow is free to use.',
  },
  {
    q: 'Can my technicians use it too?',
    a: 'Yes. As the owner you add each technician with a temporary password. They choose their own the first time they log in, and they can only move the repairs given to them.',
  },
  {
    q: 'Is my customers’ information safe?',
    a: 'Each shop sees only its own repairs and customers. A customer’s tracking page shows the repair’s progress and price, never their phone number or your notes. Anyone the customer forwards the link to can see that one repair’s progress, so tell customers to keep it to themselves.',
  },
];

export default function LandingPage() {
  return (
    <div className="bg-ink-50">
      <Hero />
      <HowItWorks />
      <People />
      <Questions />
      <FinalCall />
      <Footer />
    </div>
  );
}

// ── 6. Footer ────────────────────────────────────────────────────────────
// The footer is the shop's tool wall at night: moving the cursor over it shines
// a torch (components/Torch.jsx). The two profile links hang from their hole
// like little tags and sway when you point at them.
const PROFILES = [
  { label: 'GitHub', href: 'https://github.com/rishilrsk', icon: GitHubIcon },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rishisivakesh/', icon: LinkedInIcon },
];

function Footer() {
  return (
    <footer className="pegboard relative isolate overflow-hidden border-t-4 border-ink-700 text-ink-200">
      <Torch />
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <Logo tone="light" />
          <p className="mt-4 max-w-sm">A simple repair tracker for phone and laptop repair shops.</p>
          <nav className="mt-6 flex gap-6 font-bold" aria-label="Account">
            <Link to="/login" className="text-white underline-offset-4 hover:underline">
              Log in
            </Link>
            <Link to="/register" className="text-tag-300 underline-offset-4 hover:underline">
              Set up your shop
            </Link>
          </nav>
        </div>

        <div>
          <p className="text-sm text-ink-300">Built by Rishi</p>
          <ul className="mt-3 flex gap-3">
            {PROFILES.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noopener noreferrer" className="profile-tag job-tag h-10 gap-2 text-lg">
                  <Icon className="size-5" />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

function GitHubIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

function LinkedInIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.6c0-1.34-.02-3.06-1.86-3.06-1.87 0-2.15 1.46-2.15 2.96V21H9z" />
    </svg>
  );
}

function SetUpButton({ className = '' }) {
  return (
    <Link
      to="/register"
      className={`inline-flex min-h-12 items-center justify-center rounded-md bg-tag-400 px-6 font-bold text-ink-900 shadow-[inset_0_-3px_0_var(--color-tag-600)] transition-[background-color,transform] duration-150 hover:bg-tag-300 active:translate-y-px ${className}`}
    >
      Set up your shop
    </Link>
  );
}

// ── 1. The first screen ──────────────────────────────────────────────────
function Hero() {
  return (
    <section className="pegboard relative isolate overflow-hidden text-white">
      <Torch />
      <header className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-5 sm:px-8">
        <Logo tone="light" />
        <nav className="ml-auto flex items-center gap-1 sm:gap-2" aria-label="Main">
          <a href="#how" className="hidden rounded-md px-3 py-2 text-sm font-bold text-ink-200 hover:text-white md:block">
            How it works
          </a>
          <a href="#questions" className="hidden rounded-md px-3 py-2 text-sm font-bold text-ink-200 hover:text-white md:block">
            Questions
          </a>
          <Link to="/login" className="rounded-md px-3 py-2 text-sm font-bold text-white hover:bg-white/10">
            Log in
          </Link>
        </nav>
      </header>

      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-8 pb-16 sm:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:pt-14 lg:pb-24">
        <div>
          <h1 className="max-w-2xl text-5xl leading-[0.95] font-bold sm:text-6xl lg:text-7xl">
            Every repair in your shop, tagged and tracked.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-ink-200">
            FixFlow is a simple app for phone and laptop repair shops. Write each repair down once, update it with a
            tap, and your customers check its progress on their own phone, without calling to ask “is it ready?”.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <SetUpButton />
            <a
              href="#how"
              className="inline-flex min-h-12 items-center rounded-md px-5 font-bold text-white ring-1 ring-inset ring-white/40 transition-colors hover:bg-white/10"
            >
              See how it works
            </a>
          </div>
          <p className="mt-5 text-sm text-ink-300">Free to use. Works on any phone or computer. Nothing to install.</p>
        </div>

        {/* The rail on the shop wall, with three repairs hanging on it. */}
        <div className="relative mx-auto w-full max-w-md">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-2 rounded-full bg-ink-300 shadow-[0_3px_0_rgb(0_0_0/0.35)]" />
          <div className="flex justify-around">
            <HangingTag
              entrance="hang"
              delay={200}
              interactive
              topLine="Ravi Kumar"
              number="FF-1041"
              title="iPhone 12"
              badge="Ready to collect"
            />
            <HangingTag
              entrance="hang"
              delay={450}
              interactive
              topLine="Priya Sharma"
              number="FF-1042"
              title="Redmi Note 12"
              badge="Repair started"
              className="mt-6"
            />
            <HangingTag
              entrance="hang"
              delay={700}
              interactive
              topLine="Arun P."
              number="FF-1043"
              title="Dell Inspiron 15"
              badge="Waiting for a part"
              className="hidden sm:block"
            />
          </div>
          <p className="mt-6 text-center text-xs text-ink-300">Example repairs. Tap a tag.</p>
        </div>
      </div>
    </section>
  );
}

// ── 2. How a repair moves through FixFlow ────────────────────────────────
// On wide screens the phone stays in place (sticky) while the steps scroll past;
// whichever step is in the middle of the screen is "active", and the phone shows
// the customer's view at that moment. On phones each step shows its own picture.
function HowItWorks() {
  const [active, setActive] = useState(0);
  const stepRefs = useRef([]);

  useEffect(() => {
    // IntersectionObserver tells us when an element enters a zone of the screen,
    // without checking on every scroll event. The zone here is a thin band in
    // the middle of the screen (the top and bottom 45% are cut off).
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number(entry.target.dataset.step));
        }
      },
      { rootMargin: '-45% 0px -45% 0px' }
    );
    stepRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect(); // stop watching when the page closes
  }, []);

  return (
    <section id="how" className="scroll-mt-4 border-b border-ink-200">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <h2 className="max-w-2xl text-4xl font-bold sm:text-5xl">One repair, from the counter to collection</h2>
        <p className="mt-4 max-w-xl text-lg text-ink-600">
          Here’s what happens to a cracked phone screen at a shop using FixFlow. On the right: what the customer sees on
          their phone at each step.
        </p>

        <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-20">
          <ol className="space-y-16 lg:space-y-[28vh] lg:py-[10vh]">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                ref={(el) => (stepRefs.current[index] = el)}
                data-step={index}
                className={`max-w-xl transition-opacity duration-500 lg:opacity-35 ${active === index ? 'lg:opacity-100' : ''}`}
              >
                <div className="flex gap-4">
                  <span
                    className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-xl font-bold transition-colors duration-500 ${
                      active === index ? 'bg-tag-400 text-ink-900' : 'bg-ink-200 text-ink-700'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-2xl font-semibold sm:text-3xl">{step.title}</h3>
                    <p className="mt-2 text-lg text-ink-700">{step.text}</p>
                  </div>
                </div>
                <PhoneScreen stage={index} className="mx-auto mt-8 lg:hidden" />
              </li>
            ))}
          </ol>

          <div className="hidden lg:block">
            <div className="sticky top-[12vh]">
              <PhoneScreen stage={active} />
              <p className="mt-4 text-center text-sm text-ink-500">The customer’s phone</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ── 3. Who uses it ───────────────────────────────────────────────────────
function People() {
  return (
    <section className="border-b border-ink-200 bg-white">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <h2 className="text-4xl font-bold sm:text-5xl">Made for everyone at the counter</h2>
        <div className="mt-12 divide-y divide-ink-200 border-y border-ink-200">
          {PEOPLE.map((person) => (
            <div key={person.who} className="grid gap-4 py-8 md:grid-cols-[16rem_1fr] md:items-start">
              <p>
                <span className="job-tag text-2xl">{person.who}</span>
              </p>
              <ul className="grid gap-x-8 gap-y-2 text-lg sm:grid-cols-3">
                {person.points.map((point) => (
                  <li key={point} className="text-ink-700">
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── 4. Questions ─────────────────────────────────────────────────────────
// <details>/<summary>: the browser's own open/close box, so it works with the
// keyboard and screen readers without any JavaScript.
function Questions() {
  return (
    <section id="questions" className="scroll-mt-4">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <h2 className="text-4xl font-bold sm:text-5xl">Questions shop owners ask</h2>
          <p className="mt-4 text-lg text-ink-600">Straight answers, before you set anything up.</p>
        </div>
        <div className="divide-y divide-ink-200 border-y border-ink-200">
          {QUESTIONS.map((item) => (
            <details key={item.q} className="faq group">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-bold">
                {item.q}
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-ink-100 text-xl leading-none transition-transform duration-300 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="max-w-prose pb-6 text-lg text-ink-700">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── 5. The last nudge ────────────────────────────────────────────────────
function FinalCall() {
  return (
    <section className="pegboard text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-16 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-4xl font-bold sm:text-5xl">Tag your first repair today</h2>
          <p className="mt-3 max-w-lg text-lg text-ink-200">
            Setting up takes about a minute: your shop’s name, your name and an email.
          </p>
        </div>
        <SetUpButton className="shrink-0" />
      </div>
    </section>
  );
}
