/**
 * routes.ts - Collects every module's routes under /api/v1.
 * Each new module (auth, members, payments...) is registered here as we build it.
 */
import { Router } from 'express';
import { healthRouter } from './modules/health/health.routes';
import { authRouter } from './modules/auth/auth.routes';
import { membersRouter } from './modules/members/members.routes';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/members', membersRouter);
// ...and so on.
