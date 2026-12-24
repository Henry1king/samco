-- 0009: Applicant OTP, password reset, secure sessions and annual membership counters

ALTER TABLE members
  ADD COLUMN pending_password_hash TEXT,
  ADD COLUMN password_reset_required BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE phone_verification_otps (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id         UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  phone             TEXT NOT NULL,
  purpose           TEXT NOT NULL CHECK (purpose IN ('registration', 'password_reset')),
  code_hash         TEXT NOT NULL,
  expires_at        TIMESTAMPTZ NOT NULL,
  resend_allowed_at TIMESTAMPTZ NOT NULL,
  attempts          SMALLINT NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts      SMALLINT NOT NULL DEFAULT 5 CHECK (max_attempts > 0),
  consumed_at       TIMESTAMPTZ,
  invalidated_at    TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX phone_verification_otps_member_purpose_idx
  ON phone_verification_otps(member_id, purpose, created_at DESC);

CREATE TABLE password_reset_tokens (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash    TEXT NOT NULL UNIQUE,
  expires_at    TIMESTAMPTZ NOT NULL,
  used_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX password_reset_tokens_user_idx ON password_reset_tokens(user_id, created_at DESC);

CREATE TABLE user_sessions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash TEXT NOT NULL UNIQUE,
  expires_at        TIMESTAMPTZ NOT NULL,
  revoked_at        TIMESTAMPTZ,
  replaced_by        UUID REFERENCES user_sessions(id),
  ip_address        TEXT,
  user_agent        TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX user_sessions_user_idx ON user_sessions(user_id);

-- One row per calendar year. Updating this row inside the approval transaction
-- serializes concurrent approvals and guarantees unique SAMCOS/YYYY/NNNN values.
CREATE TABLE membership_number_counters (
  year_value       INTEGER PRIMARY KEY,
  last_number      INTEGER NOT NULL CHECK (last_number >= 0)
);
