// PhoneScreen: a phone showing what the CUSTOMER sees on their tracking link,
// at one stage of an example repair. Used on the landing page, where it changes
// as the visitor scrolls through "how it works".
//
// It's a picture of the real tracking page (same colours, words and progress
// strip), built from plain markup, so it needs no data from the server.

import { PROGRESS_STEPS } from '../../utils/jobStatus.js';

// The example repair at each stage of the story (index = step on the landing page).
export const STAGES = [
  {
    label: 'Right now',
    sentence: "We've received your device.",
    progress: 0,
    tone: 'plain',
  },
  {
    label: 'Waiting for your answer',
    sentence: 'Your repair price is ready. Tell the shop below whether to go ahead.',
    progress: 1,
    tone: 'ask',
  },
  {
    label: 'Right now',
    sentence: "We're waiting for a part to arrive.",
    progress: 2,
    tone: 'plain',
  },
  {
    label: 'Ready to collect',
    sentence: 'Your device is ready! You can collect it from the shop.',
    progress: 3,
    tone: 'ready',
  },
];

const TONES = {
  plain: 'border-ink-200 bg-white',
  ask: 'border-tag-400 bg-tag-100',
  ready: 'border-emerald-300 bg-emerald-50',
};

export function PhoneScreen({ stage, className = '' }) {
  const s = STAGES[stage];
  return (
    // aria-hidden: a picture of an example; the steps' own text says the same in words.
    <div aria-hidden="true" className={`w-64 rounded-[2.2rem] bg-ink-900 p-2.5 shadow-2xl shadow-ink-900/30 ${className}`}>
      <div className="overflow-hidden rounded-[1.7rem] bg-ink-50">
        <div className="pegboard px-4 pt-6 pb-4 text-white">
          <p className="text-[10px] font-bold text-tag-300">Sai Mobile Care</p>
          <p className="font-display text-xl font-bold leading-tight">Your Redmi Note 12</p>
          <p className="mt-1 inline-flex">
            <span className="job-tag text-sm">FF-1042</span>
          </p>
        </div>

        {/* key={stage}: new content plays the short "screen-in" animation */}
        <div key={stage} className="animate-screen-in space-y-2.5 p-3">
          <div className={`rounded-md border ${TONES[s.tone]}`}>
            <div className="p-3">
              <p className={`text-[10px] font-bold ${s.tone === 'ready' ? 'text-emerald-800' : 'text-ink-500'}`}>{s.label}</p>
              <p className="mt-0.5 font-display text-base font-semibold leading-tight">{s.sentence}</p>
            </div>
            <ol className="grid grid-cols-5 border-t border-ink-900/10 bg-white/60 px-1 py-2">
              {PROGRESS_STEPS.map((label, index) => (
                <li key={label} className="relative flex flex-col items-center">
                  {index > 0 && (
                    <span
                      className={`absolute top-1.5 right-1/2 h-0.5 w-full transition-colors duration-500 ${
                        index <= s.progress ? 'bg-brand-600' : 'bg-ink-200'
                      }`}
                    />
                  )}
                  <span
                    className={`relative size-3 rounded-full transition-colors duration-500 ${
                      index === s.progress
                        ? 'bg-tag-400 ring-2 ring-tag-100'
                        : index < s.progress
                          ? 'bg-brand-600'
                          : 'bg-white ring-1 ring-inset ring-ink-200'
                    }`}
                  />
                  <span className={`mt-1 text-[8px] ${index === s.progress ? 'font-bold' : 'text-ink-500'}`}>{label}</span>
                </li>
              ))}
            </ol>
          </div>

          {s.tone === 'ask' && (
            <div className="rounded-md border-2 border-tag-400 bg-white p-3">
              <p className="font-display text-sm font-semibold">Do you want this repair?</p>
              <p className="font-display text-2xl font-bold">₹3,500</p>
              <p className="text-[10px] text-ink-600">New screen, 3 months warranty.</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <span className="rounded bg-brand-600 py-1.5 text-center text-[10px] font-bold text-white">Yes, repair it</span>
                <span className="rounded bg-white py-1.5 text-center text-[10px] font-bold ring-1 ring-ink-300">No, thanks</span>
              </div>
            </div>
          )}

          {s.tone === 'ready' && (
            <div className="rounded-md border border-ink-200 bg-white p-3">
              <div className="flex items-baseline justify-between">
                <span className="text-[10px] text-ink-600">To pay when you collect it</span>
                <span className="font-display text-lg font-bold">₹3,500</span>
              </div>
              <p className="mt-2 rounded bg-brand-600 py-2 text-center text-[10px] font-bold text-white">Call Sai Mobile Care</p>
            </div>
          )}

          {s.tone === 'plain' && (
            <div className="rounded-md border border-ink-200 bg-white p-3 text-[10px]">
              <p className="font-display text-sm font-semibold">What has happened so far</p>
              <p className="mt-1.5 flex justify-between font-bold">
                <span>{stage === 0 ? 'Device received' : 'Waiting for a part'}</span>
                <span className="font-normal text-ink-500">Today</span>
              </p>
              {stage > 0 && (
                <p className="mt-1 flex justify-between text-ink-600">
                  <span>Repair started</span>
                  <span className="text-ink-500">Yesterday</span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
