-- 0002: Members, membership applications and uploaded documents

CREATE SEQUENCE membership_number_seq START 1;      -- number only; the display FORMAT is still an open question
CREATE SEQUENCE application_reference_seq START 1;

CREATE TABLE members (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID UNIQUE REFERENCES users(id),     -- filled once the member gets a login
  membership_number   TEXT UNIQUE,                          -- assigned ONLY on approval
  status              TEXT NOT NULL DEFAULT 'applicant'
                      CHECK (status IN ('applicant', 'active', 'suspended', 'withdrawn', 'terminated', 'rejected')),
  status_reason       TEXT,
  full_name           TEXT NOT NULL,
  date_of_birth       DATE NOT NULL,
  gender              TEXT NOT NULL,
  phone               TEXT NOT NULL,
  phone_verified_at   TIMESTAMPTZ,
  email               TEXT NOT NULL,
  residential_address TEXT NOT NULL,
  occupation          TEXT NOT NULL,
  next_of_kin_name         TEXT NOT NULL,
  next_of_kin_phone        TEXT,
  next_of_kin_relationship TEXT,
  identification_type   TEXT NOT NULL,                      -- NIN, DL, VC, etc.
  identification_number TEXT NOT NULL,
  declaration_accepted_at TIMESTAMPTZ,
  joined_at           DATE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- A membership number must exist for every member who is (or was) admitted
  CONSTRAINT members_number_when_admitted CHECK (
    status IN ('applicant', 'rejected') OR membership_number IS NOT NULL
  ),
  CONSTRAINT members_identification_unique UNIQUE (identification_type, identification_number)
);
CREATE UNIQUE INDEX members_phone_unique ON members (phone);
CREATE UNIQUE INDEX members_email_unique ON members (lower(email));
CREATE INDEX members_status_idx ON members (status);
CREATE TRIGGER members_updated_at BEFORE UPDATE ON members FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE membership_applications (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number TEXT NOT NULL UNIQUE
                   DEFAULT ('APP-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('application_reference_seq')::text, 6, '0')),
  member_id        UUID NOT NULL REFERENCES members(id),
  status           TEXT NOT NULL DEFAULT 'submitted'
                   CHECK (status IN ('submitted', 'under_review', 'information_requested', 'approved', 'rejected')),
  submitted_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_by      UUID REFERENCES users(id),
  reviewed_at      TIMESTAMPTZ,
  decided_by       UUID REFERENCES users(id),
  decided_at       TIMESTAMPTZ,
  decision_reason  TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX membership_applications_status_idx ON membership_applications (status);
CREATE TRIGGER membership_applications_updated_at BEFORE UPDATE ON membership_applications FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE member_documents (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id         UUID NOT NULL REFERENCES members(id),
  document_type     TEXT NOT NULL CHECK (document_type IN ('passport_photograph', 'identification_document', 'other')),
  storage_key       TEXT NOT NULL,           -- where the file is stored (never a public URL)
  original_filename TEXT NOT NULL,
  mime_type         TEXT NOT NULL,
  size_bytes        INTEGER NOT NULL CHECK (size_bytes > 0),
  uploaded_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX member_documents_member_idx ON member_documents (member_id);
