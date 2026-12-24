/**
 * verify.ts - Proves the database's financial safety rules really work.
 * Run with:  npm run db:verify
 *
 * Every check runs inside a transaction that is ALWAYS rolled back,
 * so no test data is ever left in your database.
 */
import { pool, closeDatabase } from '../config/database';
import { PoolClient } from 'pg';

type Check = { name: string; run: (c: PoolClient) => Promise<void>; expectError?: RegExp };

async function seedBasics(c: PoolClient) {
  const user = await c.query(
    `INSERT INTO users (user_type, full_name, email, phone, password_hash)
     VALUES ('staff','Test Accountant','t@example.com','+2348000000000','not-a-real-hash') RETURNING id`);
  const member = await c.query(
    `INSERT INTO members (full_name, date_of_birth, gender, phone, email, residential_address, occupation,
                          next_of_kin_name, identification_type, identification_number)
     VALUES ('Test Member','1990-01-01','female','+2348111111111','m@example.com','Port Harcourt','Trader',
             'Kin','NIN','12345678901') RETURNING id`);
  const accts = await c.query(`SELECT id, code FROM ledger_accounts WHERE code IN ('1000','3000')`);
  const bank = accts.rows.find((a) => a.code === '1000').id;
  const shareCapital = accts.rows.find((a) => a.code === '3000').id;
  return { userId: user.rows[0].id as string, memberId: member.rows[0].id as string, bank, shareCapital };
}

async function insertPayment(c: PoolClient, memberId: string, ref: string) {
  await c.query(
    `INSERT INTO payment_notifications (member_id, payment_category, declared_amount, transfer_date, bank_used, bank_reference)
     VALUES ($1,'savings',5000,'2026-01-01','GTBank',$2)`, [memberId, ref]);
}

