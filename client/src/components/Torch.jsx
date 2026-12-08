// Torch: a torch shining on the pegboard. While the pointer is over the dark
// tool wall, the peg holes near it light up yellow and the light follows it.
//
// How to use: put <Torch /> as the first child of a `pegboard` element that
// also has the classes `relative isolate` (the light sits behind the content).
//
// It listens to its PARENT element, so the parent page needs no extra code.
// React never re-renders for this: we only update two CSS variables (--x, --y)
// that the `torch` styles in index.css read.

import { useEffect, useRef } from 'react';

export function Torch() {
  const lightRef = useRef(null);

  useEffect(() => {
    const light = lightRef.current;
    const wall = light.parentElement;

    function move(event) {
      const box = wall.getBoundingClientRect();
      light.style.setProperty('--x', `${event.clientX - box.left}px`);
      light.style.setProperty('--y', `${event.clientY - box.top}px`);
      light.dataset.on = 'true';
    }
    function leave() {
      light.dataset.on = 'false';
    }

    wall.addEventListener('pointermove', move);
    wall.addEventListener('pointerleave', leave);
    return () => {
      wall.removeEventListener('pointermove', move);
      wall.removeEventListener('pointerleave', leave);
    };
  }, []);

  return <div ref={lightRef} aria-hidden="true" className="torch" />;
}
