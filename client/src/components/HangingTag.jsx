// HangingTag: a big yellow repair tag hanging from a peg on a string, which
// swings once when it appears (none at all if the user's system asks for
// reduced motion). Used on the sign-in pages (an example job) and on the
// customer's tracking page (THEIR job, matching the paper slip they were given).
//
// The tag shape and its real hole are the `hanging-tag` class in index.css.
//
// Landing page extras:
//   entrance="hang"  the tag drops onto its hook first (instead of only swinging)
//   delay            milliseconds to wait before it appears (tags arrive one by one)
//   interactive      pointing at or tapping the tag makes it swing again

import { useRef } from 'react';

// One push: rotate away and settle back to where the first swing left it (2deg).
const NUDGE = [
  { transform: 'rotate(2deg)' },
  { transform: 'rotate(11deg)' },
  { transform: 'rotate(-6deg)' },
  { transform: 'rotate(4deg)' },
  { transform: 'rotate(2deg)' },
];

export function HangingTag({
  topLine,
  number,
  title,
  subtitle,
  badge,
  size = 'md',
  entrance = 'swing',
  delay = 0,
  interactive = false,
  className = '',
}) {
  const big = size === 'lg';
  const swingRef = useRef(null);

  // The Web Animations API (element.animate) plays an animation from JavaScript,
  // so the same tag can swing again every time, without re-rendering anything.
  function nudge() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = swingRef.current;
    if (!interactive || reduced || !el || el.getAnimations().some((a) => a.id === 'nudge')) return;
    el.animate(NUDGE, { duration: 1100, easing: 'ease-out', id: 'nudge' });
  }

  return (
    <div className={`relative shrink-0 pt-10 ${className}`}>
      <span
        aria-hidden="true"
        className="absolute top-0 left-1/2 z-10 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-300 ring-4 ring-ink-700"
      />
      {/* tag + string swing together, turning around the peg (2.5rem above the tag) */}
      <div
        ref={swingRef}
        onPointerEnter={nudge}
        onClick={nudge}
        className={`relative origin-[50%_-2.5rem] ${entrance === 'hang' ? 'animate-hang' : 'animate-swing'} ${
          interactive ? 'cursor-grab' : ''
        }`}
        style={delay ? { animationDelay: `${delay}ms` } : undefined}
      >
        {/* the string, from the peg down to the hole (1.6rem into the tag) */}
        <span aria-hidden="true" className="absolute -top-10 left-1/2 h-[4.1rem] w-0.5 -translate-x-1/2 bg-ink-200" />
        <div
          className={`hanging-tag relative px-3 pt-11 pb-4 text-ink-900 ${
            big ? 'w-32 sm:w-40 lg:w-60 lg:px-6 lg:pt-14 lg:pb-7' : 'w-32 sm:w-40'
          }`}
        >
          {topLine && <p className={`truncate text-center text-xs font-bold ${big ? 'lg:text-sm' : ''}`}>{topLine}</p>}
          <p
            className={`mt-2 text-center font-display text-2xl font-bold leading-none tabular-nums ${
              big ? 'lg:mt-3 lg:text-5xl' : 'sm:text-3xl'
            }`}
          >
            {number}
          </p>
          <div
            className={`mt-3 border-t border-dashed border-ink-900/40 pt-2 text-xs leading-snug ${
              big ? 'lg:mt-5 lg:pt-4 lg:text-sm' : ''
            }`}
          >
            <p className="font-bold">{title}</p>
            {subtitle && <p className="hidden sm:block">{subtitle}</p>}
            {badge && (
              <p
                className={`mt-2 inline-flex rounded-sm bg-ink-900 px-1.5 py-0.5 text-[11px] font-bold text-tag-300 ${
                  big ? 'lg:text-xs' : ''
                }`}
              >
                {badge}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
