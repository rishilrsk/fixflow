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

import { useCallback, useEffect, useState } from 'react';
import { api, toApiError } from '../api/client.js';

export function useApi(url) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  useEffect(() => {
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

  const setData = useCallback((data) => setState({ data, error: null, loading: false }), []);
  return { ...state, setData };
}
