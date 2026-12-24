import { Router } from 'express';
import { authenticate, requirePermission, requireUserType, requireMemberAccess } from '../../middleware/auth';
import { getApplications, approve, reject, getOverview, getOwnStatus, getOwnDashboard } from './members.controller';

export const membersRouter = Router();

membersRouter.use(authenticate);
membersRouter.get('/status/me', requireMemberAccess(), getOwnStatus);
membersRouter.get('/me', requireUserType('member'), getOwnDashboard);

membersRouter.use(requireUserType('staff'));
membersRouter.get('/overview', requirePermission('dashboard.view'), getOverview);
membersRouter.get('/applications', requirePermission('members.review'), getApplications);
membersRouter.post('/applications/:id/approve', requirePermission('members.approve'), approve);
membersRouter.post('/applications/:id/reject', requirePermission('members.approve'), reject);
