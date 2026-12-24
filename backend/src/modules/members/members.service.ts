import { PoolClient } from 'pg';
import { withTransaction, pool } from '../../config/database';
import { AppError } from '../../utils/AppError';

async function audit(client: PoolClient, userId: string, action: string, entityId: string, details: object): Promise<void> {
  await client.query(
    `INSERT INTO audit_logs (user_id,action,entity_type,entity_id,details)
     VALUES ($1,$2,'membership_application',$3,$4::jsonb)`,
    [userId, action, entityId, JSON.stringify(details)],
  );
}

export async function listApplications(status?: string) {
  const allowed = ['submitted', 'under_review', 'information_requested', 'approved', 'rejected'];
  if (status && !allowed.includes(status)) throw new AppError(400, 'INVALID_STATUS', 'Application status is invalid.');
  const result = await pool.query(
    `SELECT a.id,a.reference_number,a.status,a.submitted_at,m.full_name,m.phone,m.email,
            m.phone_verified_at,m.identification_type,m.identification_number,m.status AS member_status,
            m.membership_number
       FROM membership_applications a
       JOIN members m ON m.id=a.member_id
       ${status ? 'WHERE a.status=$1' : ''}
       ORDER BY a.submitted_at DESC LIMIT 500`,
    status ? [status] : [],
  );
  return result.rows;
}

export async function approveApplication(applicationId: string, adminUserId: string, reason?: string) {
  return withTransaction(async (client) => {
    const application = await client.query<{
      id: string; status: string; member_id: string; full_name: string; phone: string; email: string;
      pending_password_hash: string | null; phone_verified_at: Date | null;
    }>(
      `SELECT a.id,a.status,a.member_id,m.full_name,m.phone,m.email,m.pending_password_hash,m.phone_verified_at
         FROM membership_applications a
         JOIN members m ON m.id=a.member_id
        WHERE a.id=$1 FOR UPDATE OF a`,
      [applicationId],
    );
    if (!application.rowCount) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Membership application not found.');
    const record = application.rows[0];
    if (record.status === 'approved') throw new AppError(409, 'ALREADY_APPROVED', 'This application is already approved.');
    if (record.status === 'rejected') throw new AppError(409, 'APPLICATION_REJECTED', 'This application was rejected.');
    if (!record.phone_verified_at) throw new AppError(409, 'PHONE_NOT_VERIFIED', 'The applicant phone has not been verified.');
    if (!record.pending_password_hash) throw new AppError(409, 'PASSWORD_NOT_AVAILABLE', 'Applicant password is unavailable.');

    const year = new Date().getUTCFullYear();
    const counter = await client.query<{ last_number: number }>(
      `INSERT INTO membership_number_counters (year_value,last_number)
       VALUES ($1,1)
       ON CONFLICT (year_value)
       DO UPDATE SET last_number=membership_number_counters.last_number+1
       RETURNING last_number`,
      [year],
    );
    const sequence = counter.rows[0].last_number;
    const membershipNumber = `SAMCOS/${year}/${String(sequence).padStart(4, '0')}`;

    const existingUser = await client.query<{ id: string }>(
      `SELECT id FROM users WHERE lower(email)=lower($1) OR phone=$2 LIMIT 1`,
      [record.email, record.phone],
    );
    if (existingUser.rowCount) throw new AppError(409, 'USER_ALREADY_EXISTS', 'A login account already exists for this applicant.');

    const user = await client.query<{ id: string }>(
      `INSERT INTO users (user_type,full_name,email,phone,password_hash,is_active,phone_verified_at)
       VALUES ('member',$1,$2,$3,$4,true,now()) RETURNING id`,
      [record.full_name, record.email, record.phone, record.pending_password_hash],
    );

    await client.query(
      `INSERT INTO user_roles (user_id,role_id,assigned_by)
       SELECT $1,id,$2 FROM roles WHERE code='member'`,
      [user.rows[0].id, adminUserId],
    );

    await client.query(
      `UPDATE members SET user_id=$2,membership_number=$3,status='active',phone_verified_at=COALESCE(phone_verified_at,now()),joined_at=CURRENT_DATE,pending_password_hash=NULL
       WHERE id=$1`,
      [record.member_id, user.rows[0].id, membershipNumber],
    );
    await client.query(
      `UPDATE membership_applications SET status='approved',reviewed_by=$2,reviewed_at=now(),decided_by=$2,decided_at=now(),decision_reason=$3
       WHERE id=$1`,
      [applicationId, adminUserId, reason ?? null],
    );

    await audit(client, adminUserId, 'member.approved', applicationId, { membershipNumber, memberId: record.member_id });

    return { applicationId, status: 'approved', membershipNumber, loginEnabled: true };
  });
}

