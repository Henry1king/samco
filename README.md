# SAMCOS Digital Cooperative Management Platform

Solar Access Multipurpose Cooperative Society Ltd, *Together for Sustainable Energy and Shared Prosperity.*

```
samcos-platform/
├── frontend/   Next.js + TypeScript + Tailwind (your existing app, NOT part of the backend ZIPs)
├── backend/    Node.js + Express + TypeScript + PostgreSQL API
└── docs/       The official blueprint and project notes
```

Build status: see `docs/PROGRESS.md`.

## Backend quick start

### 1. Prerequisites
- Node.js 20 or newer (`node --version`)
- PostgreSQL running on your computer

### 2. Create the database (one time)
Open a terminal and start the PostgreSQL command line as the `postgres` administrator:

```bash
psql -U postgres
```
(Windows: if `psql` is not found, open **SQL Shell (psql)** from the Start menu instead.)

Then paste these lines, **changing the password** to your own:

```sql
CREATE USER samcos_user WITH PASSWORD 'choose-a-strong-password';
CREATE DATABASE samcos_db OWNER samcos_user;
\q
```

### 3. Install and configure
```bash
cd samcos-platform/backend
npm install
```
Copy the settings template, then edit the new `.env` file and set your password in `DATABASE_URL`:

```bash
# Mac / Linux
cp .env.example .env
# Windows (Command Prompt)
copy .env.example .env
```

### 4. Build the tables and load starting data
```bash
npm run db:setup      # runs db:migrate then db:seed
npm run db:verify     # proves the financial safety rules work (expect: All 11 checks passed)
```

### 5. Start the API
```bash
npm run dev
```
Open these in your browser:
- http://localhost:4000/api/v1/health → `{"success":true, ...}`
- http://localhost:4000/api/v1/health/db → `{"success":true,"data":{"database":"connected"}}`

The frontend keeps running separately on http://localhost:3000.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the API; restarts when you save a file |
| `npm run typecheck` | Check the TypeScript for mistakes |
| `npm run build` / `npm start` | Compile and run the production version |
| `npm run db:migrate` | Apply new database migration files |
| `npm run db:seed` | Load roles, permissions, proposed settings, chart of accounts (safe to repeat) |
| `npm run db:verify` | Run the financial-rule safety checks (leaves no data behind) |

## Common problems

| Message | Fix |
|---|---|
| `Invalid or missing environment settings` | You have no `backend/.env`. Copy `.env.example` to `.env`. |
| `password authentication failed` | The password in `DATABASE_URL` doesn't match the one you created. |
| `Cannot reach PostgreSQL` / `ECONNREFUSED` | PostgreSQL isn't running, or the port isn't 5432. |
| `database "samcos_db" does not exist` | Redo step 2. |
| `Migration ... was changed after it was applied` | Never edit an applied migration. Undo your edit and add a new numbered file. |
| Port 4000 already in use | Change `PORT` in `.env`. |

## Rules built into the database (from the blueprint)

- Money is `NUMERIC(18,2)`, never floating point.
- Journals must balance (debits = credits) or the whole transaction is refused.
- Journals, journal lines, receipts, verifications, share/savings/solar transactions, loan repayments and the audit log **cannot be edited or deleted**. Mistakes are fixed with reversal entries.
- The same bank reference cannot be credited twice (ignores spaces and capitalisation). A rejected claim frees its reference.
- A payment can be verified only once.
- Share, savings, solar and loan money live in separate ledgers; balances are always calculated from transaction history.
- Share value, loan interest and similar figures are saved as **snapshots** on each transaction, so changing a policy later never rewrites history.
- Policy numbers from the blueprint are loaded as `proposed` until a Super Admin confirms them against the registered bye-laws. Figures the blueprint does not give (interest rates, loan rules, withdrawal rules, dividend method) are deliberately **not** invented.
