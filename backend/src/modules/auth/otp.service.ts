import crypto from 'crypto';
import { PoolClient } from 'pg';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';

export type OtpPurpose = 'registration' | 'password_reset' | 'staff_password_reset';

export function hashOtp(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

export function generateOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export async function issueOtp(
  client: PoolClient,
  phone: string,
  purpose: OtpPurpose,
  target: { memberId?: string; userId?: string },
  resend: boolean = false,
): Promise<void> {
  if ((!target.memberId && !target.userId) || (target.memberId && target.userId)) {
    throw new Error('INVALID_OTP_TARGET');
  }

  const targetWhere = target.memberId
    ? 'member_id=$1'
    : 'user_id=$1';
  const targetId = target.memberId ?? target.userId!;

  const latest = await client.query(
    `SELECT resend_allowed_at, consumed_at, invalidated_at
       FROM phone_verification_otps
      WHERE ${targetWhere} AND purpose=$2
      ORDER BY created_at DESC LIMIT 1`,
    [targetId, purpose],
  );

  if (resend && latest.rows[0] && latest.rows[0].consumed_at === null && latest.rows[0].invalidated_at === null) {
    if (new Date(latest.rows[0].resend_allowed_at).getTime() > Date.now()) {
      throw new Error('OTP_RESEND_COOLDOWN');
    }
  }

  await client.query(
    `UPDATE phone_verification_otps SET invalidated_at=now()
      WHERE ${targetWhere} AND purpose=$2 AND consumed_at IS NULL AND invalidated_at IS NULL`,
    [targetId, purpose],
  );

  const code = generateOtp();
  if (target.memberId) {
    await client.query(
      `INSERT INTO phone_verification_otps
         (member_id, phone, purpose, code_hash, expires_at, resend_allowed_at, max_attempts)
       VALUES ($1,$2,$3,$4,now()+($5||' minutes')::interval,
               now()+($6||' seconds')::interval,$7)`,
      [target.memberId, phone, purpose, hashOtp(code), env.OTP_TTL_MINUTES, env.OTP_RESEND_COOLDOWN_SECONDS, env.OTP_MAX_ATTEMPTS],
    );
  } else {
    await client.query(
      `INSERT INTO phone_verification_otps
         (user_id, phone, purpose, code_hash, expires_at, resend_allowed_at, max_attempts)
       VALUES ($1,$2,$3,$4,now()+($5||' minutes')::interval,
               now()+($6||' seconds')::interval,$7)`,
      [target.userId, phone, purpose, hashOtp(code), env.OTP_TTL_MINUTES, env.OTP_RESEND_COOLDOWN_SECONDS, env.OTP_MAX_ATTEMPTS],
    );
  }

  if (env.NODE_ENV !== 'production') {
    logger.warn(`[DEV OTP] Phone ${phone}: ${code} (purpose: ${purpose}, expires in ${env.OTP_TTL_MINUTES} minutes)`);
  }
}
