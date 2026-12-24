-- 0003: Double-entry accounting: chart of accounts, journals, journal lines

CREATE TABLE ledger_accounts (
  id           SMALLSERIAL PRIMARY KEY,
  code         TEXT NOT NULL UNIQUE,
  name         TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('asset', 'liability', 'equity', 'income', 'expense')),
  description  TEXT,
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE journals (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  journal_number      BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,
  journal_date        DATE NOT NULL,
  description         TEXT NOT NULL,
  source_type         TEXT,                     -- e.g. 'payment_notification', 'loan'
  source_id           UUID,
  reversal_of_id      UUID UNIQUE REFERENCES journals(id),   -- a journal can be reversed only once
  reversal_reason     TEXT,
  created_by          UUID NOT NULL REFERENCES users(id),
  approved_by         UUID REFERENCES users(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT journals_reversal_has_reason CHECK (reversal_of_id IS NULL OR reversal_reason IS NOT NULL)
);
CREATE INDEX journals_date_idx ON journals (journal_date);
CREATE INDEX journals_source_idx ON journals (source_type, source_id);

CREATE TABLE journal_lines (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  journal_id        UUID NOT NULL REFERENCES journals(id),
  ledger_account_id SMALLINT NOT NULL REFERENCES ledger_accounts(id),
  member_id         UUID REFERENCES members(id),   -- ties member money to the member for traceability
  debit             NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit            NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  line_description  TEXT,
  CONSTRAINT journal_line_one_side CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))
);
CREATE INDEX journal_lines_journal_idx ON journal_lines (journal_id);
CREATE INDEX journal_lines_account_idx ON journal_lines (ledger_account_id);
CREATE INDEX journal_lines_member_idx ON journal_lines (member_id);

-- Every journal must balance (total debits = total credits) and have at least two lines.
-- Checked at COMMIT time, so lines can be inserted one after another inside one transaction.
CREATE OR REPLACE FUNCTION check_journal_balanced() RETURNS trigger AS $$
DECLARE
  total_debit  NUMERIC(18,2);
  total_credit NUMERIC(18,2);
  line_count   INTEGER;
BEGIN
  SELECT COALESCE(SUM(debit), 0), COALESCE(SUM(credit), 0), COUNT(*)
    INTO total_debit, total_credit, line_count
    FROM journal_lines WHERE journal_id = NEW.journal_id;
  IF line_count < 2 OR total_debit <> total_credit THEN
    RAISE EXCEPTION 'Journal % is not balanced (debits %, credits %, lines %).',
      NEW.journal_id, total_debit, total_credit, line_count
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER journal_lines_balanced
  AFTER INSERT ON journal_lines
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION check_journal_balanced();

-- Journals are permanent.
CREATE TRIGGER journals_no_change BEFORE UPDATE OR DELETE ON journals FOR EACH ROW EXECUTE FUNCTION prevent_mutation();
CREATE TRIGGER journals_no_truncate BEFORE TRUNCATE ON journals FOR EACH STATEMENT EXECUTE FUNCTION prevent_mutation();
CREATE TRIGGER journal_lines_no_change BEFORE UPDATE OR DELETE ON journal_lines FOR EACH ROW EXECUTE FUNCTION prevent_mutation();
CREATE TRIGGER journal_lines_no_truncate BEFORE TRUNCATE ON journal_lines FOR EACH STATEMENT EXECUTE FUNCTION prevent_mutation();
