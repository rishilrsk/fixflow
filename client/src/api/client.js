// client.js: ONE configured axios instance that every API call goes through.
//
// Why one instance?  Settings (base URL, cookies, error handling) live in one place
// instead of being repeated in every component.

import axios from 'axios';

export const api = axios.create({
  // Relative URL: in development the Vite proxy forwards /api to Express (vite.config.js).
  baseURL: '/api',
  // Send cookies with every request (needed if the API is ever on another origin).
  withCredentials: true,
  // Give up after 15 s instead of leaving the user staring at a spinner forever.
  timeout: 15000,
});

// ── Session-expired handling ─────────────────────────────────────────
// AuthProvider registers a function here. When ANY request comes back 401
// (the cookie expired or the account was deactivated), we call it, and the
// app switches to "logged out" and shows the login page.
let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// Requests where a 401 is a normal answer, not "your session died":
// a wrong password on /login, or "nobody is logged in" on /me at startup.
const EXPECTED_401 = ['/auth/login', '/auth/me'];

// An INTERCEPTOR runs on every response before our code sees it.
api.interceptors.response.use(
  (response) => response, // success: pass through untouched
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url ?? '';
    if (status === 401 && onUnauthorized && !EXPECTED_401.includes(url)) {
      onUnauthorized();
    }
    return Promise.reject(error); // still let the calling code handle it
  }
);

// ── Turning any axios error into something a form can display ────────
// Our API always answers errors as { message, errors?: [{ field, message }] }.
export function toApiError(error) {
  if (error.response) {
    const { status, data } = error.response;
    const fieldErrors = {};
    for (const item of data?.errors ?? []) {
      fieldErrors[item.field] = item.message;
    }
    return { status, message: data?.message ?? 'Something went wrong', fieldErrors };
  }
  if (error.code === 'ECONNABORTED') {
    return { status: 0, message: 'The server took too long to respond. Please try again.', fieldErrors: {} };
  }
  // No response at all: the API is down or the network is offline.
  return { status: 0, message: 'Cannot reach the server. Check your connection.', fieldErrors: {} };
}
