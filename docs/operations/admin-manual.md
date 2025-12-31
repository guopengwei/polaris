# Admin Manual

Guidance for creating Polaris admin accounts, signing in, and operating the
admin console at `/admin`.

## Account setup

- Prerequisites: run database migrations (`pnpm db:apply`) so the auth tables
  exist and ensure the D1 binding is available (`DB` in Wrangler configs).
- Create or reset an admin in the current environment:
  - Quick start (local): `pnpm db:create-admin`
  - Custom values:\
    `pnpm db:create-admin --email=admin@polaris.health --password='StrongPass!1' --name='Polaris Admin' --id=admin_ops`
  - Defaults live in `app/lib/auth/admin-defaults.json` (dev-only:
    `admin@example.com` / `admin@8899` / `admin_user_default`). The script
    upserts the user, marks the email verified, and rewrites the password hash.
- Targeting other environments: pass `--env <env>` to run against remote D1
  (binding defaults to `DB`):\
  `pnpm db:create-admin --env production --email=... --password=... --name=... --id=...`
  (Wrangler must be authenticated). The script swaps `--local` for `--env` and
  uses the configured `DB` binding; include `--binding` if the name differs.
  Always use unique, strong secrets outside local development.
- Mark admin IDs in config so downstream checks include them: set
  `ADMIN_USER_IDS` (comma-separated) in `.dev.vars` and the relevant
  `wrangler*.jsonc` files. Include the user ID you passed to the script.
- Rotation/reset: rerun `pnpm db:create-admin` with a new password or email to
  rotate credentials; it will update the existing record in place.

## Signing in as an admin

1) Start the app (`pnpm dev` locally or use the deployed environment).
2) Open `/auth/sign-in` and log in with the admin email/password you created.
3) After login, navigate to `/admin` (or use the user menu → Admin Panel).
   If you are redirected to `/dashboard`, verify the user role is `admin` and
   that `ADMIN_USER_IDS` contains the account ID.

## Operating the admin console

- `/admin` (Dashboard): view marketplace metrics, recent consents, audit
  highlights, and export jobs. Update campaign status, queue payouts, and
  request export jobs; the page auto-refreshes after actions.
- `/admin/patients`: list patients, create new patients, and delete records.
  - `/admin/patients/:patientId`: edit patient profile fields and manage
    support team connections (add, update permissions/relationship, remove).
- `/admin/users`: read-only list of user accounts (sample view; no mutations
  yet).
- `/admin/audit-log`: filter audit events by action, resource type, actor,
  patient, or date window. Export matching events to CSV or JSON.

## Security notes

- Never deploy with the dev defaults; require strong, unique credentials per
  environment and rotate regularly.
- Keep `ADMIN_USER_IDS` limited to real operator accounts and update it when
  adding or removing admins.
- Exports and audit downloads may contain sensitive data; store and transmit
  them using approved secure channels.
