/**
 * app.ts - Builds the Express application: security headers, CORS,
 * rate limiting, JSON parsing, routes and error handling.
 * (server.ts actually starts it.)
 */
import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env';
import { apiRouter } from './routes';
import { notFound } from './middleware/notFound';
import { errorHandler } from './middleware/errorHandler';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');

  // Safe HTTP headers
  app.use(helmet());

  // Only our own frontend may call this API from a browser
  app.use(cors({ origin: env.corsOrigins, credentials: true }));

  // Basic protection against floods of requests (stricter login limits come in Phase 3)
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' } },
    }),
  );

  app.use(express.json({ limit: '1mb' }));

  app.use('/api/v1', apiRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
