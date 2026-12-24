/**
 * database.ts - The one place that connects to PostgreSQL.
 * A "pool" keeps several connections open and shares them between requests.
 *
 * Money note: PostgreSQL NUMERIC values come back as STRINGS (e.g. "5000.00").
 * That is deliberate. We never convert money to floating-point numbers.
 */
import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { env } from './env';
import { logger } from '../utils/logger';

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: env.DB_POOL_MAX,
  ssl: env.DB_SSL ? { rejectUnauthorized: false } : undefined,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on('error', (error) => {
  logger.error('Unexpected PostgreSQL pool error', error.message);
});

/** Run one SQL statement. Always pass values in "params" ($1, $2...) - never glue user input into SQL. */
export function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}

/**
 * Run several statements as ONE all-or-nothing unit.
 * If anything throws, everything is rolled back. Essential for financial posting.
 */
export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/** Used by the health check and at startup. */
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (error) {
    logger.error('Database connection failed', (error as Error).message);
    return false;
  }
}

export async function closeDatabase(): Promise<void> {
  await pool.end();
}
