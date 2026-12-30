import { readFile } from 'node:fs/promises';
import { Client } from '@neondatabase/serverless';

if (process.env.DATABASE_URL) {
  const client = new Client(process.env.DATABASE_URL);
  await client.connect();
  try {
    await client.query(await readFile(new URL('schema.sql', import.meta.url), 'utf8'));
    console.log('Database is up to date.');
  } finally {
    await client.end();
  }
} else if (process.env.VERCEL) {
  throw new Error('DATABASE_URL is not set. Connect the Neon database to this Vercel project.');
} else {
  console.log('No DATABASE_URL: skipped the database.');
}
