import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { register, resend, verify, loginController, refresh, logoutController, forgotPassword, resetPassword } from './auth.controller';

export const authRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many login attempts. Please wait before trying again.' } },
});

const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5, // limit each IP to 5 requests per windowMs
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many reset attempts. Please wait before trying again.' } },
});

authRouter.post('/register', register);
authRouter.post('/otp/resend', resend);
authRouter.post('/otp/verify', verify);
authRouter.post('/login', loginLimiter, loginController);
authRouter.post('/session/refresh', refresh);
authRouter.post('/logout', logoutController);
authRouter.post('/password-reset/request', resetLimiter, forgotPassword);
authRouter.post('/password-reset/confirm', resetLimiter, resetPassword);
