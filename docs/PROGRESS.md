# SAMCOS build progress

| Package | Phases | Status |
|---|---|---|
| 1 | Phase 1 (backend setup, config, DB connection, health check) + Phase 2 (full schema, seeds, verification) | Delivered |
| 2 | Phase 3 (authentication: register, login, sessions, password reset, phone OTP, staff MFA) | Next |
| 3 | Phase 4 (RBAC middleware, audit logging) + Phase 5 (membership applications) | |
| 4 | Phase 6 (bank accounts, payment notifications, verification queue) + Phase 7 (ledger, receipts, shares, savings) | |
| 5 | Phase 8 (solar) + Phase 9 (loans) | |
| 6 | Phase 10 (reports, statements, governance, announcements) | |
| 7+ | Phase 11 (frontend: public site, member PWA, admin) and Phase 12 (security review, deployment) | |

## Assumptions made in Package 1 (please confirm or correct)

1. **Role-to-permission mapping** (`seeds/001_roles_permissions.sql`) is my proposal from the blueprint's "Main access" column. Notably: Accountant verifies/posts payments and authorises loan disbursement; Chairman and Treasurer approve loans; Super Admin has NO financial posting rights.
2. **Chart of accounts** (`seeds/003_chart_of_accounts.sql`) follows the blueprint's ledger table. The entrance fee is treated as income (it is non-refundable). The accountant must confirm.
3. **Reference formats** such as `APP-2026-000001`, `PAY-2026-00000001`, `RCT-...`, `SOL-...`, `LN-...`, `TKT-...` are placeholders. Format is cosmetic and easy to change before launch.
4. **Maker-checker rules** are not hard-coded in the database because the blueprint says they must be configurable. They will be enforced in application code using settings.
5. Tables added beyond the blueprint's list are deferred to the phase that needs them: `notifications`, OTP/session/password-reset tables (Phase 3), `loan_schedule` and loan documents (Phase 9), savings withdrawal requests (Phase 7).

## Open questions
1. SMS provider for phone OTP (Termii, Twilio, Africa's Talking, other)?
2. Membership number format (e.g. `SAMCOS/2026/0001`)?
3. One official bank account or several?
4. Will SAMCOS's accountant confirm the chart of accounts?
5. May an applicant verify their phone BEFORE having a login (the blueprint's registration flow implies yes)? I plan OTP-by-phone for applicants, then create the login on approval.