export async function rejectApplication(applicationId: string, adminUserId: string, reason: string) {
  return withTransaction(async (client) => {
    const application = await client.query<{ status: string; member_id: string }>(
      `SELECT status,member_id FROM membership_applications WHERE id=$1 FOR UPDATE`,
      [applicationId],
    );
    if (!application.rowCount) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Membership application not found.');
    if (application.rows[0].status === 'approved') throw new AppError(409, 'ALREADY_APPROVED', 'An approved application cannot be rejected.');

    await client.query(
      `UPDATE membership_applications SET status='rejected',reviewed_by=$2,reviewed_at=now(),decided_by=$2,decided_at=now(),decision_reason=$3 WHERE id=$1`,
      [applicationId, adminUserId, reason],
    );
    await client.query(
      `UPDATE members SET status='rejected',status_reason=$2,pending_password_hash=NULL WHERE id=$1`,
      [application.rows[0].member_id, reason],
    );
    await audit(client, adminUserId, 'member.rejected', applicationId, { reason });
    return { applicationId, status: 'rejected' };
  });
}

export async function getStaffOverview() {
  const counts = await pool.query<{ registered_members: string; pending_applications: string; approved_members: string; rejected_applications: string }>(
    `SELECT
       (SELECT count(*) FROM members WHERE status='active')::text AS registered_members,
       (SELECT count(*) FROM membership_applications WHERE status IN ('submitted','under_review','information_requested'))::text AS pending_applications,
       (SELECT count(*) FROM membership_applications WHERE status='approved')::text AS approved_members,
       (SELECT count(*) FROM membership_applications WHERE status='rejected')::text AS rejected_applications`,
  );

  const recent = await pool.query(
    `SELECT a.id,a.action,a.entity_type,a.entity_id,a.details,a.created_at,u.full_name AS actor_name
       FROM audit_logs a
       LEFT JOIN users u ON u.id=a.user_id
      WHERE a.action IN ('member.approved','member.rejected','login.failed','password_reset.completed')
      ORDER BY a.created_at DESC LIMIT 8`,
  );

  return {
    statistics: {
      registeredMembers: Number(counts.rows[0].registered_members),
      pendingApplications: Number(counts.rows[0].pending_applications),
      approvedMembers: Number(counts.rows[0].approved_members),
      rejectedApplications: Number(counts.rows[0].rejected_applications),
    },
    recentActivity: recent.rows,
  };
}

export async function getOwnMembershipStatus(identity: string, userType: 'member' | 'applicant') {
  const result = userType === 'applicant'
    ? await pool.query(
        `SELECT a.id,a.reference_number,a.status,a.submitted_at,a.decision_reason,
                m.phone_verified_at,m.status AS member_status,m.membership_number,m.full_name,m.email,m.phone,
                m.residential_address,m.occupation,m.date_of_birth,m.gender,
                m.next_of_kin_name,m.next_of_kin_phone,m.next_of_kin_relationship,
                m.identification_type,m.identification_number,m.joined_at
           FROM membership_applications a
           JOIN members m ON m.id=a.member_id
          WHERE m.id=$1
          ORDER BY a.submitted_at DESC LIMIT 1`,
        [identity],
      )
    : await pool.query(
        `SELECT a.id,a.reference_number,a.status,a.submitted_at,a.decision_reason,
                m.phone_verified_at,m.status AS member_status,m.membership_number,m.full_name,m.email,m.phone,
                m.residential_address,m.occupation,m.date_of_birth,m.gender,
                m.next_of_kin_name,m.next_of_kin_phone,m.next_of_kin_relationship,
                m.identification_type,m.identification_number,m.joined_at
           FROM members m
           LEFT JOIN LATERAL (
             SELECT id,reference_number,status,submitted_at,decision_reason
               FROM membership_applications
              WHERE member_id=m.id
              ORDER BY submitted_at DESC LIMIT 1
           ) a ON true
          WHERE m.user_id=$1 AND m.status='active' LIMIT 1`,
        [identity],
      );

  if (!result.rowCount) throw new AppError(404, 'MEMBERSHIP_STATUS_NOT_FOUND', 'Membership application status was not found.');
  return result.rows[0];
}

export async function getOwnMemberDashboard(userId: string) {
  const result = await pool.query(
    `SELECT m.id,m.full_name,m.membership_number,m.status,m.status_reason,m.phone,m.email,
            m.residential_address,m.occupation,m.date_of_birth,m.gender,
            m.next_of_kin_name,m.next_of_kin_phone,m.next_of_kin_relationship,
            m.identification_type,m.identification_number,m.joined_at,
            a.reference_number,a.status AS application_status,a.submitted_at,a.decision_reason
       FROM members m
       LEFT JOIN LATERAL (
         SELECT reference_number,status,submitted_at,decision_reason
           FROM membership_applications
          WHERE member_id=m.id
          ORDER BY submitted_at DESC LIMIT 1
       ) a ON true
      WHERE m.user_id=$1 AND m.status='active'
      LIMIT 1`,
    [userId],
  );
  if (!result.rowCount) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Approved member record was not found.');

  return {
    profile: result.rows[0],
    accountOverview: {
      savingsBalance: null,
      shareBalance: null,
      totalContributions: null,
      availability: 'not_implemented',
    },
    recentTransactions: [],
    notifications: [],
  };
}
