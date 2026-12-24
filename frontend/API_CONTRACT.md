# SAMCOS frontend API contract

This file records the response shapes the frontend currently expects and the contracts needed when backend modules become available. The frontend must not treat unavailable service data as a real balance or transaction.

## Existing integration points

All paths below are relative to the configured API base URL (`NEXT_PUBLIC_API_URL`, defaulting to `http://localhost:4000/api/v1`). Successful endpoints use `{ "success": true, "data": ... }`; errors use `{ "success": false, "error": { "code", "message", "details?" } }`.

- `POST /auth/register` — registration payload accepted by the current application form; returns `applicationId`, `referenceNumber`, `status`.
- `POST /auth/otp/verify` — `{ phone, code }`; returns `verified`, `applicationStatus`, short-lived `statusToken`, and `expiresIn`.
- `POST /auth/otp/resend` — `{ phone }`; returns a success envelope.
- `POST /auth/login` — `{ identifier, password }`; returns `accessToken`, `refreshToken`, `expiresIn`, and `user`.
- `POST /auth/logout` — `{ refreshToken }`; revokes the active session.
- `GET /members/status/me` — Bearer token; returns the caller's application reference, submitted date, application and phone-verification statuses, decision reason, and membership number if approved.
- `GET /members/me` — approved member Bearer token; returns `profile`, `accountOverview`, `recentTransactions`, and `notifications`. Financial values are currently unavailable and must remain unavailable until backed by financial APIs.

## Member services contract needed from backend

The new `/member/services` screen is a service directory only and has no live financial actions. Replace the static catalog in `src/app/lib/memberServices.ts` only when the backend developer confirms product visibility and availability rules.

Suggested future endpoint:

### `GET /member/services`

Authorization: approved member access token. Return only services the caller is allowed to see.

```json
{
  "success": true,
  "data": [
    {
      "id": "savings",
      "name": "Savings",
      "summary": "Member-facing description",
      "availability": "available",
      "category": "financial"
    }
  ]
}
```

`availability` should be one of `available`, `coming_soon`, or `unavailable`. Service availability must come from the backend's actual configuration; do not infer it from frontend assumptions.

## Financial data endpoints not yet consumed by this screen

Do not wire sample figures into the member dashboard. When these modules are ready, agree the final paths and permissions with the backend owner. The frontend will need authenticated, caller-scoped responses for:

- Savings account balances and product list.
- Share holdings and contribution history.
- Recent member transactions, with exact decimal amounts represented as strings.
- Member notifications, including read state and timestamps.

Every response must be scoped to the authenticated user on the server. Never accept a member ID supplied by the browser to select another member's data.

## Staff account management endpoint needed

The frontend currently has no staff-creation endpoint or staff-list endpoint in the existing API. The staff dashboard's `Add staff` action is a local preview only and does not send data or claim account creation succeeded.

### Required backend permission

- Use the existing `users.manage` permission (currently assigned to `super_admin` in the project role seed).
- The backend must enforce both `user_type='staff'` and `users.manage` on every staff-management route. The frontend permission check is only for display and is not authorization.
- Only an explicitly authorized admin role/permission may create staff; ordinary staff and member accounts must receive `403`.

### Proposed `POST /users/staff`

Authorization: Bearer token; server must verify active staff identity, `users.manage`, request validation, unique email/phone, approved role assignment, audit event and safe initial credential activation/reset flow. Do not accept a client-selected super-admin role unless the actor has an explicit administrative grant for that role.

Request preview fields:

```json
{
  "fullName": "Staff member name",
  "email": "staff@example.org",
  "phone": "+2348000000000",
  "roleCode": "membership_officer"
}
```

Recommended success envelope (no password, OTP, access token or temporary secret in the response):

```json
{
  "success": true,
  "data": {
    "id": "server-generated-user-id",
    "fullName": "Staff member name",
    "email": "staff@example.org",
    "phone": "+2348000000000",
    "role": { "code": "membership_officer", "name": "Membership Officer" },
    "status": "invitation_pending",
    "createdAt": "ISO-8601 timestamp"
  }
}
```

The backend should deliver an invitation or require a controlled password setup/reset. Creation must be audited. A separate permission-protected `GET /users/staff` and role-list endpoint may be needed for staff management screens; return only fields necessary for administration.
