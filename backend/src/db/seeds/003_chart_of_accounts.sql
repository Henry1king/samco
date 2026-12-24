-- Seed 003: starting chart of accounts, taken from the blueprint's "Financial ledger structure" table.
-- PROPOSED ONLY: the blueprint says the accountant must review the exact treatment before go-live.
-- Safe to run repeatedly.

INSERT INTO ledger_accounts (code, name, account_type, description) VALUES
  ('1000', 'Bank',                        'asset',     'Cooperative bank account(s)'),
  ('1100', 'Loans Receivable',            'asset',     'Principal owed by members on loans'),
  ('2000', 'Member Savings Liability',    'liability', 'Refundable member savings'),
  ('2100', 'Solar Contribution Liability','liability', 'Member contributions held towards solar purchases'),
  ('3000', 'Share Capital',               'equity',    'Paid-up member share capital'),
  ('4000', 'Membership Registration Income','income',  'Non-refundable entrance/registration fees'),
  ('4100', 'Loan Interest Income',        'income',    'Approved loan interest or service charges'),
  ('5000', 'Operating Expenses',          'expense',   'Approved cooperative expenses')
ON CONFLICT (code) DO NOTHING;
