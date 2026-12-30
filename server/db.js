import { neon } from '@neondatabase/serverless';

let run;

/** Tests pass their own database here. */
export const useDatabase = (runner) => { run = runner; };

/** Runs one statement with bound parameters and returns its rows. */
export function query(text, params = []) {
  if (!run) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
    const sql = neon(process.env.DATABASE_URL);
    run = (statement, values) => sql.query(statement, values);
  }
  return run(text, params);
}
