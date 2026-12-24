-- 0011: Remove an unused duplicate reset-token table.
-- Password reset uses hashed, attempt-limited OTP records in phone_verification_otps.
DROP TABLE IF EXISTS password_reset_tokens;
