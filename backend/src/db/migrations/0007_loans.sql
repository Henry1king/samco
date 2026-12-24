-- 0007: Loan products, applications, loans, repayments
-- (The repayment schedule table and loan supporting-document table are added with the loan module in Phase 9.)

CREATE SEQUENCE loan_application_number_seq START 1;

CREATE TABLE loan_products (
  id                   SMALLSERIAL PRIMARY KEY,
  name                 TEXT NOT NULL UNIQUE,
  description          TEXT,
  minimum_amount       NUMERIC(18,2) CHECK (minimum_amount >= 0),
  maximum_amount       NUMERIC(18,2) CHECK (maximum_amount >= 0),
  interest_rate        NUMERIC(7,4) CHECK (interest_rate >= 0),     -- interest/service charge policy: set by SAMCOS, not by us
  maximum_period_months INTEGER CHECK (maximum_period_months > 0),
  requires_guarantor   BOOLEAN NOT NULL DEFAULT TRUE,
  eligibility_rules    JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active            BOOLEAN NOT NULL DEFAULT TRUE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER loan_products_updated_at BEFORE UPDATE ON loan_products FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE loan_applications (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_number      TEXT NOT NULL UNIQUE
                          DEFAULT ('LN-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('loan_application_number_seq')::text, 6, '0')),
  member_id               UUID NOT NULL REFERENCES members(id),
  loan_product_id         SMALLINT NOT NULL REFERENCES loan_products(id),
  requested_amount        NUMERIC(18,2) NOT NULL CHECK (requested_amount > 0),
  purpose                 TEXT NOT NULL,
  repayment_period_months INTEGER NOT NULL CHECK (repayment_period_months > 0),
  guarantors              JSONB NOT NULL DEFAULT '[]'::jsonb,
  status                  TEXT NOT NULL DEFAULT 'draft' CHECK (status IN
                          ('draft', 'submitted', 'under_review', 'awaiting_additional_information',
                           'approved', 'rejected', 'disbursed', 'active_repayment', 'completed')),
  credit_assessment       TEXT,
  reviewed_by             UUID REFERENCES users(id),
  decided_by              UUID REFERENCES users(id),
  decided_at              TIMESTAMPTZ,
  decision_reason         TEXT,
  submitted_at            TIMESTAMPTZ,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX loan_applications_member_idx ON loan_applications (member_id);
CREATE INDEX loan_applications_status_idx ON loan_applications (status);
CREATE TRIGGER loan_applications_updated_at BEFORE UPDATE ON loan_applications FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE loans (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_application_id     UUID NOT NULL UNIQUE REFERENCES loan_applications(id),   -- an approved application produces ONE loan
  member_id               UUID NOT NULL REFERENCES members(id),
  principal_amount        NUMERIC(18,2) NOT NULL CHECK (principal_amount > 0),
  interest_rate_at_approval NUMERIC(7,4) CHECK (interest_rate_at_approval >= 0),    -- snapshot
  term_months             INTEGER NOT NULL CHECK (term_months > 0),
  status                  TEXT NOT NULL DEFAULT 'pending_agreement' CHECK (status IN
                          ('pending_agreement', 'pending_disbursement', 'active', 'completed')),
  agreement_accepted_at   TIMESTAMPTZ,
  approved_by             UUID REFERENCES users(id),
  approved_at             TIMESTAMPTZ,
  disbursed_by            UUID REFERENCES users(id),
  disbursed_at            TIMESTAMPTZ,
  disbursement_journal_id UUID REFERENCES journals(id),
  closed_at               TIMESTAMPTZ,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX loans_member_idx ON loans (member_id);
CREATE TRIGGER loans_updated_at BEFORE UPDATE ON loans FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE loan_repayments (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id                 UUID NOT NULL REFERENCES loans(id),
  payment_notification_id UUID REFERENCES payment_notifications(id),
  principal_amount        NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (principal_amount >= 0),
  interest_amount         NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (interest_amount >= 0),
  paid_on                 DATE NOT NULL,
  journal_id              UUID REFERENCES journals(id),
  recorded_by             UUID NOT NULL REFERENCES users(id),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT loan_repayment_not_empty CHECK (principal_amount > 0 OR interest_amount > 0)
);
CREATE INDEX loan_repayments_loan_idx ON loan_repayments (loan_id);
CREATE TRIGGER loan_repayments_no_change BEFORE UPDATE OR DELETE ON loan_repayments FOR EACH ROW EXECUTE FUNCTION prevent_mutation();
