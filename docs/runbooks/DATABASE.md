# Polaris Database Management Runbook

This runbook covers routine operations for the Cloudflare D1 (SQLite) database and Drizzle ORM used by Polaris.

## Prerequisites
- Node.js and `pnpm` installed.
- Cloudflare `wrangler` authenticated.

## D1 Write Model

Do not use manual `BEGIN`/`COMMIT` wrappers in application, worker, migration,
or recovery scripts for Polaris D1 workflows. Treat multi-step operations as
non-transactional and design them so execution can stop after any single D1
statement.

Preferred patterns:

- patient-scoped idempotency keys for retryable uploads and queue requests
- guarded single-row updates for status changes
- unique indexes for duplicate suppression
- scheduled sweepers for persisted jobs that were not enqueued
- small, bounded maintenance scripts for backfills

Application and operational code must not call D1 `batch()`. Run
`pnpm d1:writes:check` to enforce this rule. Credit mutations are the one
specialized write model: a `mutation_mode = 'trigger_v1'` ledger insert invokes
the migration-managed SQLite trigger that validates and applies its wallet
change within that single statement.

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

The provisioning script executes the idempotent user and credential upserts as
separate Wrangler invocations, then runs a verification query. A failure can be
retried safely; the script does not issue SQL transaction-control statements.

## 4. Emergency Operations

### Dropping the Database (LOCAL ONLY)
**DO NOT RUN THIS IN PRODUCTION.** This is for resetting your local environment.
```bash
pnpm db:drop
```

## 5. Document Pipeline Migrations

The document-pipeline optimization work currently uses these migrations:

- `0029_document_pipeline_foundation_indexes.sql`: latest-insight read index
  and `document_entities` de-duplication/uniqueness.
- `0030_document_status_upload_reliability.sql`: `documents.status_version`,
  upload idempotency ledger, and document enqueue recovery columns.
- `0031_document_artifact_storage_metadata.sql`: R2 artifact reference columns
  for extracted text/markdown and `patient_context_snapshots.schema_version`.
- `0032_analysis_lineage.sql`: `analysis_lineage` for analysis run input
  lineage.
- `0033_document_date_provenance.sql`: `documentDate` field mapping for clinical
  timeline chronologies.

Apply these before deploying workers that write the new columns. For production
rollouts, deploy in the usual sequence: migration first, then the document
worker and app/AI workers that read or write the migrated schema.

## Troubleshooting

- **Migration Conflicts:** If a migration fails because of existing tables, you may need to use `wrangler d1 migrations` manually or drop your local database and start over.
- **D1 Remote Connection Issues:** Ensure your `wrangler.jsonc` has the correct `database_id` and that you are authenticated with an account that has access to the Cloudflare zone.
