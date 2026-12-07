# LabEase — University Lab & Equipment Booking System

CSE412 Software Engineering mini-project · Group 10 · Section 05 · East West University

LabEase lets students and teachers browse university labs and equipment, check availability, submit bookings, and track approval. Administrators manage resources, booking requests, maintenance, accounts and booking policies.

## Implemented modules

- Student, teacher and admin roles with JWT authentication and bcrypt password hashing.
- Lab and equipment browsing, resource availability and booking requests.
- Single-resource and multi-resource booking requests.
- PostgreSQL time-overlap exclusion constraints and maintenance conflict protection.
- Booking cancellation, approval, rejection and booking history.
- Admin lab, equipment and maintenance management.
- QR code generation for approved bookings and administrator QR check-in.
- In-app notifications and configurable SMTP email for approvals, rejections, cancellations and reminders.
- Automatic reminder generation (30 minutes before the booking) and no-show slot release after the configured grace period.
- Weekly calendar for students, teachers and administrators.
- Admin analytics: resource usage, booking outcomes, busiest days and hours, and least-used resources.
- Admin user/role management and booking policy settings.

## Technology

The current source project uses React + Vite + Tailwind CSS, Node.js + Express, PostgreSQL, JWT and bcrypt. QR support uses `qrcode` and `html5-qrcode`; charts use Chart.js. This preserves the existing codebase. The original proposal lists MySQL and Bootstrap; the delivered implementation has retained PostgreSQL and Tailwind rather than performing a database/framework migration.

## Project structure

```text
LabEase/
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   └── server.js
├── database/
│   ├── 01_core.sql ... 12_test_app_permissions.sql
│   └── 13_labease_completion.sql
├── docs/
└── frontend/
    └── src/
```

## Database setup

1. Create a PostgreSQL database named `labease`.
2. Create the application role and grant it access, following the SQL instructions already supplied in `postgre.txt` / your PostgreSQL setup notes.
3. Run the core schema scripts in numerical order: `01_core.sql`, `02_bookings.sql`, `03_maintenance_checkins.sql`, `04_notifications_rules_audit.sql`, `05_seed_resources.sql`, `07_maintenance_conflicts.sql`, and `11_app_permissions.sql`.
4. Run `13_labease_completion.sql` after the existing schema. It adds secure QR token storage and scheduler de-duplication indexes.
5. Files beginning with `06_test`, `08_test`, `09_test`, and `12_test` are test scripts; they are not required for initial database creation. `10_cleanup_test_data.sql` is only for removing test data.

If your current database already has the existing tables and migrations, run only `13_labease_completion.sql`.

## Backend setup

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and fill in your PostgreSQL credentials and a strong `JWT_SECRET`.

```bash
npm run dev
```

The API runs on `http://localhost:5000` by default.

### Email configuration

In-app notifications work without SMTP. To enable email notifications and reminders, fill in `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `MAIL_FROM` in `backend/.env`. For Gmail, use a Google App Password rather than your normal account password. Keep `.env` private and never commit it.

The reminder/no-show scheduler runs inside the backend process every 60 seconds. Keep the backend running for automatic reminders and no-show release to occur. In a multi-instance production deployment, run only one scheduler instance or move the scheduler to a dedicated worker.

## Frontend setup

```bash
cd frontend
npm install
```

Copy `.env.example` to `.env` if your API is not at the default URL. `VITE_API_URL` must include `/api`.

```bash
npm run dev
```

Vite normally runs at `http://localhost:5173`.

QR scanning uses the browser camera. Camera access is available on `localhost` during development and on HTTPS deployments; grant camera permission when prompted.

## Roles

- Public registration creates a student account.
- An administrator can promote a student account to teacher/admin or deactivate an account from **User management**.
- To create the first administrator, register the account normally, then run this once as the database owner (replace the email):

  ```sql
  UPDATE users SET role = 'admin' WHERE email = 'admin@your-university.edu';
  ```
- The last active administrator cannot be demoted or deactivated through the admin interface.

## Important configuration and operational notes

- The SQL schema and backend are PostgreSQL-specific. Do not run these scripts against MySQL.
- The app uses Dhaka time for displayed booking times and reporting labels; timestamps are stored as `TIMESTAMPTZ`.
- The no-show worker releases an approved booking when no check-in exists after `booking_rules.no_show_grace_minutes`.
- QR tokens are random, one-time credentials. Only their SHA-256 hashes are stored in PostgreSQL.
