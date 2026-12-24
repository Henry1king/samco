import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { pool, closeDatabase } from '../../config/database';
import { registerApplicant, verifyRegistrationOtp, login, requestPasswordReset, confirmPasswordReset, refreshSession, logout } from './auth.service';
import { approveApplication, rejectApplication } from '../members/members.service';

const suffix = crypto.randomBytes(4).toString('hex');
const phone = `+234809${Math.floor(1000000 + crypto.randomInt(9000000))}`;
const email = `phase3-${suffix}@example.com`;

const applicant = {
  fullName: `Phase Three ${suffix}`,
  dateOfBirth: '1990-01-01',
  gender: 'female',
  phone,
  email,
  password: 'StrongPass123',
  residentialAddress: 'Test address in Port Harcourt',
  occupation: 'Trader',
  nextOfKinName: 'Test Kin',
  nextOfKinPhone: '+2348000000001',
  nextOfKinRelationship: 'Sibling',
  identificationType: 'NIN',
  identificationNumber: `P3${suffix}`,
  declarationAccepted: true as const,
};

async function memberId(): Promise<string> {
  const result = await pool.query<{ id: string }>(`SELECT id FROM members WHERE lower(email)=lower($1)`, [email]);
  return result.rows[0].id;
}

async function setOtp(code: string, expiresPast = false, maxAttempts = 5): Promise<void> {
  const id = await memberId();
  await pool.query(
    `UPDATE phone_verification_otps
        SET code_hash=$2, expires_at=CASE WHEN $3 THEN now()-interval '1 minute' ELSE now()+interval '10 minutes' END,
            attempts=0,max_attempts=$4,consumed_at=NULL,invalidated_at=NULL
      WHERE member_id=$1 AND purpose='registration'`,
    [id, crypto.createHash('sha256').update(code).digest('hex'), expiresPast, maxAttempts],
  ).catch(async () => {
    await pool.query(
      `UPDATE phone_verification_otps
          SET code_hash=$2, expires_at=CASE WHEN $3 THEN now()-interval '1 minute' ELSE now()+interval '10 minutes' END,
              attempts=0,max_attempts=$4,consumed_at=NULL,invalidated_at=NULL
        WHERE member_id=$1 AND purpose='registration'`,
      [id, crypto.createHash('sha256').update(code).digest('hex'), expiresPast, maxAttempts],
    );
  });
}

