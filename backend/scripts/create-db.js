import 'dotenv/config';
import { Client } from 'pg';

async function main() {
  const admin = new Client({ connectionString: process.env.DATABASE_URL.replace('/rentals', '/postgres') });
  await admin.connect();
  const exists = await admin.query("SELECT 1 FROM pg_database WHERE datname='rentals'");
  if (exists.rows.length === 0) {
    await admin.query('CREATE DATABASE rentals');
    console.log('created rentals database');
  } else {
    console.log('rentals database already exists');
  }
  await admin.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
