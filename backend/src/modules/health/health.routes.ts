/** health.routes.ts - URLs for the health checks. */
import { Router } from 'express';
import { getHealth, getDatabaseHealth } from './health.controller';

export const healthRouter = Router();

healthRouter.get('/', getHealth);
healthRouter.get('/db', getDatabaseHealth);
