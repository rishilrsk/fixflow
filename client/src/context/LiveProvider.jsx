// LiveProvider.jsx: keeps ONE live connection (Socket.io) open while its pages
// are on screen, and tells any interested component when something changed.
//
//   <LiveProvider ticketPath="/live/ticket">          logged-in staff (AppLayout)
//   <LiveProvider ticketPath="/track/<token>/live-ticket">  a customer's tracking page
//
// How a connection starts (D-178):
//   1. ask our API for a ticket (a normal request: login cookie / tracking link)
//   2. connect to the live server and show the ticket
// The `auth` function runs again on every reconnect, so a fresh ticket is
// fetched each time (tickets only last 60 seconds).
//
// The server only ever says WHAT changed ({ type: 'job', jobId } or
// { type: 'parts' }). Components decide whether that concerns them and reload
// through the normal API (see useApi's `liveRefresh`).

import { useCallback, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

import { api } from '../api/client.js';
import { LiveContext } from './live-context.js';

// In development the live server is reached through the Vite dev server (same
// address as the page). In production it's the API server on Render, because
// Vercel can't forward live connections (.env.production).
const LIVE_URL = import.meta.env.VITE_LIVE_URL || undefined;

export function LiveProvider({ ticketPath, children }) {
  // A Set of listener functions. A ref, not state: adding a listener must not
  // re-render anything.
  const listeners = useRef(new Set());

  useEffect(() => {
    let closed = false;
    let retryTimer;

    const socket = io(LIVE_URL, {
      path: '/socket.io',
      transports: ['websocket'],
      auth: (sendAuth) => {
        api.get(ticketPath).then(
          (response) => sendAuth({ ticket: response.data.ticket }),
          () => sendAuth({}) // no ticket → the server refuses → we retry later
        );
      },
    });

    const tell = (type) => (payload) => {
      for (const listener of listeners.current) listener({ type, ...payload });
    };
    socket.on('job:changed', tell('job'));
    socket.on('parts:changed', tell('parts'));

    // Socket.io reconnects by itself after network trouble. Two cases it leaves
    // to us: the SERVER closed the connection (e.g. after a password change), or
    // the server refused it (no valid ticket). Try again a little later; if the
    // user really lost access, the ticket request fails and the app's normal
    // "session ended" handling takes over.
    function retry(delay) {
      clearTimeout(retryTimer);
      retryTimer = setTimeout(() => !closed && socket.connect(), delay);
    }
    socket.on('disconnect', (reason) => reason === 'io server disconnect' && retry(2000));
    socket.on('connect_error', () => !socket.active && retry(10000));

    // While disconnected, changes were missed: after reconnecting, everyone reloads once.
    let connectedBefore = false;
    socket.on('connect', () => {
      if (connectedBefore) tell('reconnect')({});
      connectedBefore = true;
    });

    return () => {
      closed = true;
      clearTimeout(retryTimer);
      socket.disconnect(); // leaving the app (log out) or the tracking page
    };
  }, [ticketPath]);

  const subscribe = useCallback((listener) => {
    listeners.current.add(listener);
    return () => listeners.current.delete(listener); // unsubscribe
  }, []);

  return <LiveContext value={subscribe}>{children}</LiveContext>;
}
