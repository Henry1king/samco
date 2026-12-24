import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../../middleware/auth';
import { listApplications, approveApplication, rejectApplication, getStaffOverview, getOwnMembershipStatus, getOwnMemberDashboard } from './members.service';
import { AppError } from '../../utils/AppError';

const idSchema = z.object({ id: z.string().uuid() });
const rejectSchema = z.object({ id: z.string().uuid(), reason: z.string().trim().min(3).max(1000) });

export async function getApplications(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const data = await listApplications(status);
    res.json({ success: true, data });
  } catch (error) { next(error); }
}

export async function approve(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = idSchema.extend({ reason: z.string().trim().max(1000).optional() }).parse({ id: req.params.id, reason: req.body?.reason });
    const data = await approveApplication(input.id, req.auth!.userId, input.reason);
    res.json({ success: true, data });
  } catch (error) { next(error); }
}

export async function reject(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = rejectSchema.parse({ id: req.params.id, reason: req.body?.reason });
    const data = await rejectApplication(input.id, req.auth!.userId, input.reason);
    res.json({ success: true, data });
  } catch (error) { next(error); }
}

export async function getOverview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await getStaffOverview();
    res.json({ success: true, data });
  } catch (error) { next(error); }
}

export async function getOwnStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (req.auth?.userType !== 'member' && req.auth?.userType !== 'applicant') {
      throw new AppError(403, 'FORBIDDEN', 'Member or applicant access is required.');
      
    }
    const data = await getOwnMembershipStatus(req.auth.userId, req.auth.userType);
    res.json({ success: true, data });
  } catch (error) { next(error); }
}

export async function getOwnDashboard(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (req.auth?.userType !== 'member') throw new AppError(403, 'FORBIDDEN', 'Approved member access is required.');
    const data = await getOwnMemberDashboard(req.auth.userId);
    res.json({ success: true, data });
  } catch (error) { next(error); }
}
