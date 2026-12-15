import 'dotenv/config';
import { Client } from 'pg';

async function main() {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  await c.query('CREATE EXTENSION IF NOT EXISTS postgis');
  console.log('postgis enabled');
  await c.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
