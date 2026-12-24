/**
 * server.ts - Starts the SAMCOS backend. Run with:  npm run dev
 */
import { env } from './config/env';
import { createApp } from './app';
import { checkDatabaseConnection, closeDatabase } from './config/database';
import { logger } from './utils/logger';

async function main(): Promise<void> {
  const databaseOk = await checkDatabaseConnection();
  if (!databaseOk) {
    logger.error('Cannot reach PostgreSQL. Check DATABASE_URL in backend/.env and that PostgreSQL is running.');
    process.exit(1);
  }
  logger.info('Connected to PostgreSQL');

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`SAMCOS API running in ${env.NODE_ENV} mode at http://localhost:${env.PORT}/api/v1`);
  });

  const shutdown = (signal: string) => {
    logger.info(`${signal} received. Shutting down...`);
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((error) => {
  logger.error('Failed to start server', error);
  process.exit(1);
});
