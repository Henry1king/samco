/**
 * env.ts - Reads and VALIDATES settings from the ".env" file.
 * If a required setting is missing or wrong, the server refuses to start
 * and tells you exactly what to fix. This prevents confusing errors later.
 */
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const booleanFromString = z
  .enum(['true', 'false'])
  .default('false')
  .transform((value) => value === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required, e.g. postgresql://user:password@localhost:5432/samcos_db'),
  DB_SSL: booleanFromString,
  DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  JWT_ACCESS_SECRET: z.string().optional(),
  JWT_REFRESH_SECRET: z.string().optional(),
  OTP_TTL_MINUTES: z.coerce.number().int().min(1).max(60).default(10),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().min(15).max(3600).default(60),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(20).default(5),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('\nInvalid or missing environment settings in backend/.env:\n');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  console.error('\nCopy ".env.example" to ".env" and fill in the values.\n');
  process.exit(1);
}

if (parsed.data.NODE_ENV === 'production' && (!parsed.data.JWT_ACCESS_SECRET || !parsed.data.JWT_REFRESH_SECRET)) {
  console.error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET are required when NODE_ENV=production.');
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === 'production',
  corsOrigins: parsed.data.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean),
  jwtAccessSecret: parsed.data.JWT_ACCESS_SECRET ?? (parsed.data.NODE_ENV === 'production' ? '' : 'samcos-development-access-secret-change-me'),
  jwtRefreshSecret: parsed.data.JWT_REFRESH_SECRET ?? (parsed.data.NODE_ENV === 'production' ? '' : 'samcos-development-refresh-secret-change-me'),
};
