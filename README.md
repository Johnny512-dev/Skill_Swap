> Version 5 maintenance release: see V5_RELEASE.md for current setup, timezone, ICE settings and limitations. Older instructions below may be superseded.

# SkillSwap — Student-to-Student Tutoring Platform

SkillSwap is a full-stack university peer tutoring web application built with **React (JavaScript + Vite + Tailwind CSS)**, **Node.js + Express**, and **Microsoft SQL Server (`SkillSwapDB`)**.

Every student account can act as **both a learner and a tutor**—allowing students to search for peer mentors, book free tutoring sessions within published weekly availability windows, offer academic subjects they excel in, manage incoming session requests, and exchange ratings and reviews after sessions complete.

---

## Student progress update

**Quick preview** — Open `SkillSwap-Preview.html` in a desktop or mobile browser. It includes sample sessions and reviews for a fictional student. Changes last until reload. Sign-in, account creation, password changes and live database rules require the connected app.

### Upgrade your existing project

1. Extract this archive into a new directory. Keep your original project and database in place.
2. Copy your existing private `.env` into the new project root and keep your original uploads in `server/uploads`. The archive includes a configuration example only.
3. Start the same SQL Server instance you already use. From the directory containing the root `package.json`, run the following commands.

```sh
npm run install:all
npm run dev
```

