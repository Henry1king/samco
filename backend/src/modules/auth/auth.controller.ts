import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  registerApplicant, resendOtp, verifyRegistrationOtp, login, refreshSession, logout,
  requestPasswordReset, confirmPasswordReset,
} from './auth.service';

const registrationSchema = z.object({
  fullName: z.string().trim().min(3).max(150),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(['male', 'female', 'other']),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().email().max(150),
  password: z.string().min(10).max(72).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/),
  residentialAddress: z.string().trim().min(5).max(500),
  occupation: z.string().trim().min(2).max(150),
  nextOfKinName: z.string().trim().min(3).max(150),
  nextOfKinPhone: z.string().trim().min(7).max(20).optional(),
  nextOfKinRelationship: z.string().trim().min(2).max(100).optional(),
  identificationType: z.enum(['NIN', 'DL', 'VC', 'passport', 'other']),
  identificationNumber: z.string().trim().min(3).max(100),
  declarationAccepted: z.literal(true),
});

const phoneSchema = z.object({ phone: z.string().trim().min(7).max(20) });
const verifySchema = phoneSchema.extend({ code: z.string().trim().regex(/^\d{6}$/) });
const loginSchema = z.object({ identifier: z.string().trim().min(3).max(150), password: z.string().min(1).max(72) });
const refreshSchema = z.object({ refreshToken: z.string().trim().min(20) });
const resetRequestSchema = z.object({ identifier: z.string().trim().min(3).max(150) });
const resetConfirmSchema = z.object({
  identifier: z.string().trim().min(3).max(150),
  code: z.string().trim().regex(/^\d{6}$/),
  newPassword: z.string().min(10).max(72).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/),
});

async function run(res: Response, work: () => Promise<unknown>, status = 200): Promise<void> {
  const result = await work();
  res.status(status).json({ success: true, data: result });
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = registrationSchema.parse(req.body);
    await run(res, () => registerApplicant({
      fullName: input.fullName,
      dateOfBirth: input.dateOfBirth,
      gender: input.gender,
      phone: input.phone,
      email: input.email,
      password: input.password,
      residentialAddress: input.residentialAddress,
      occupation: input.occupation,
      nextOfKinName: input.nextOfKinName,
      nextOfKinPhone: input.nextOfKinPhone,
      nextOfKinRelationship: input.nextOfKinRelationship,
      identificationType: input.identificationType,
      identificationNumber: input.identificationNumber,
      declarationAccepted: input.declarationAccepted,
    }), 201);
  } catch (error) { next(error); }
}

export async function resend(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const input = phoneSchema.parse(req.body); await run(res, () => resendOtp(input.phone)); }
  catch (error) { next(error); }
}

export async function verify(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const input = verifySchema.parse(req.body); await run(res, () => verifyRegistrationOtp(input.phone, input.code)); }
  catch (error) { next(error); }
}

export async function loginController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = loginSchema.parse(req.body);
    await run(res, () => login(input.identifier, input.password, req.ip, req.get('user-agent')));
  } catch (error) { next(error); }
}

export async function refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const input = refreshSchema.parse(req.body); await run(res, () => refreshSession(input.refreshToken, req.ip, req.get('user-agent'))); }
  catch (error) { next(error); }
}

export async function logoutController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const input = refreshSchema.parse(req.body); await run(res, async () => { await logout(input.refreshToken); return { loggedOut: true }; }); }
  catch (error) { next(error); }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = resetRequestSchema.parse(req.body);
    await run(res, async () => { await requestPasswordReset(input.identifier); return { message: 'If the account exists, a reset OTP has been issued.' }; });
  } catch (error) { next(error); }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = resetConfirmSchema.parse(req.body);
    await run(res, async () => { await confirmPasswordReset(input.identifier, input.code, input.newPassword); return { reset: true }; });
  } catch (error) { next(error); }
}
