import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

export const hasDatabase = Boolean(connectionString);

const SCHEMA = `
BEGIN;
SELECT pg_advisory_xact_lock(727001);
CREATE TABLE IF NOT EXISTS visits (
  id uuid PRIMARY KEY,
  started timestamptz NOT NULL DEFAULT now(),
  country text,
  city text,
  device text NOT NULL,
  browser text NOT NULL,
  referrer text,
  source text
);
CREATE INDEX IF NOT EXISTS visits_started ON visits (started);
CREATE TABLE IF NOT EXISTS events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  visit_id uuid NOT NULL REFERENCES visits (id) ON DELETE CASCADE,
  at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS events_visit ON events (visit_id);
CREATE TABLE IF NOT EXISTS login_failures (
  who text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
COMMIT;`;

let pool: Pool | undefined;
let ready: Promise<unknown> | undefined;

/** Runs a query, creating the tables first if this is a new database. */
export async function query<Row extends object>(text: string, values: unknown[] = []) {
  if (!pool) {
    pool = new Pool({ connectionString, max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000 });
    // A dropped idle connection must not take the server down; the next query opens a new one
    pool.on('error', (error) => console.error('Database connection lost:', error.message));
  }
  ready ??= pool.query(SCHEMA);
  try {
    await ready;
  } catch (error) {
    ready = undefined;
    throw error;
  }
  return (await pool.query<Row>(text, values)).rows;
}