Open [SkillSwap](http://localhost:5173/login) and sign in with a student account. The student overview is at [the dashboard](http://localhost:5173/dashboard).

**No database migration is required.** Skip the database setup section for an existing installation. The original `npm run db:setup`, `schema.sql` and `seed.sql` scripts can erase existing data.

If you already have a working server and dependencies, you can instead copy the updated `client` folder into a backup of your project, run `npm --prefix client install`, then run `npm run dev` from the root.

### What the numbers mean

- **This month** compares the first day through today against the same days last month, stopping at the previous month’s end. **Last month** compares two full calendar months. The 7-day and 30-day options compare consecutive windows ending today.
- Select a metric card or use the chart menu. The solid line is the selected period. The dashed line is the previous period. Each point shows a cumulative total or running average through the indicated date. The chart displays up to eleven points per line. The small charts on the cards show daily activity. Changes are in sessions, hours, review counts or stars.
- Completed sessions count both learning and teaching. Hours use scheduled time on the booking date. Pending, rejected and cancelled sessions do not count. Subject bars show shares of all completed sessions in the selected period.
- Reviews count on their posting date in the browser’s local time. Only reviews from learners who studied with you affect your tutor rating. Use **Reviews given** or **Rating given** in the chart menu to track feedback you left. A dash means there is no rating.
- The date filter controls progress, recent reviews and the session breakdown. Upcoming appointments, requests, notifications and sessions awaiting a review remain available regardless of the period.
- The connected dashboard uses the existing authenticated `/api/bookings/my` and `/api/bookings/incoming` endpoints. The reviews page uses `/api/reviews/my`. The offline data adapter is included only by `client/preview.mjs`.

### Frontend checks

```sh
npm --prefix client test
npm run build
npm --prefix client run preview:offline
```

The last command regenerates the standalone preview. The app itself uses the normal Vite build and never depends on the preview.

---

## Features

- **Unified Student Accounts**: Single registration/login flow supporting both learning and tutoring without rigid role lock-in.
- **Public Landing & Tutor Directory**: Live platform metrics from SQL Server, featured tutors, popular subjects, search by keyword/name/subject, filters by subject/weekday/rating, sorting, and pagination.
- **Conflict-Free Booking Engine**: Transactional T-SQL stored procedures (`sp_CreateBooking`, `sp_AcceptBooking`, `sp_CompleteBooking`) with `UPDLOCK, HOLDLOCK` prevent self-booking, out-of-availability bookings, overlapping sessions, and concurrent race conditions.
- **Weekly Availability Management**: Manage recurring weekday time slots with overlap checks and protection against deleting/modifying slots tied to accepted upcoming bookings.
- **Verified Ratings & Reviews**: Only learners who completed a session can submit one 1–5 star rating and feedback (enforced in both backend transactions and SQL trigger `TR_Reviews_ValidateCompletedBooking`).
- **Dedicated Admin Console**: Role-protected administrative tools to monitor platform metrics, activate/deactivate student accounts, browse tutor offerings, manage subjects (with safe delete checks), view all bookings, and moderate reviews.

---

## Project Structure

```text
├── client/                  # React + Vite + Tailwind CSS frontend (JavaScript/JSX)
│   ├── public/avatars/      # Built-in SVG profile avatars
│   └── src/
│       ├── components/      # Reusable UI components (Modals, TutorCard, Badges, Skeletons)
│       ├── context/         # AuthContext (JWT + Remember Me persistence)
│       ├── hooks/           # Custom React hooks (useDebounce)
│       ├── layouts/         # PublicLayout, DashboardLayout, AdminLayout
│       ├── pages/           # Auth, Student Dashboard, Tutors, Bookings, Profile, Admin
│       ├── services/        # Axios API client and endpoint wrappers
│       └── utils/           # Formatting and constants
├── server/                  # Node.js + Express + mssql REST API
│   ├── config/db.js         # Dual-mode SQL Server pool (Windows Auth & SQL Auth)
│   ├── controllers/         # MVC request handlers
│   ├── database/            # schema.sql, views.sql, procedures.sql, seed.sql, setupDb.js
│   ├── middleware/          # JWT auth, role authorization, validation, SQL error mapping
│   ├── routes/              # Express routers with express-validator
│   ├── services/            # Parameterized queries, stored procedures & transactions
│   └── tests/               # End-to-end API integration tests
├── docs/DATABASE_DESIGN.md  # ER diagram and relational database documentation
├── .env.example             # Environment variable template
└── package.json             # Root scripts for running backend + frontend together
```

---

## Prerequisites & Windows Installation Guide

### 1. Install Node.js
1. Download the **LTS version** of Node.js (v18+ or v20+/v22+) for Windows from [nodejs.org](https://nodejs.org/).
2. Run the installer with default options (ensure **Add to PATH** is checked).
3. Verify in PowerShell or Command Prompt:
   ```powershell
   node -v
   npm -v
   ```

### 2. Install Microsoft SQL Server (Developer or Express Edition)
1. Download **SQL Server Developer** (free for development) or **SQL Server Express** from [Microsoft SQL Server Downloads](https://www.microsoft.com/en-us/sql-server/sql-server-downloads).
2. Run the installer and select **Basic** installation.
3. Note your instance name:
   - Default instance: `localhost` (service `MSSQLSERVER`)
   - Named Express instance: `localhost\SQLEXPRESS` (service `MSSQL$SQLEXPRESS`)
4. Make sure **ODBC Driver 17 for SQL Server** (or 18) is installed if using Windows Authentication (`DB_AUTH_MODE=windows`). Most SQL Server / SSMS installers include it automatically.

### 3. Install SQL Server Management Studio (SSMS)
1. Download **SSMS** from [Microsoft Learn — Download SSMS](https://learn.microsoft.com/en-us/sql/ssms/download-sql-server-management-studio-ssms).
2. Install SSMS and open it, connecting to `localhost` (or `localhost\SQLEXPRESS`) using **Windows Authentication**.

---

## Fresh database setup only

**Warning** — The following setup scripts drop tables or clear rows. Use them only on a fresh, disposable SkillSwap database. Existing users can skip ahead to configuration.

You can set up the database **either directly in SSMS** (recommended for inspecting tables/views/procedures) **or automatically via Node.js**.

### Option A: Using SQL Server Management Studio (SSMS)
1. **Create `SkillSwapDB`**:
   - Right-click **Databases** in Object Explorer → **New Database...** → enter `SkillSwapDB` → click **OK** (note: `schema.sql` will also create `SkillSwapDB` automatically if it doesn't exist).
2. **Execute `schema.sql`**:
   - Open [`server/database/schema.sql`](server/database/schema.sql) in SSMS and press **Execute (F5)**.
   - Creates all 7 tables, primary/foreign keys, unique/check constraints, review validation trigger, and indexes.
3. **Execute `views.sql`**:
   - Open [`server/database/views.sql`](server/database/views.sql) and press **Execute (F5)**.
   - Creates `vw_TutorProfiles`, `vw_TutorRatings`, `vw_BookingDetails`, and `vw_DashboardStatistics`.
4. **Execute `procedures.sql`**:
   - Open [`server/database/procedures.sql`](server/database/procedures.sql) and press **Execute (F5)**.
   - Creates all 7 transactional stored procedures.
5. **Execute `seed.sql`**:
   - Open [`server/database/seed.sql`](server/database/seed.sql) and press **Execute (F5)**.
   - Inserts realistic students, tutors, 10 subjects, offerings, availability, bookings, reviews, and notifications.

### Option B: Automated Setup via CLI
After configuring `.env` and installing dependencies (steps below), run:
```powershell
npm run db:setup
```

---

## Configuration & Running Locally

### 9. Configure `.env`
Copy `.env.example` to `.env` in the workspace root:
```powershell
Copy-Item .env.example .env
```

Choose your SQL Server authentication mode inside `.env`:

- **Windows Authentication (Default & Recommended on Local Windows)**:
  ```env
  DB_AUTH_MODE=windows
  DB_SERVER=localhost
  DB_DATABASE=SkillSwapDB
  DB_ODBC_DRIVER=ODBC Driver 17 for SQL Server
  ```
  *(If using SQL Express named instance, set `DB_SERVER=localhost\SQLEXPRESS`.)*

- **SQL Server Authentication (Mixed Mode)**:
  If your SQL Server has Mixed Mode + TCP/IP port `1433` enabled:
  ```env
  DB_AUTH_MODE=sql
  DB_SERVER=localhost
  DB_DATABASE=SkillSwapDB
  DB_PORT=1433
  DB_USER=sa
  DB_PASSWORD=YourStrongPasswordHere
  DB_ENCRYPT=false
  DB_TRUST_SERVER_CERTIFICATE=true
  ```

Also set a strong `JWT_SECRET` in `.env`.

### 10. Install Dependencies
From the project root (`SkillSwap` workspace):
```powershell
npm run install:all
```

### 11 & 12. Start Backend and Frontend
Run **both backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) together**:
```powershell
npm run dev
```

Or run them in separate terminals:
```powershell
# Terminal 1 - Backend
npm run server

# Terminal 2 - Frontend
npm run client
```

### 13. Demo Login Credentials
Once `seed.sql` has been executed, open `http://localhost:5173/login` and sign in with:

| Role | Email | Password | Notes |
|---|---|---|---|
| **Student (Tutor & Learner)** | `ayesha.khan@skillswap.edu` | `Student@123` | Has active offerings, availability, incoming & outgoing bookings, and reviews |
| **Student (Pure Learner)** | `omar.siddiqui@skillswap.edu` | `Student@123` | Great for testing booking tutors or creating first teaching offering |
| **Administrator** | `admin@skillswap.edu` | `Admin@123` | Full access to `/admin` management portal |

---

## Testing & Verification

Run the end-to-end backend API integration test suite (verifies all 16 core workflows + concurrency race checks against live `SkillSwapDB`):
```powershell
npm run test:api
```

Build the React production bundle:
```powershell
npm run build
```

See [`docs/DATABASE_DESIGN.md`](docs/DATABASE_DESIGN.md) for the complete entity-relationship diagram, normalization notes, and SQL Server object reference.
# Skill_Swap

## Live sessions upgrade

See [LIVE_SESSIONS.md](LIVE_SESSIONS.md) for the video call setup, new features and verification checklist.

## Version 4
See [V4_RELEASE.md](V4_RELEASE.md) for changes, test command and limitations.

## Version 6 learning workspace

See [V6_RELEASE.md](V6_RELEASE.md) for new flashcards, resource library, navigation, reliability changes and verification instructions. Run `npm run test:unit` for the dependency-free regression suite.

## Version 7
See [V7_RELEASE.md](V7_RELEASE.md) for the learning toolkit, collaborative whiteboard, backup and deployment guide. Run `npm run test:unit` for the regression suite.

## AI Study Coach (v8)
See [V8_RELEASE.md](V8_RELEASE.md) for configuration, privacy and verification.

## Version 10 appearance

Choose Light, Dark or System using the header theme control or Settings → Appearance. See [V10_RELEASE.md](V10_RELEASE.md) for configuration and validation details.
