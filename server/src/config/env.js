// env.js: reads environment variables ONCE, checks them, and exports a clean config object.
//
// Why: the rest of the app imports `config.mongoUri` instead of reading process.env
// everywhere. If a required variable is missing, the server refuses to start
// ("fail fast") instead of crashing later in a confusing way.

const REQUIRED = ['MONGO_URI', 'JWT_SECRET'];

const problems = REQUIRED.filter((name) => !process.env[name]).map(
  (name) => `${name} is missing`
);

// A short secret can be brute-forced offline: an attacker with one real token
// could guess the secret and then forge tokens for ANY user (threat T-03).
if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  problems.push('JWT_SECRET must be at least 32 characters long');
}

// In production the API must only accept requests that came through Vercel
// (see middleware/originGuard.js). Vercel adds this shared secret to every
// request it forwards; anyone calling Render directly doesn't know it.
if (process.env.NODE_ENV === 'production' && (process.env.ORIGIN_SECRET ?? '').length < 32) {
  problems.push('ORIGIN_SECRET must be set (at least 32 characters) in production');
}

// In production the live connection comes straight from the browser to Render
// (not through Vercel), so the API must know which site is ours (D-178).
if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_ORIGIN) {
  problems.push('CLIENT_ORIGIN must be set in production (e.g. https://fixflow-two-lilac.vercel.app)');
}

if (problems.length > 0) {
  console.error(
    `❌ Invalid configuration:\n   - ${problems.join('\n   - ')}\n` +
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
  jwtSecret: process.env.JWT_SECRET,
  // One number drives BOTH the token expiry and the cookie lifetime, so they never disagree.
  sessionHours: Number(process.env.SESSION_HOURS) || 24,
  originSecret: process.env.ORIGIN_SECRET, // production only
  clientOrigin: process.env.CLIENT_ORIGIN, // production only: the web app's address
});
