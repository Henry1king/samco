-- Seed 001: roles, permissions, and which role gets which permission.
-- The role list comes from the blueprint ("Staff and permissions"). The role->permission mapping is an
-- INITIAL PROPOSAL built from the blueprint's "Main access" column; SAMCOS should review it.
-- Safe to run repeatedly.

INSERT INTO roles (code, name, description) VALUES
  ('member',             'Member',               'Cooperative member using the member portal'),
  ('super_admin',        'Super Administrator',  'System configuration and user access'),
  ('chairman',           'Chairman/President',   'Executive oversight and authorised approvals'),
  ('secretary',          'Secretary',            'Membership, meetings and records'),
  ('treasurer',          'Treasurer',            'Financial oversight'),
  ('accountant',         'Accountant',           'Payment verification and accounting'),
  ('membership_officer', 'Membership Officer',   'Member applications and records'),
  ('loan_officer',       'Loan Officer',         'Loan applications and repayments'),
  ('solar_officer',      'Solar Officer',        'Products, orders and installations'),
  ('auditor',            'Auditor',              'Read-only audit and reporting access')
ON CONFLICT (code) DO NOTHING;

INSERT INTO permissions (code, description) VALUES
  ('member.portal',            'Use the member portal (own records only)'),
  ('dashboard.view',           'View the management dashboard'),
  ('reports.view',             'View and export financial and management reports'),
  ('users.manage',             'Create staff users and assign roles'),
  ('roles.manage',             'Change role permissions'),
  ('settings.manage',          'Change system and cooperative policy settings'),
  ('audit.view',               'View the audit log'),
  ('members.read',             'View member records'),
  ('members.manage',           'Register members manually and update member information'),
  ('members.review',           'Review membership applications'),
  ('members.approve',          'Approve or reject membership applications'),
  ('members.suspend',          'Suspend or reactivate member accounts'),
  ('shares.read',              'View share records'),
  ('shares.manage',            'Record share subscriptions and adjustments'),
  ('savings.read',             'View savings records'),
  ('savings.manage',           'Configure savings products and record deposits'),
  ('savings.withdrawal.approve','Approve savings withdrawals'),
  ('payments.read',            'View the payment verification queue'),
  ('payments.verify',          'Verify payments against bank records, reject or query them'),
  ('payments.post',            'Post verified payments to member ledgers and issue receipts'),
  ('bank_accounts.manage',     'Propose changes to cooperative bank account details'),
  ('bank_accounts.approve',    'Approve changes to cooperative bank account details'),
  ('ledger.read',              'View ledgers and journals'),
  ('ledger.reversal.request',  'Request a reversal of a posted entry'),
  ('ledger.reversal.approve',  'Approve a reversal of a posted entry'),
  ('loans.read',               'View loan applications and loans'),
  ('loans.manage',             'Configure loan products'),
  ('loans.review',             'Review loan applications and record credit assessments'),
  ('loans.approve',            'Approve or reject loan applications'),
  ('loans.disburse',           'Authorise loan disbursement'),
  ('loans.repayment.record',   'Record loan repayments'),
  ('solar.products.manage',    'Manage the solar product catalogue and inventory'),
  ('solar.orders.manage',      'Manage solar orders, delivery and installation'),
  ('solar.orders.approve',     'Approve solar equipment requests'),
  ('governance.read',          'View meetings, minutes and resolutions'),
  ('governance.manage',        'Manage meetings, attendance, minutes and resolutions'),
  ('dividends.prepare',        'Prepare dividend calculations for approved declarations'),
  ('announcements.manage',     'Publish announcements'),
  ('support.manage',           'Handle complaints, enquiries and help requests')
ON CONFLICT (code) DO NOTHING;

-- role -> permission mapping
WITH mapping(role_code, permission_code) AS (VALUES
  ('member','member.portal'),

  ('super_admin','users.manage'), ('super_admin','roles.manage'), ('super_admin','settings.manage'),
  ('super_admin','audit.view'),   ('super_admin','bank_accounts.manage'), ('super_admin','dashboard.view'),

  ('chairman','dashboard.view'), ('chairman','reports.view'), ('chairman','members.read'),
  ('chairman','members.approve'), ('chairman','loans.read'), ('chairman','loans.approve'),
  ('chairman','solar.orders.approve'), ('chairman','ledger.read'), ('chairman','ledger.reversal.approve'),
  ('chairman','bank_accounts.approve'), ('chairman','governance.read'),

  ('secretary','dashboard.view'), ('secretary','members.read'), ('secretary','members.manage'),
  ('secretary','governance.read'), ('secretary','governance.manage'), ('secretary','announcements.manage'),
  ('secretary','support.manage'),

  ('treasurer','dashboard.view'), ('treasurer','reports.view'), ('treasurer','ledger.read'),
  ('treasurer','payments.read'), ('treasurer','shares.read'), ('treasurer','savings.read'),
  ('treasurer','savings.withdrawal.approve'), ('treasurer','loans.read'), ('treasurer','loans.approve'),
  ('treasurer','ledger.reversal.approve'), ('treasurer','bank_accounts.approve'),

  ('accountant','dashboard.view'), ('accountant','reports.view'), ('accountant','ledger.read'),
  ('accountant','payments.read'), ('accountant','payments.verify'), ('accountant','payments.post'),
  ('accountant','shares.read'), ('accountant','shares.manage'), ('accountant','savings.read'),
  ('accountant','savings.manage'), ('accountant','loans.read'), ('accountant','loans.disburse'),
  ('accountant','ledger.reversal.request'), ('accountant','dividends.prepare'),

  ('membership_officer','dashboard.view'), ('membership_officer','members.read'),
  ('membership_officer','members.manage'), ('membership_officer','members.review'),
  ('membership_officer','support.manage'),

  ('loan_officer','dashboard.view'), ('loan_officer','members.read'), ('loan_officer','loans.read'),
  ('loan_officer','loans.manage'), ('loan_officer','loans.review'), ('loan_officer','loans.repayment.record'),

  ('solar_officer','dashboard.view'), ('solar_officer','members.read'),
  ('solar_officer','solar.products.manage'), ('solar_officer','solar.orders.manage'),

  ('auditor','dashboard.view'), ('auditor','reports.view'), ('auditor','audit.view'), ('auditor','ledger.read'),
  ('auditor','members.read'), ('auditor','shares.read'), ('auditor','savings.read'), ('auditor','payments.read'),
  ('auditor','loans.read'), ('auditor','governance.read')
)
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM mapping m
JOIN roles r ON r.code = m.role_code
JOIN permissions p ON p.code = m.permission_code
ON CONFLICT DO NOTHING;
