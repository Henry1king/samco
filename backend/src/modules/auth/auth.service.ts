import bcrypt from 'bcryptjs';
import jwt, { JwtPayload } from 'jsonwebtoken';
import crypto from 'crypto';
import { pool, withTransaction } from '../../config/database';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { issueOtp, hashOtp } from './otp.service';

export type RegistrationInput = {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string;
  password: string;
  residentialAddress: string;
  occupation: string;
  nextOfKinName: string;
  nextOfKinPhone?: string;
  nextOfKinRelationship?: string;
  identificationType: string;
  identificationNumber: string;
  declarationAccepted: true;
};

function normalizePhone(phone: string): string {
  const digits = phone.replace(/[^0-9+]/g, '');
  return digits.startsWith('+') ? digits : `+${digits}`;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function permissionsForUser(userId: string): Promise<string[]> {
  const result = await pool.query<{ code: string }>(
    `SELECT DISTINCT p.code
       FROM user_roles ur
       JOIN role_permissions rp ON rp.role_id=ur.role_id
       JOIN permissions p ON p.id=rp.permission_id
      WHERE ur.user_id=$1`,
    [userId],
  );
  return result.rows.map((row) => row.code);
}

export async function registerApplicant(input: RegistrationInput): Promise<{ applicationId: string; referenceNumber: string; status: string }> {
  const phone = normalizePhone(input.phone);
  const passwordHash = await bcrypt.hash(input.password, 12);

  return withTransaction(async (client) => {
    const duplicate = await client.query(
      `SELECT 1 FROM members WHERE phone=$1 OR lower(email)=lower($2)
         OR (identification_type=$3 AND identification_number=$4) LIMIT 1`,
      [phone, input.email, input.identificationType, input.identificationNumber],
    );
    if (duplicate.rowCount) throw new AppError(409, 'DUPLICATE_REGISTRATION', 'A registration already exists for that phone, email or identification number.');

    const member = await client.query<{ id: string }>(
      `INSERT INTO members
       (status, full_name, date_of_birth, gender, phone, email, residential_address, occupation,
        next_of_kin_name, next_of_kin_phone, next_of_kin_relationship, identification_type,
        identification_number, declaration_accepted_at, pending_password_hash)
       VALUES ('applicant',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,now(),$13)
       RETURNING id`,
      [input.fullName, input.dateOfBirth, input.gender, phone, input.email.trim(), input.residentialAddress,
       input.occupation, input.nextOfKinName, input.nextOfKinPhone ?? null, input.nextOfKinRelationship ?? null,
       input.identificationType, input.identificationNumber, passwordHash],
    );

    const application = await client.query<{ id: string; reference_number: string }>(
      `INSERT INTO membership_applications (member_id, status)
       VALUES ($1,'submitted') RETURNING id, reference_number`,
      [member.rows[0].id],
    );

    await issueOtp(client, phone, 'registration', { memberId: member.rows[0].id });

    return {
      applicationId: application.rows[0].id,
      referenceNumber: application.rows[0].reference_number,
      status: 'submitted',
    };
  });
}

export async function resendOtp(phone: string): Promise<void> {
  const normalized = normalizePhone(phone);
  await withTransaction(async (client) => {
    const member = await client.query<{ id: string }>(
      `SELECT id FROM members WHERE phone=$1 AND status='applicant' LIMIT 1`,
      [normalized],
    );
    if (!member.rowCount) throw new AppError(404, 'APPLICANT_NOT_FOUND', 'Applicant not found.');
    try {
      await issueOtp(client, normalized, 'registration', { memberId: member.rows[0].id }, true);
    } catch (error) {
      if ((error as Error).message === 'OTP_RESEND_COOLDOWN') {
        throw new AppError(429, 'OTP_RESEND_COOLDOWN', 'Please wait before requesting another OTP.');
      }
      throw error;
    }
  });
}

export async function verifyRegistrationOtp(phone: string, code: string): Promise<{ verified: true; applicationStatus: string; statusToken: string; expiresIn: number }> {
  const normalized = normalizePhone(phone);
  return withTransaction(async (client) => {
    const member = await client.query<{ id: string; phone_verified_at: Date | null }>(
      `SELECT id, phone_verified_at FROM members WHERE phone=$1 AND status='applicant' LIMIT 1`,
      [normalized],
    );
    if (!member.rowCount) throw new AppError(404, 'APPLICANT_NOT_FOUND', 'Applicant not found.');

    const otp = await client.query<{ id: string; code_hash: string; expires_at: Date; attempts: number; max_attempts: number; consumed_at: Date | null; invalidated_at: Date | null }>(
      `SELECT id, code_hash, expires_at, attempts, max_attempts, consumed_at, invalidated_at
         FROM phone_verification_otps
        WHERE member_id=$1 AND purpose='registration'
        ORDER BY created_at DESC LIMIT 1 FOR UPDATE`,
      [member.rows[0].id],
    );
    if (!otp.rowCount) throw new AppError(404, 'OTP_NOT_FOUND', 'No OTP exists for this applicant.');

    const record = otp.rows[0];
    if (record.consumed_at || record.invalidated_at) throw new AppError(410, 'OTP_INVALID', 'This OTP is no longer valid.');
    if (record.expires_at.getTime() <= Date.now()) throw new AppError(410, 'OTP_EXPIRED', 'This OTP has expired.');
    if (record.attempts >= record.max_attempts) throw new AppError(429, 'OTP_ATTEMPTS_EXCEEDED', 'Maximum OTP attempts exceeded.');

    if (record.code_hash !== hashOtp(code)) {
      await client.query(`UPDATE phone_verification_otps SET attempts=attempts+1 WHERE id=$1`, [record.id]);
      throw new AppError(400, 'OTP_INVALID', 'The OTP is invalid.');
    }

    await client.query(
      `UPDATE phone_verification_otps SET consumed_at=now(), attempts=attempts+1 WHERE id=$1`,
      [record.id],
    );
    await client.query(
      `UPDATE members SET phone_verified_at=now() WHERE id=$1`,
      [member.rows[0].id],
    );

    const statusToken = jwt.sign(
      { sub: member.rows[0].id, userType: 'applicant' },
      env.jwtAccessSecret,
      { expiresIn: '15m', issuer: 'samcos-api' },
    );

    return { verified: true, applicationStatus: 'submitted', statusToken, expiresIn: 900 };
  });
}

export async function login(identifier: string, password: string, ipAddress?: string, userAgent?: string) {
  const normalizedIdentifier = identifier.includes('@') ? identifier.trim().toLowerCase() : normalizePhone(identifier);
  const user = await pool.query<{
    id: string; user_type: 'member' | 'staff'; full_name: string; password_hash: string;
    is_active: boolean; failed_login_attempts: number; locked_until: Date | null;
  }>(
    `SELECT id,user_type,full_name,password_hash,is_active,failed_login_attempts,locked_until
       FROM users
      WHERE ($1 AND lower(email)=lower($2)) OR ($3 AND phone=$2)
      LIMIT 1`,
    [identifier.includes('@'), normalizedIdentifier, !identifier.includes('@')],
  );

  if (!user.rowCount) throw new AppError(401, 'INVALID_CREDENTIALS', 'Email/phone or password is incorrect.');
  const record = user.rows[0];
  if (!record.is_active) throw new AppError(403, 'ACCOUNT_INACTIVE', 'This account is inactive.');
  if (record.locked_until && record.locked_until.getTime() > Date.now()) throw new AppError(423, 'ACCOUNT_LOCKED', 'This account is temporarily locked.');

  const valid = await bcrypt.compare(password, record.password_hash);
  if (!valid) {
    const attempts = record.failed_login_attempts + 1;
    await pool.query(
      `UPDATE users SET failed_login_attempts=$2,
         locked_until=CASE WHEN $2>=10 THEN now()+interval '15 minutes' ELSE locked_until END
       WHERE id=$1`,
      [record.id, attempts],
    );
    await pool.query(
      `INSERT INTO audit_logs (user_id,action,entity_type,entity_id,details,ip_address,user_agent)
       VALUES ($1,'login.failed','user',$5::text,$2::jsonb,$3,$4)`,
      [record.id, JSON.stringify({ attempts }), ipAddress ?? null, userAgent ?? null, record.id],
    );
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email/phone or password is incorrect.');
  }

  if (record.user_type === 'member') {
    const member = await pool.query<{ status: string }>(
      `SELECT status FROM members WHERE user_id=$1 LIMIT 1`,
      [record.id],
    );
    if (!member.rowCount || member.rows[0].status !== 'active') {
      throw new AppError(403, 'MEMBERSHIP_NOT_APPROVED', 'Login is available only after membership approval.');
    }
  }

  const permissions = await permissionsForUser(record.id);
  const accessToken = jwt.sign(
    { sub: record.id, userType: record.user_type, permissions },
    env.jwtAccessSecret,
    { expiresIn: '15m', issuer: 'samcos-api' },
  );
  const refreshToken = crypto.randomBytes(48).toString('hex');

  await pool.query(
    `INSERT INTO user_sessions (user_id, refresh_token_hash, expires_at, ip_address, user_agent)
     VALUES ($1,$2,now()+interval '30 days',$3,$4)`,
    [record.id, hashToken(refreshToken), ipAddress ?? null, userAgent ?? null],
  );
  await pool.query(
    `UPDATE users SET failed_login_attempts=0, locked_until=NULL, last_login_at=now() WHERE id=$1`,
    [record.id],
  );
  await pool.query(
    `INSERT INTO audit_logs (user_id,action,entity_type,entity_id,details,ip_address,user_agent)
     VALUES ($1,'login.success','user',$5::text,$2::jsonb,$3,$4)`,
    [record.id, JSON.stringify({ userType: record.user_type }), ipAddress ?? null, userAgent ?? null, record.id],
  );

  return { accessToken, refreshToken, expiresIn: 900, user: { id: record.id, fullName: record.full_name, userType: record.user_type } };
}

export async function refreshSession(refreshToken: string, ipAddress?: string, userAgent?: string) {
  const oldHash = hashToken(refreshToken);
  return withTransaction(async (client) => {
    const session = await client.query<{ id: string; user_id: string; expires_at: Date; revoked_at: Date | null }>(
      `SELECT id,user_id,expires_at,revoked_at FROM user_sessions WHERE refresh_token_hash=$1 FOR UPDATE`,
      [oldHash],
    );
    if (!session.rowCount) throw new AppError(401, 'REFRESH_TOKEN_INVALID', 'Session is invalid.');
    const record = session.rows[0];
    if (record.revoked_at) throw new AppError(401, 'REFRESH_TOKEN_REVOKED', 'Session has been revoked.');
    if (record.expires_at.getTime() <= Date.now()) throw new AppError(401, 'REFRESH_TOKEN_EXPIRED', 'Session has expired.');

    const user = await client.query<{ id: string; user_type: 'member' | 'staff'; full_name: string; is_active: boolean }>(
      `SELECT id,user_type,full_name,is_active FROM users WHERE id=$1`,
      [record.user_id],
    );
    if (!user.rowCount || !user.rows[0].is_active) throw new AppError(403, 'ACCOUNT_INACTIVE', 'This account is inactive.');

    const permissions = await permissionsForUser(record.user_id);
    const accessToken = jwt.sign(
      { sub: record.user_id, userType: user.rows[0].user_type, permissions },
      env.jwtAccessSecret,
      { expiresIn: '15m', issuer: 'samcos-api' },
    );
    const newRefreshToken = crypto.randomBytes(48).toString('hex');
    const inserted = await client.query<{ id: string }>(
      `INSERT INTO user_sessions (user_id,refresh_token_hash,expires_at,ip_address,user_agent)
       VALUES ($1,$2,now()+interval '30 days',$3,$4) RETURNING id`,
      [record.user_id, hashToken(newRefreshToken), ipAddress ?? null, userAgent ?? null],
    );
    await client.query(
      `UPDATE user_sessions SET revoked_at=now(),replaced_by=$2,last_used_at=now() WHERE id=$1`,
      [record.id, inserted.rows[0].id],
    );

    return { accessToken, refreshToken: newRefreshToken, expiresIn: 900 };
  });
}

export async function logout(refreshToken: string): Promise<void> {
  const hash = hashToken(refreshToken);
  await withTransaction(async (client) => {
    const session = await client.query<{ user_id: string }>(
      `SELECT user_id FROM user_sessions WHERE refresh_token_hash=$1 AND revoked_at IS NULL LIMIT 1`,
      [hash],
    );
    await client.query(`UPDATE user_sessions SET revoked_at=now() WHERE refresh_token_hash=$1 AND revoked_at IS NULL`, [hash]);
    if (session.rowCount) {
      await client.query(
        `INSERT INTO audit_logs (user_id,action,entity_type,entity_id,details)
         VALUES ($1,'logout.success','session',$2::text,$3::jsonb)`,
        [session.rows[0].user_id, session.rows[0].user_id, JSON.stringify({})],
      );
    }
  });
}

export async function requestPasswordReset(identifier: string): Promise<void> {
  const normalized = identifier.includes('@') ? identifier.trim().toLowerCase() : normalizePhone(identifier);
  await withTransaction(async (client) => {
    const member = await client.query<{ id: string; phone: string }>(
      `SELECT m.id,m.phone FROM members m JOIN users u ON u.id=m.user_id
       WHERE u.is_active=true AND (lower(u.email)=lower($1) OR u.phone=$2) LIMIT 1`,
      [normalized, normalized],
    );
    if (member.rowCount) {
      await issueOtp(client, member.rows[0].phone, 'password_reset', { memberId: member.rows[0].id }, true).catch((error) => {
        if ((error as Error).message !== 'OTP_RESEND_COOLDOWN') throw error;
      });
      return;
    }

    const staff = await client.query<{ id: string; phone: string }>(
      `SELECT id,phone FROM users
       WHERE user_type='staff' AND is_active=true AND (lower(email)=lower($1) OR phone=$2)
       LIMIT 1`,
      [normalized, normalized],
    );
    if (!staff.rowCount) return;
    await issueOtp(client, staff.rows[0].phone, 'staff_password_reset', { userId: staff.rows[0].id }, true).catch((error) => {
      if ((error as Error).message !== 'OTP_RESEND_COOLDOWN') throw error;
    });
  });
}

export async function confirmPasswordReset(identifier: string, code: string, newPassword: string): Promise<void> {
  const normalized = identifier.includes('@') ? identifier.trim().toLowerCase() : normalizePhone(identifier);
  await withTransaction(async (client) => {
    const member = await client.query<{ id: string; user_id: string }>(
      `SELECT m.id,m.user_id FROM members m JOIN users u ON u.id=m.user_id
       WHERE u.is_active=true AND (lower(u.email)=lower($1) OR u.phone=$2) LIMIT 1`,
      [normalized, normalized],
    );

    let targetUserId: string;
    let targetMemberId: string | undefined;
    let purpose: 'password_reset' | 'staff_password_reset';

    if (member.rowCount) {
      targetUserId = member.rows[0].user_id;
      targetMemberId = member.rows[0].id;
      purpose = 'password_reset';
    } else {
      const staff = await client.query<{ id: string }>(
        `SELECT id FROM users
         WHERE user_type='staff' AND is_active=true AND (lower(email)=lower($1) OR phone=$2)
         LIMIT 1`,
        [normalized, normalized],
      );
      if (!staff.rowCount) throw new AppError(400, 'RESET_INVALID', 'Password reset could not be completed.');
      targetUserId = staff.rows[0].id;
      purpose = 'staff_password_reset';
    }

    const otp = targetMemberId
      ? await client.query<{ id: string; code_hash: string; expires_at: Date; attempts: number; max_attempts: number; consumed_at: Date | null; invalidated_at: Date | null }>(
          `SELECT id,code_hash,expires_at,attempts,max_attempts,consumed_at,invalidated_at
           FROM phone_verification_otps
           WHERE member_id=$1 AND purpose=$2
           ORDER BY created_at DESC LIMIT 1 FOR UPDATE`,
          [targetMemberId, purpose],
        )
      : await client.query<{ id: string; code_hash: string; expires_at: Date; attempts: number; max_attempts: number; consumed_at: Date | null; invalidated_at: Date | null }>(
          `SELECT id,code_hash,expires_at,attempts,max_attempts,consumed_at,invalidated_at
           FROM phone_verification_otps
           WHERE user_id=$1 AND purpose=$2
           ORDER BY created_at DESC LIMIT 1 FOR UPDATE`,
          [targetUserId, purpose],
        );

    if (!otp.rowCount) throw new AppError(400, 'RESET_INVALID', 'Password reset could not be completed.');
    const record = otp.rows[0];
    if (record.consumed_at || record.invalidated_at || record.expires_at.getTime() <= Date.now()) {
      throw new AppError(410, 'RESET_INVALID', 'Password reset OTP is invalid or expired.');
    }
    if (record.attempts >= record.max_attempts) {
      throw new AppError(429, 'OTP_ATTEMPTS_EXCEEDED', 'Maximum OTP attempts exceeded.');
    }
    if (record.code_hash !== hashOtp(code)) {
      await client.query(`UPDATE phone_verification_otps SET attempts=attempts+1 WHERE id=$1`, [record.id]);
      throw new AppError(400, 'RESET_INVALID', 'Password reset OTP is invalid.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await client.query(
      `UPDATE users SET password_hash=$2,password_changed_at=now(),failed_login_attempts=0,locked_until=NULL WHERE id=$1`,
      [targetUserId, passwordHash],
    );
    await client.query(`UPDATE phone_verification_otps SET consumed_at=now(),attempts=attempts+1 WHERE id=$1`, [record.id]);
    await client.query(`UPDATE user_sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL`, [targetUserId]);
    await client.query(
      `INSERT INTO audit_logs (user_id,action,entity_type,entity_id,details)
       VALUES ($1,'password_reset.completed','user',$3::text,$2::jsonb)`,
      [targetUserId, JSON.stringify({ userType: targetMemberId ? 'member' : 'staff' }), targetUserId],
    );
  });
}
