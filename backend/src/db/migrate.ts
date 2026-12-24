/**
 * migrate.ts - Builds the database tables by running the .sql files in
 * src/db/migrations in order. Run with:  npm run db:migrate
 *
 * - Each file runs once, inside a transaction (all or nothing).
 * - Applied files are recorded in the "schema_migrations" table.
 * - A migration file must NEVER be edited after it has been applied.
 *   If you change one, this script stops and warns you. Add a new file instead.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { pool, closeDatabase } from '../config/database';
import { logger } from '../utils/logger';

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const LOCK_ID = 727001; // arbitrary number so two people cannot migrate at the same moment

async function run(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [LOCK_ID]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename   TEXT PRIMARY KEY,
        checksum   TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);

    const applied = new Map<string, string>();
    const rows = await client.query<{ filename: string; checksum: string }>(
      'SELECT filename, checksum FROM schema_migrations',
    );
    rows.rows.forEach((r) => applied.set(r.filename, r.checksum));

    const files = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
    let appliedCount = 0;

    for (const file of files) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      const checksum = crypto.createHash('sha256').update(sql).digest('hex');

      if (applied.has(file)) {
        if (applied.get(file) !== checksum) {
          throw new Error(`Migration ${file} was changed after it was applied. Do not edit applied migrations; add a new one.`);
        }
        continue;
      }

      logger.info(`Applying ${file} ...`);
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)', [file, checksum]);
        await client.query('COMMIT');
        appliedCount++;
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${file} failed: ${(error as Error).message}`);
      }
    }

    logger.info(appliedCount === 0 ? 'Database already up to date.' : `Done. ${appliedCount} migration(s) applied.`);
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [LOCK_ID]).catch(() => undefined);
    client.release();
  }
}

run()
  .catch((error) => {
    logger.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => closeDatabase());
