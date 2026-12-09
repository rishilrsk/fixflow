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
import trackingRoutes from './routes/tracking.routes.js';
import staffRoutes from './routes/staff.routes.js';
import partRoutes from './routes/part.routes.js';
import liveRoutes from './routes/live.routes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { originGuard } from './middleware/originGuard.js';
import { apiLimiter } from './middleware/rateLimiters.js';

const app = express();

// In production a request passes through TWO proxies before reaching Express:
//   browser → Vercel (writes the real visitor IP into X-Forwarded-For)
//           → Render's load balancer (appends Vercel's IP) → Express
// "2" = trust those two hops, so req.ip is the visitor, not Vercel. With "1",
// every visitor would look like Vercel and share one rate-limit allowance.
// This is only safe because originGuard rejects requests that skip Vercel (D-121).
if (config.isProduction) {
  app.set('trust proxy', 2);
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
// Prints e.g. "GET /api/health 200 3.1 ms" in the terminal. Not in tests (noise).
if (config.nodeEnv === 'development') {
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
// Everything BELOW this line only answers requests that came through Vercel
// (production only). The health check stays above it: Render calls it directly.
app.use(originGuard);
// One overall limit for everything below (T-17, D-175).
app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/track', trackingRoutes); // public: customers, no login
app.use('/api/staff', staffRoutes); // owner only
app.use('/api/parts', partRoutes);
app.use('/api/live', liveRoutes); // tickets for live updates

// ── 5. Nothing matched → 404, then the central error handler (always LAST) ──
app.use(notFound);
app.use(errorHandler);

export default app;