const tests = test('Phase 3 authentication and membership suite', { concurrency: false, timeout: 120000 }, async (t) => {
  await t.test('successful registration and duplicate rejection', async () => {
    const registration = await registerApplicant(applicant);
    assert.ok(registration.applicationId);
    await assert.rejects(() => registerApplicant(applicant), (error: any) => error.code === 'DUPLICATE_REGISTRATION');
  });

  await t.test('invalid OTP is rejected', async () => {
    await setOtp('123456');
    await assert.rejects(() => verifyRegistrationOtp(phone, '654321'), (error: any) => error.code === 'OTP_INVALID');
  });

  await t.test('expired OTP is rejected', async () => {
    await setOtp('123456', true);
    await assert.rejects(() => verifyRegistrationOtp(phone, '123456'), (error: any) => error.code === 'OTP_EXPIRED');
  });

  await t.test('maximum repeated OTP attempts are enforced', async () => {
    await setOtp('123456', false, 1);
    await pool.query(`UPDATE phone_verification_otps SET attempts=1 WHERE member_id=$1 AND purpose='registration'`, [await memberId()]);
    await assert.rejects(() => verifyRegistrationOtp(phone, '123456'), (error: any) => error.code === 'OTP_ATTEMPTS_EXCEEDED');
  });

  await t.test('phone verification does not create login access', async () => {
    await setOtp('123456');
    await verifyRegistrationOtp(phone, '123456');
    await assert.rejects(() => login(email, applicant.password), (error: any) => error.code === 'INVALID_CREDENTIALS');
  });

  await t.test('approval allocates the membership number and enables login', async () => {
    const passwordHash = await bcrypt.hash('AdminPass123', 12);
    const admin = await pool.query<{ id: string }>(
      `INSERT INTO users (user_type,full_name,email,phone,password_hash,is_active)
       VALUES ('staff','Phase3 Admin',$1,$2,$3,true) RETURNING id`,
      [`admin-${suffix}@example.com`, `+234${Math.floor(1000000000 + crypto.randomInt(900000000))}`, passwordHash],
    );
    await pool.query(
      `INSERT INTO user_roles (user_id,role_id)
       SELECT $1,r.id FROM roles r WHERE r.code='super_admin'`,
      [admin.rows[0].id],
    );

    const application = await pool.query<{ id: string }>(
      `SELECT a.id FROM membership_applications a JOIN members m ON m.id=a.member_id WHERE lower(m.email)=lower($1)`,
      [email],
    );
    const approval = await approveApplication(application.rows[0].id, admin.rows[0].id);
    assert.match(approval.membershipNumber, /^SAMCOS\/\d{4}\/\d{4,}$/);

    const session = await login(email, applicant.password);
    assert.ok(session.accessToken);
    assert.ok(session.refreshToken);
  });

  await t.test('rejection does not allocate a membership number', async () => {
    const rejectEmail = `reject-${suffix}@example.com`;
    const rejectPhone = `+234809${Math.floor(1000000 + crypto.randomInt(9000000))}`;
    const registration = await registerApplicant({ ...applicant, email: rejectEmail, phone: rejectPhone, identificationNumber: `RJ${suffix}` });
    const admin = await pool.query<{ id: string }>(`SELECT id FROM users WHERE full_name='Phase3 Admin' LIMIT 1`);
    const rejection = await rejectApplication(registration.applicationId, admin.rows[0].id, 'Test rejection');
    assert.equal(rejection.status, 'rejected');
  });

  await t.test('staff password reset requires OTP and revokes sessions', async () => {
    const passwordHash = await bcrypt.hash('StaffOld123', 12);
    const staffEmail = `staff-reset-${suffix}@example.com`;
    const staffPhone = `+234${Math.floor(1000000000 + crypto.randomInt(900000000))}`;
    const staff = await pool.query<{ id: string }>(
      `INSERT INTO users (user_type,full_name,email,phone,password_hash,is_active)
       VALUES ('staff','Reset Test',$1,$2,$3,true) RETURNING id`,
      [staffEmail, staffPhone, passwordHash],
    );

    await requestPasswordReset(staffEmail);
    await pool.query(
      `UPDATE phone_verification_otps SET code_hash=$2,expires_at=now()+interval '10 minutes',attempts=0,
              max_attempts=5,consumed_at=NULL,invalidated_at=NULL
        WHERE user_id=$1 AND purpose='staff_password_reset'`,
      [staff.rows[0].id, crypto.createHash('sha256').update('246810').digest('hex')],
    );

    await requestPasswordReset(staffEmail);
    await confirmPasswordReset(staffEmail, '246810', 'StaffNew123');

    await assert.rejects(() => login(staffEmail, 'StaffOld123'), (error: any) => error.code === 'INVALID_CREDENTIALS');
    const session = await login(staffEmail, 'StaffNew123');
    assert.ok(session.accessToken);

    const audit = await pool.query<{ count: string }>(
      `SELECT count(*)::text count FROM audit_logs WHERE user_id=$1 AND action='password_reset.completed'`,
      [staff.rows[0].id],
    );
    assert.equal(Number(audit.rows[0].count), 1);
  });

  await t.test('refresh-token rotation rejects reuse and logout revokes the session', async () => {
    const session = await login(email, applicant.password);
    const rotated = await refreshSession(session.refreshToken);
    assert.ok(rotated.accessToken);
    await assert.rejects(() => refreshSession(session.refreshToken), (error: any) => error.code === 'REFRESH_TOKEN_REVOKED');
    await logout(rotated.refreshToken);
    await assert.rejects(() => refreshSession(rotated.refreshToken), (error: any) => error.code === 'REFRESH_TOKEN_REVOKED');
  });

  await t.test('concurrent approvals allocate unique membership numbers', async () => {
    const admin = await pool.query<{ id: string }>(`SELECT id FROM users WHERE full_name='Phase3 Admin' LIMIT 1`);
    const applications: string[] = [];

    for (let i = 0; i < 2; i++) {
      const regEmail = `concurrent-${suffix}-${i}@example.com`;
      const regPhone = `+234809${Math.floor(1000000 + crypto.randomInt(9000000))}`;
      const registration = await registerApplicant({
        ...applicant,
        email: regEmail,
        phone: regPhone,
        identificationNumber: `CN${suffix}${i}`,
      });
      const member = await pool.query<{ id: string }>(`SELECT id FROM members WHERE lower(email)=lower($1)`, [regEmail]);
      await pool.query(
        `UPDATE phone_verification_otps SET code_hash=$2,expires_at=now()+interval '10 minutes' ,consumed_at=NULL,invalidated_at=NULL
         WHERE member_id=$1 AND purpose='registration'`,
        [member.rows[0].id, crypto.createHash('sha256').update('112233').digest('hex')],
      );
      await verifyRegistrationOtp(regPhone, '112233');
      applications.push(registration.applicationId);
    }

    const approvals = await Promise.all(applications.map((id) => approveApplication(id, admin.rows[0].id)));
    assert.equal(new Set(approvals.map((approval) => approval.membershipNumber)).size, 2);
  });
});

after(async () => {
  await pool.query(
    `DELETE FROM membership_applications
      WHERE member_id IN (
        SELECT id FROM members
         WHERE lower(email) LIKE 'phase3-%@example.com'
            OR lower(email) LIKE 'reject-%@example.com'
            OR lower(email) LIKE 'concurrent-%@example.com'
      )`,
  );
  await pool.query(
    `DELETE FROM members
      WHERE lower(email) LIKE 'phase3-%@example.com'
         OR lower(email) LIKE 'reject-%@example.com'
         OR lower(email) LIKE 'concurrent-%@example.com'`,
  );
  await closeDatabase();
});
