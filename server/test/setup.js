// setup.js: runs BEFORE any test file (node --import ./test/setup.js).
// The app reads its settings from environment variables when it's first
// imported, so they must be set here, before that happens.

process.env.NODE_ENV = 'test';
// A FIXED secret, not the one in .env: tests never depend on your real settings.
process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-1234567890';
process.env.MONGO_URI = process.env.TEST_MONGO_URI ?? 'mongodb://127.0.0.1:27017/fixflow_test';

// The tests DELETE the whole database before each file. Refuse to run against
// anything that isn't clearly a test database, so a wrong setting can never
// wipe real data.
const dbName = new URL(process.env.MONGO_URI.replace(/^mongodb(\+srv)?:/, 'http:')).pathname.slice(1);
if (!dbName.includes('test')) {
  console.error(`Refusing to run tests: database "${dbName}" doesn't look like a test database.`);
  process.exit(1);
}
