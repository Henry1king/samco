-- 0004: Cooperative bank accounts, member payment notifications, verification, receipts

CREATE SEQUENCE payment_reference_seq START 1;
CREATE SEQUENCE receipt_number_seq START 1;

CREATE TABLE bank_accounts (
  id                SMALLSERIAL PRIMARY KEY,
  bank_name         TEXT NOT NULL,
  account_name      TEXT NOT NULL,
  account_number    TEXT NOT NULL,
  ledger_account_id SMALLINT REFERENCES ledger_accounts(id),   -- which ledger account this bank represents
  status            TEXT NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('pending_approval', 'active', 'inactive')),
  created_by        UUID REFERENCES users(id),
  approved_by       UUID REFERENCES users(id),                  -- blueprint: bank detail changes need extra authorisation
  approved_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (bank_name, account_number)
);
CREATE TRIGGER bank_accounts_updated_at BEFORE UPDATE ON bank_accounts FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE payment_notifications (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  system_reference   TEXT NOT NULL UNIQUE
                     DEFAULT ('PAY-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('payment_reference_seq')::text, 8, '0')),
  member_id          UUID NOT NULL REFERENCES members(id),
  payment_category   TEXT NOT NULL CHECK (payment_category IN
                     ('entrance_fee', 'share_capital', 'savings', 'solar_contribution', 'loan_repayment', 'other_contribution')),
  related_entity_id  UUID,                               -- e.g. the solar order or loan this payment is for
  purpose            TEXT,
  declared_amount    NUMERIC(18,2) NOT NULL CHECK (declared_amount > 0),
  transfer_date      DATE NOT NULL,
  bank_used          TEXT NOT NULL,
  bank_reference     TEXT NOT NULL,                      -- as typed by the member
  bank_reference_normalized TEXT GENERATED ALWAYS AS (upper(regexp_replace(bank_reference, '\s+', '', 'g'))) STORED,
  narration          TEXT,
  evidence_storage_key TEXT,
  evidence_filename    TEXT,
  evidence_mime_type   TEXT,
  receiving_bank_account_id SMALLINT REFERENCES bank_accounts(id),
  status             TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN
                     ('initiated', 'awaiting_member_confirmation', 'submitted', 'pending_verification',
                      'verified', 'posted', 'rejected', 'reversed')),
  submitted_by       UUID REFERENCES users(id),
  submitted_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- The same bank reference can never be credited twice. A rejected or reversed claim frees the reference.
CREATE UNIQUE INDEX payment_notifications_bank_ref_unique
  ON payment_notifications (bank_reference_normalized)
  WHERE status NOT IN ('rejected', 'reversed');
CREATE INDEX payment_notifications_status_idx ON payment_notifications (status);
CREATE INDEX payment_notifications_member_idx ON payment_notifications (member_id);
CREATE TRIGGER payment_notifications_updated_at BEFORE UPDATE ON payment_notifications FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- One row per decision/event on a notification (clarification requests, rejection, verification).
CREATE TABLE payment_verifications (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_notification_id  UUID NOT NULL REFERENCES payment_notifications(id),
  decision                 TEXT NOT NULL CHECK (decision IN ('verified', 'rejected', 'clarification_requested')),
  verified_amount          NUMERIC(18,2) CHECK (verified_amount > 0),
  funds_cleared_date       DATE,                          -- actual date funds cleared in the bank
  bank_statement_reference TEXT,
  notes                    TEXT,
  journal_id               UUID REFERENCES journals(id),
  decided_by               UUID NOT NULL REFERENCES users(id),
  decided_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT verified_needs_amount_and_date CHECK (
    decision <> 'verified' OR (verified_amount IS NOT NULL AND funds_cleared_date IS NOT NULL)
  )
);
CREATE INDEX payment_verifications_notification_idx ON payment_verifications (payment_notification_id);
-- A notification can be verified only once
CREATE UNIQUE INDEX payment_verifications_one_verified
  ON payment_verifications (payment_notification_id) WHERE decision = 'verified';
CREATE TRIGGER payment_verifications_no_change BEFORE UPDATE OR DELETE ON payment_verifications FOR EACH ROW EXECUTE FUNCTION prevent_mutation();

CREATE TABLE receipts (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number          TEXT NOT NULL UNIQUE
                          DEFAULT ('RCT-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('receipt_number_seq')::text, 8, '0')),
  payment_notification_id UUID NOT NULL UNIQUE REFERENCES payment_notifications(id),
  member_id               UUID NOT NULL REFERENCES members(id),
  payment_category        TEXT NOT NULL,
  amount                  NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  journal_id              UUID NOT NULL REFERENCES journals(id),
  issued_by               UUID NOT NULL REFERENCES users(id),
  issued_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX receipts_member_idx ON receipts (member_id);
CREATE TRIGGER receipts_no_change BEFORE UPDATE OR DELETE ON receipts FOR EACH ROW EXECUTE FUNCTION prevent_mutation();
