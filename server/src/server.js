// server.js: the entry point. Connects to MongoDB FIRST, then starts listening.
// Also shuts down cleanly when the process is told to stop.

import app from './app.js';
import { config } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { startLive } from './live/live.js';

async function start() {
  try {
    // Don't accept requests until the database is ready.
    await connectDB();
  } catch (err) {
    console.error('❌ Could not connect to MongoDB:', err.message);
    console.error('   Is MongoDB running, and is MONGO_URI in server/.env correct?');
    process.exit(1);
  }

  const server = app.listen(config.port, () => {
    console.log(`🚀 FixFlow API running at http://localhost:${config.port} (${config.nodeEnv})`);
  });

  // Live updates share the same port: Socket.io listens on /socket.io.
  const io = startLive(server);

  // Graceful shutdown: Ctrl+C (SIGINT) locally, SIGTERM when Render redeploys.
  // Stop accepting new requests, let current ones finish, then close the DB.
  const shutdown = (signal) => {
    console.log(`\n${signal} received, shutting down...`);
    // io.close() disconnects live screens AND closes the HTTP server.
    io.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

// A promise rejected with no .catch() anywhere means the app is in an unknown state.
// Log it and exit; in production the host restarts the process.
process.on('unhandledRejection', (reason) => {
  console.error('💥 Unhandled promise rejection:', reason);
  process.exit(1);
});

start();
