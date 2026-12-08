// health.routes.js: "is the API alive, and can it reach the database?"
// Hosting platforms (Render) and uptime monitors call this endpoint.

import { Router } from 'express';
import { dbStatus } from '../config/db.js';

const router = Router();

router.get('/', (req, res) => {
  const database = dbStatus();
  const healthy = database === 'connected';

  // 503 = "Service Unavailable": the API is up but can't do its job without the database.
  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    database,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

export default router;
