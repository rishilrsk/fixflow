// useApi: load data from a GET endpoint and track loading / error.
//
//   const { data, error } = useApi(`/jobs?page=${page}`);
//
// setData lets a page show a fresher copy it already has, e.g. the job the
// server sent back after a status change, without loading it again.
//
// Every page in Phase 3 needs the same three things: start a request when the
// page opens (or the URL changes), remember the answer, and remember an error.
// This hook writes that once instead of in every page.
//
// Phase 7, live updates: pass `liveRefresh`, a function that gets each live
// event and answers "does this concern my data?". If yes, the data is reloaded
// quietly (no spinner; on failure the old data simply stays):
//
//   useApi(`/jobs/${id}`, { liveRefresh: (e) => e.type === 'job' && e.jobId === id });

import { useCallback, useContext, useEffect, useEffectEvent, useRef, useState } from 'react';
import { api, toApiError } from '../api/client.js';
import { LiveContext } from '../context/live-context.js';

export function useApi(url, { liveRefresh } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const currentUrl = useRef(url);

  useEffect(() => {
    currentUrl.current = url;
    // "ignore" guards against a race: if the URL changes (Next page) before the
    // old request finishes, the old answer must not overwrite the new one.
    let ignore = false;
    // Keep the old data while loading, so the list doesn't flash empty between pages.
    setState((prev) => ({ ...prev, error: null, loading: true }));

    api.get(url).then(
      (response) => !ignore && setState({ data: response.data, error: null, loading: false }),
      (error) => !ignore && setState({ data: null, error: toApiError(error), loading: false })
    );

    return () => {
      ignore = true; // cleanup: runs when the URL changes or the page closes
    };
  }, [url]);

  // ── Live updates ──────────────────────────────────────────────────
  // useEffectEvent: a function that always sees the LATEST url and liveRefresh,
  // without making the subscription below restart every time they change.
  const subscribe = useContext(LiveContext); // null outside a LiveProvider
  const onLiveEvent = useEffectEvent((event) => {
    const wanted = event.type === 'reconnect' || liveRefresh?.(event);
    if (!liveRefresh || !wanted) return;
    const requested = url;
    api.get(requested).then(
      // Only if the page still shows the same URL (it may have moved on).
      (response) => currentUrl.current === requested && setState({ data: response.data, error: null, loading: false }),
      () => {} // a failed quiet reload changes nothing on screen
    );
  });

  useEffect(() => {
    if (!subscribe) return;
    return subscribe((event) => onLiveEvent(event)); // returns the unsubscribe function
  }, [subscribe]);

  const setData = useCallback((data) => setState({ data, error: null, loading: false }), []);
  return { ...state, setData };
}
