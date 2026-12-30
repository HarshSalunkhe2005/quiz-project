import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { useDatabase } from '../server/db.js';

/** A real Postgres that lives in memory, with the same tables as the live one. */
export async function openTestDatabase() {
  const db = new PGlite();
  await db.exec(await readFile(new URL('../server/schema.sql', import.meta.url), 'utf8'));
  useDatabase(async (text, params) => (await db.query(text, params)).rows);
  return db;
}
