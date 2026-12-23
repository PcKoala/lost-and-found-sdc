# Lost & Found SDC (BINUS)

Students report lost and found items; SDC staff verify, match and hand items back.

| Folder | What |
|---|---|
| `web/` | Frontend: Vite + React + React Router. See [web/README.md](web/README.md) for screens, flow and statuses. |
| `server/` | API: Node + Express + `pg`. The only code that talks to the database. |
| `schema.sql` | PostgreSQL schema (from the Chen ERD in `docs/`). Changes to an existing database live in `server/migrations/`. |
| `docs/sql/` | SQL deliverables (DDL, sample data, complex queries), plain PostgreSQL. See [SQL files](#sql-files-docssql). |
| `mockup/` | Static HTML mockups the UI recreates. |

## Run locally

### Prerequisites
- **Node.js 22** or newer (`node -v`).
- A **Supabase** project (or any PostgreSQL 15+). You need its **Session pooler** connection string: Supabase dashboard → **Connect** → *Session pooler*. It looks like
  `postgresql://postgres.<project-ref>:<password>@aws-1-<region>.pooler.supabase.com:5432/postgres`.

### 1. Install
```
cd server
npm install
cd ../web
npm install
cd ..
```

### 2. Configure `server/.env`
Copy `server/.env.example` to `server/.env` and fill it in:

| Variable | Required | What |
|---|---|---|
| `DATABASE_URL` | yes | Your session pooler string with the real password. If the password contains `@ # / :`, URL-encode them (`%40 %23 %2F %3A`). |
| `SESSION_SECRET` | yes | Signs the login cookie. At least 32 random characters, different per environment. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`. Changing it logs everyone out. |
| `DEMO_MODE` | no, **default `false`** | `true` shows the "Demo accounts" panel on the login page. Turn it on **only for presentations** (see below). |
| `DEMO_PASSWORD` | no | Used by `npm run seed` only: gives every seeded account this password (min 8 characters). |
| `PORT`, `FRONTEND_ORIGIN` | no | Default `3001` and `http://localhost:5173`. |
| `NODE_ENV` | no | `production` makes the session cookie `Secure` (HTTPS only). |

`server/.env` is git-ignored. Never commit it and never put the password or secret anywhere else.

### 3. Create the tables and sample data
Run these from the project root:
```
npm run migrate    # creates the 8 tables from schema.sql (fails if they already exist)
npm run seed       # sample students, staff, categories, items, reports and claims (safe to re-run)
```
The seed also gives the seeded accounts a password:
- with `DEMO_PASSWORD` set, every seeded account gets that password;
- without it, every seeded account that has no password yet gets a random one, **printed once** in the terminal. Write them down. Re-running the seed never changes an existing password.

`cd server && npm run migrate:reset` drops and recreates the tables. **This deletes all data.**

Existing database after a schema change: `npm run migrate -- --update` applies `server/migrations/*.sql` (idempotent, keeps data). A fresh `npm run migrate` already includes them via `schema.sql`.

### 4. Start
```
npm run dev
```
This starts both: the API on http://localhost:3001 (`[api]` lines) and the app on **http://localhost:5173** (`[web]` lines). Ctrl+C stops both.

To run them separately: `cd server && npm run dev` and `cd web && npm run dev`.

Check the API with http://localhost:3001/health. It should return `{"ok":true,"db":"up"}`.

### 5. Log in
Open http://localhost:5173. You land on the login page.
- **Students** log in with their **NIM or email** (seeded: `2900000001` to `2900000004`, or e.g. `rina.kusuma@binus.example`).
- **SDC staff** log in with their **email** (seeded: `andi.pratama@binus.example`, `sari.wulandari@binus.example`).

Students land on the Main page, staff on the SDC dashboard. **LOGOUT** is in the sidebar.

## Data commands
Run from the project root (or inside `server/`):

| Command | What it does |
|---|---|
| `npm run reset-data` | **Empties everything** except the categories (`kategori_barang`): all students, staff, reports, items, photos and claims, plus every file in `server/uploads/` and `server/uploads-private/`. Id counters restart at 1. Shows the row counts and only continues after you type `RESET`; refuses when `NODE_ENV=production`. |
| `npm run create-user` | Makes a **real account**: asks the role, the login id (NIM or staff email), the profile fields (a student's email works as a login id too; an email can be used by only one account) and the password (hidden, asked twice). Rejects duplicates. |
| `npm run set-password -- <nim-or-email>` | Changes the password of an existing account. |
| `npm run seed` | **Refills the demo data** (fake students, staff, items, claims) for presentations. |
| `npm run seed -- --accounts-only` | Only the 6 demo accounts (and the categories), no reports, items or claims. Add `DEMO_PASSWORD=...` in front (bash) or in `server/.env` to give them all one password. |

**Only run `seed` on an empty or demo database.** It writes demo rows with fixed ids: on a database with real data it overwrites staff #1 and #2 and the reports, items and claims with ids 1-6. To go from real data to a demo: `reset-data`, then `seed`.

## Accounts and login
- **No registration.** Nobody can create an account from the app. Accounts are rows in `mahasiswa` (students) or `staff_sdc` (staff), and the table decides the role: one account, one role.
- **Add a person:** `npm run create-user`. Students need NIM (digits), name, email, program level, campus and faculty (phone is optional); staff need email, name, job title and campus.
- **Reset a password:**
  ```
  npm run set-password -- 2900000001                  # a student, by NIM
  npm run set-password -- andi.pratama@binus.example  # a staff member, by email
  ```
  Passwords are asked twice without showing what you type (min 8 characters, max 72 bytes). Changing a password logs out that account's open sessions.
- **How it works:**
  - Passwords are stored as bcrypt hashes (cost 12).
  - Login (`POST /api/auth/login`) puts a signed session token (JWT, 8 hours) in an `httpOnly`, `SameSite=Lax` cookie that the page's JavaScript cannot read. It is `Secure` when `NODE_ENV=production`.
  - Every student and staff endpoint takes the identity only from that cookie. Students get 403 on staff endpoints and the other way round; no cookie or an invalid or expired one gets 401, and the app goes back to the login page.
- **Brute force:** a wrong ID and a wrong password give the same message and take the same time. Login is limited to 10 attempts per 15 minutes per IP. The limit is kept in memory, so restarting the API resets it; behind a reverse proxy, set Express's `trust proxy` setting.
- **Logout** removes the cookie. The token itself is not stored on the server, so a copy taken before logout would stay valid until it expires (max 8 h); changing the password ends it.

### Demo mode (presentations only)
`DEMO_MODE=false` is the default; leave it that way except during a presentation. With `DEMO_MODE=true` in `server/.env` (restart the API), the login page shows a "Demo accounts" panel listing the accounts that can log in (ID, name, role, **never passwords**); clicking one fills in the ID and you type the password. `GET /api/auth/demo-accounts` returns 404 when demo mode is off. Turn it off again after the presentation.

## SQL files (docs/sql)
Plain PostgreSQL, independent of the app. Run them in order on an **empty** database (not the app's database: `01_schema.sql` fails if the tables exist):
```
createdb lostfound_sql
psql -d lostfound_sql -v ON_ERROR_STOP=1 -f docs/sql/01_schema.sql   # 8 tables with all constraints
psql -d lostfound_sql -v ON_ERROR_STOP=1 -f docs/sql/02_data.sql     # fake sample data, password_hash NULL
psql -d lostfound_sql -f docs/sql/03_queries.sql                     # 4 complex queries (read-only)
psql -d lostfound_sql -f docs/sql/04_optional_rls.sql                # optional: RLS like the live database
```
Any SQL client works too (pgAdmin, DBeaver, Supabase SQL editor on an empty project): open each file and run it in that order.

## Good to know
- **Notifications are in-app only.** "Notify owner" marks the lost report as matched; the student sees it in My Status. No email or WhatsApp is sent.
- **Photos** (jpg, png, webp, max 5 MB, type checked by file content, random UUID file name; the original name is never stored) are stored in `server/uploads/` (git-ignored) and served by the API at `/uploads/...`. They are not in the database backups.
- **Claim proof photos** (optional, same rules) are private: stored in `server/uploads-private/` (git-ignored, no static route) with only the file name in `klaim.bukti_foto`. The only way to fetch one is `GET /api/claims/:id/proof-photo`, which needs a session and allows SDC staff and the student who made that claim (anyone else gets 404). Public and other students' endpoints never include them. Existing databases need `npm run migrate -- --update` (migration `002_klaim_bukti_foto.sql`).
- **Row Level Security** is on for every table, with no policies, so Supabase's public REST API cannot read or write them. The API connects as `postgres`, which bypasses RLS.
- The npm scripts call `node` directly instead of npm's `.bin` shims, because the `&` in the folder name `Lost&Found` breaks those shims on Windows.
