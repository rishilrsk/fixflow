// env.js: reads environment variables ONCE, checks them, and exports a clean config object.
//
// Why: the rest of the app imports `config.mongoUri` instead of reading process.env
// everywhere. If a required variable is missing, the server refuses to start
// ("fail fast") instead of crashing later in a confusing way.

const REQUIRED = ['MONGO_URI'];

const missing = REQUIRED.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(
    `❌ Missing required environment variable(s): ${missing.join(', ')}\n` +
      '   Copy server/.env.example to server/.env and fill in the values.'
  );
  process.exit(1);
}

const nodeEnv = process.env.NODE_ENV || 'development';

export const config = Object.freeze({
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  // The React app's address. Only this origin may call the API from a browser (CORS).
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
});
