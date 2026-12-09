// live-context.js: the "live updates" context (Phase 7).
// Its value is a subscribe(listener) function, or null where there's no live
// connection (e.g. the job slip page). See LiveProvider.jsx.

import { createContext } from 'react';

export const LiveContext = createContext(null);
