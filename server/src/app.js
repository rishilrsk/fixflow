// app.js: BUILDS the Express application: middleware + routes + error handling.
// It does NOT start the server or connect to the database (that's server.js),
// so tests can import the app on its own.
//
// ORDER MATTERS: Express runs these top to bottom for every request.

import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

import { config } from './config/env.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import customerRoutes from './routes/customer.routes.js';
import jobRoutes from './routes/job.routes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

// In production the API runs behind Render's proxy. Without this, every request
// would appear to come from the proxy's IP, and the rate limiter would lump all
// users together. "1" = trust exactly one proxy hop.
if (config.isProduction) {
  app.set('trust proxy', 1);
}

// ── 1. Security headers ─────────────────────────────────────────────
// helmet sets ~15 HTTP headers that tell browsers to be stricter
// (e.g. don't let other sites embed us in an iframe). It also removes
// "X-Powered-By: Express", which would tell attackers what we run.
app.use(helmet());

// No CORS middleware on purpose: the React app reaches the API through a proxy
// (Vite in development, Vercel in production), so the browser only ever makes
// same-origin requests. Without CORS headers, browsers block other websites
// from reading our responses by default (D-074).

// ── 2. Request logging (development only) ────────────────────────────
// Prints e.g. "GET /api/health 200 3.1 ms" in the terminal.
if (!config.isProduction) {
  app.use(morgan('dev'));
}

// ── 3. Body parsing ─────────────────────────────────────────────────
// Turns a JSON request body into req.body. The 10kb limit stops someone
// from sending a giant body to exhaust our memory.
app.use(express.json({ limit: '10kb' }));

// Reads the Cookie header into req.cookies, so requireAuth can find the login token.
app.use(cookieParser());

// ── 4. Routes ───────────────────────────────────────────────────────
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/jobs', jobRoutes);

// ── 5. Nothing matched → 404, then the central error handler (always LAST) ──
app.use(notFound);
app.use(errorHandler);

export default app;