const checks: Check[] = [
  {
    name: 'Seed data exists (10 roles, chart of accounts, settings)',
    run: async (c) => {
      const r = await c.query(`SELECT (SELECT count(*) FROM roles) roles, (SELECT count(*) FROM ledger_accounts) accts,
                                      (SELECT count(*) FROM system_settings) settings`);
      if (+r.rows[0].roles !== 10 || +r.rows[0].accts < 8 || +r.rows[0].settings < 10) throw new Error('seed data missing');
    },
  },
  {
    name: 'A balanced journal is accepted',
    run: async (c) => {
      const s = await seedBasics(c);
      const j = await c.query(`INSERT INTO journals (journal_date, description, created_by) VALUES (now(), 'ok', $1) RETURNING id`, [s.userId]);
      await c.query(`INSERT INTO journal_lines (journal_id, ledger_account_id, debit) VALUES ($1,$2,5000)`, [j.rows[0].id, s.bank]);
      await c.query(`INSERT INTO journal_lines (journal_id, ledger_account_id, credit) VALUES ($1,$2,5000)`, [j.rows[0].id, s.shareCapital]);
      await c.query('SET CONSTRAINTS ALL IMMEDIATE'); // force the balance check now
    },
  },
  {
    name: 'An UNBALANCED journal is rejected',
    expectError: /not balanced/,
    run: async (c) => {
      const s = await seedBasics(c);
      const j = await c.query(`INSERT INTO journals (journal_date, description, created_by) VALUES (now(), 'bad', $1) RETURNING id`, [s.userId]);
      await c.query(`INSERT INTO journal_lines (journal_id, ledger_account_id, debit) VALUES ($1,$2,5000)`, [j.rows[0].id, s.bank]);
      await c.query(`INSERT INTO journal_lines (journal_id, ledger_account_id, credit) VALUES ($1,$2,4000)`, [j.rows[0].id, s.shareCapital]);
      await c.query('SET CONSTRAINTS ALL IMMEDIATE');
    },
  },
  {
    name: 'A posted journal cannot be deleted',
    expectError: /permanent/,
    run: async (c) => {
      const s = await seedBasics(c);
      const j = await c.query(`INSERT INTO journals (journal_date, description, created_by) VALUES (now(), 'x', $1) RETURNING id`, [s.userId]);
      await c.query(`DELETE FROM journals WHERE id = $1`, [j.rows[0].id]);
    },
  },
  {
    name: 'A posted journal line cannot be edited',
    expectError: /permanent/,
    run: async (c) => {
      const s = await seedBasics(c);
      const j = await c.query(`INSERT INTO journals (journal_date, description, created_by) VALUES (now(), 'x', $1) RETURNING id`, [s.userId]);
      await c.query(`INSERT INTO journal_lines (journal_id, ledger_account_id, debit) VALUES ($1,$2,100)`, [j.rows[0].id, s.bank]);
      await c.query(`INSERT INTO journal_lines (journal_id, ledger_account_id, credit) VALUES ($1,$2,100)`, [j.rows[0].id, s.shareCapital]);
      await c.query(`UPDATE journal_lines SET debit = 999 WHERE journal_id = $1 AND debit > 0`, [j.rows[0].id]);
    },
  },
  {
    name: 'Duplicate bank reference is blocked (even with different spacing/case)',
    expectError: /payment_notifications_bank_ref_unique/,
    run: async (c) => {
      const s = await seedBasics(c);
      await insertPayment(c, s.memberId, 'abc 123 xyz');
      await insertPayment(c, s.memberId, 'ABC123XYZ');
    },
  },
  {
    name: 'A rejected payment frees its bank reference for a corrected resubmission',
    run: async (c) => {
      const s = await seedBasics(c);
      await insertPayment(c, s.memberId, 'REF-1');
      await c.query(`UPDATE payment_notifications SET status = 'rejected'`);
      await insertPayment(c, s.memberId, 'REF-1');
    },
  },
  {
    name: 'Amounts must be positive',
    expectError: /check constraint/,
    run: async (c) => {
      const s = await seedBasics(c);
      await c.query(
        `INSERT INTO payment_notifications (member_id, payment_category, declared_amount, transfer_date, bank_used, bank_reference)
         VALUES ($1,'savings',-5,'2026-01-01','GTBank','NEG')`, [s.memberId]);
    },
  },
  {
    name: 'Money columns are fixed-precision decimals (never floating point)',
    run: async (c) => {
      const r = await c.query(
        `SELECT table_name, column_name, data_type FROM information_schema.columns
         WHERE table_schema='public' AND data_type IN ('real','double precision')`);
      if (r.rows.length) throw new Error('floating-point columns found: ' + JSON.stringify(r.rows));
    },
  },
  {
    name: 'Audit log cannot be edited or deleted',
    expectError: /permanent/,
    run: async (c) => {
      await c.query(`INSERT INTO audit_logs (action) VALUES ('test')`);
      await c.query(`DELETE FROM audit_logs`);
    },
  },
  {
    name: 'An approved member must have a membership number',
    expectError: /members_number_when_admitted/,
    run: async (c) => {
      await c.query(
        `INSERT INTO members (status, full_name, date_of_birth, gender, phone, email, residential_address, occupation,
                              next_of_kin_name, identification_type, identification_number)
         VALUES ('active','No Number','1990-01-01','male','+2348222222222','n@example.com','x','x','x','NIN','99999999999')`);
    },
  },
];

async function main() {
  let failed = 0;
  for (const check of checks) {
    const client = await pool.connect();
    let outcome = '';
    try {
      await client.query('BEGIN');
      try {
        await check.run(client);
        outcome = check.expectError ? 'FAIL (expected the database to refuse this, but it was accepted)' : 'PASS';
      } catch (error) {
        const message = (error as Error).message;
        if (check.expectError && check.expectError.test(message)) outcome = 'PASS';
        else outcome = `FAIL (${message})`;
      }
    } finally {
      await client.query('ROLLBACK').catch(() => undefined);
      client.release();
    }
    if (!outcome.startsWith('PASS')) failed++;
    console.log(`${outcome.startsWith('PASS') ? '  PASS' : '  FAIL'}  ${check.name}${outcome === 'PASS' ? '' : '\n        ' + outcome}`);
  }
  console.log(failed === 0 ? `\nAll ${checks.length} checks passed.` : `\n${failed} check(s) FAILED.`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main().finally(() => closeDatabase());
