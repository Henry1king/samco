-- 0010: Allow secure password-reset OTPs for staff users as well as members.

ALTER TABLE phone_verification_otps
  ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  ALTER COLUMN member_id DROP NOT NULL;

ALTER TABLE phone_verification_otps
  DROP CONSTRAINT phone_verification_otps_purpose_check;

ALTER TABLE phone_verification_otps
  ADD CONSTRAINT phone_verification_otps_purpose_check
    CHECK (purpose IN ('registration', 'password_reset', 'staff_password_reset'));

ALTER TABLE phone_verification_otps
  ADD CONSTRAINT phone_verification_otps_target_check
    CHECK (
      (member_id IS NOT NULL AND user_id IS NULL)
      OR
      (member_id IS NULL AND user_id IS NOT NULL)
    );

CREATE INDEX phone_verification_otps_user_purpose_idx
  ON phone_verification_otps(user_id, purpose, created_at DESC);
