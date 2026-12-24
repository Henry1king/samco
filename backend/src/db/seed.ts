/**
 * seed.ts - Loads starting data (roles, permissions, proposed settings,
 * chart of accounts) from src/db/seeds/*.sql. Run with:  npm run db:seed
 * Seed files are safe to run more than once (they never overwrite existing rows).
 */
import fs from 'fs';
import path from 'path';
import { pool, closeDatabase } from '../config/database';
import { logger } from '../utils/logger';

const SEEDS_DIR = path.join(__dirname, 'seeds');

async function run(): Promise<void> {
  const files = fs.readdirSync(SEEDS_DIR).filter((f) => f.endsWith('.sql')).sort();
  const client = await pool.connect();
  try {
    for (const file of files) {
      logger.info(`Seeding ${file} ...`);
      const sql = fs.readFileSync(path.join(SEEDS_DIR, file), 'utf8');
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Seed ${file} failed: ${(error as Error).message}`);
      }
    }
    logger.info('Seeding complete.');
  } finally {
    client.release();
  }
}

run()
  .catch((error) => {
    logger.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => closeDatabase());
