import 'dotenv/config';

// Tests run against the same DATABASE_URL by default. Override with TEST_DATABASE_URL
// for a disposable database. Ensure migrations are applied before running.
const url = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
if (!url) {
  throw new Error('DATABASE_URL (or TEST_DATABASE_URL) must be set for tests.');
}
process.env.DATABASE_URL = url;