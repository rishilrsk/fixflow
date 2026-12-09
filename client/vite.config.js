// vite.config.js: how Vite builds and serves the React app.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(), // JSX support + instant "fast refresh" when you save a component
    tailwindcss(), // turns Tailwind classes into real CSS
  ],
  server: {
    port: 5173,
    // DEV PROXY: the browser only ever talks to http://localhost:5173.
    // Any request starting with /api is forwarded by Vite to the Express API.
    // To the browser, the frontend and API are the SAME origin, so:
    //   - no CORS preflights in development
    //   - the login cookie is first-party and SameSite=Lax just works
    // In production, Vercel rewrites will do the same job (Phase 5, D-058).
    proxy: {
      '/api': 'http://localhost:5000',
      // Live updates (Phase 7): `ws: true` forwards WebSocket connections too.
      '/socket.io': { target: 'http://localhost:5000', ws: true },
    },
  },
});
