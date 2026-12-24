import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { pool } from '../config/database';
import { AppError } from '../utils/AppError';

export type AuthRequest = Request & { auth?: { userId: string; userType: 'member' | 'staff' | 'applicant'; permissions: string[] } };

export async function authenticate(req: AuthRequest, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.header('authorization');
    if (!header?.startsWith('Bearer ')) throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');

    const payload = jwt.verify(header.slice(7), env.jwtAccessSecret, { issuer: 'samcos-api' }) as jwt.JwtPayload;
    const userId = payload.sub;
    if (!userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');

    if (payload.userType === 'applicant') {
      const applicant = await pool.query<{ id: string }>(
        `SELECT id FROM members WHERE id=$1 AND status='applicant' AND phone_verified_at IS NOT NULL`,
        [userId],
      );
      if (!applicant.rowCount) throw new AppError(401, 'UNAUTHORIZED', 'Applicant status session is unavailable.');
      req.auth = { userId, userType: 'applicant', permissions: [] };
      next();
      return;
    }

    const user = await pool.query<{ id: string; user_type: 'member' | 'staff' | 'applicant'; is_active: boolean }>(
      `SELECT id,user_type,is_active FROM users WHERE id=$1`,
      [userId],
    );
    if (!user.rowCount || !user.rows[0].is_active) throw new AppError(401, 'UNAUTHORIZED', 'Account is unavailable.');

    const permissions = await pool.query<{ code: string }>(
      `SELECT DISTINCT p.code FROM user_roles ur
       JOIN role_permissions rp ON rp.role_id=ur.role_id
       JOIN permissions p ON p.id=rp.permission_id WHERE ur.user_id=$1`,
      [userId],
    );

    req.auth = {
      userId,
      userType: user.rows[0].user_type,
      permissions: permissions.rows.map((row) => row.code),
    };
    next();
  } catch (error) {
    if (error instanceof AppError) next(error);
    else next(new AppError(401, 'UNAUTHORIZED', 'Authentication is invalid or expired.'));
  }
}

export function requireUserType(userType: 'member' | 'staff' | 'applicant') {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (req.auth?.userType !== userType) {
      next(new AppError(403, 'FORBIDDEN', 'This account type cannot use this resource.'));
      return;
    }
    next();
  };
}

export function requirePermission(permission: string) {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (!req.auth?.permissions.includes(permission)) {
      next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action.'));
      return;
    }
    next();
  };
}

export function requireMemberAccess() {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (req.auth?.userType !== 'member' && req.auth?.userType !== 'applicant') {
      next(new AppError(403, 'FORBIDDEN', 'Member or applicant access is required.'));
      return;
    }
    next();
  };
}
