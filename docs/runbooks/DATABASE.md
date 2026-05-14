# Polaris Database Management Runbook

This runbook covers routine operations for the Cloudflare D1 (SQLite) database and Drizzle ORM used by Polaris.

## Prerequisites
- Node.js and `pnpm` installed.
- Cloudflare `wrangler` authenticated.

## 1. Generating & Applying Migrations

When schema changes are made in `app/lib/database/schema.ts`, you must generate and apply a migration.

### Local Development
```bash
# Generate the SQL migration file
pnpm db:generate

# Apply the migration to the local D1 database
pnpm db:apply
```

### Production / Remote
```bash
# Generate the SQL migration file locally (if not already done)
pnpm db:generate

# Commit the migration file to version control before deploying!

# Apply the migration to the production D1 database
pnpm db:apply-prod
```

## 2. Seeding the Database

Seeding populates the database with initial required data (e.g., standard guideline definitions, testing data).

### Local Development
```bash
pnpm db:seed
```

### Production / Remote
```bash
pnpm db:seed-prod
```

## 3. Administrator Account Creation

You can create or reset the default administrator account. By default, values are loaded from `app/lib/auth/admin-defaults.json`.

### Local Setup
```bash
pnpm db:create-admin

# Or with custom credentials:
pnpm db:create-admin --email=admin@polaris.dpath.ai --password=NewPassword123
```

### Production Setup
To create an admin in the remote production database:
```bash
pnpm db:create-admin:production

# Or with custom credentials:
pnpm db:create-admin --env production --email=admin@polaris.dpath.ai --password=NewPassword123
```

## 4. Emergency Operations

### Dropping the Database (LOCAL ONLY)
**DO NOT RUN THIS IN PRODUCTION.** This is for resetting your local environment.
```bash
pnpm db:drop
```

## Troubleshooting

- **Migration Conflicts:** If a migration fails because of existing tables, you may need to use `wrangler d1 migrations` manually or drop your local database and start over.
- **D1 Remote Connection Issues:** Ensure your `wrangler.jsonc` has the correct `database_id` and that you are authenticated with an account that has access to the Cloudflare zone.
