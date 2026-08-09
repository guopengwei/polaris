# Polaris Database Management Runbook

This runbook covers Cloudflare D1 and Drizzle ORM operations for Polaris.

## Prerequisites

- Node.js and `pnpm`.
- Wrangler authenticated to the intended Cloudflare account.
- A reviewed, committed migration and an approved recovery point for remote
  changes.

## D1 write model

Do not use manual `BEGIN`/`COMMIT` wrappers in application, Worker,
migration, or recovery scripts. Treat multi-step D1 operations as
non-transactional and safe to stop after any statement.

Prefer:

- patient-scoped idempotency keys;
- guarded single-row status updates;
- unique indexes for duplicate suppression;
- scheduled recovery for persisted but unqueued jobs; and
- small, bounded backfills.

`db.batch()` may reduce round trips but is not a correctness boundary.

## Generate and apply migrations

After editing `app/lib/database/schema.ts`:

```bash
pnpm db:generate
pnpm db:apply
```

Review the generated SQL and commit it with the matching
`drizzle/meta/_journal.json` change. The journal is the only authoritative
migration sequence. Report its current tip dynamically:

```bash
pnpm db:migrations:latest
```

Never copy a static "current migration" list into a runbook.

## Remote status and apply

Check the exact target before deploying Workers:

```bash
pnpm db:migrations:status:staging
pnpm db:migrations:status:production
```

The staging command builds a source-root config from the isolated resource
manifest. This keeps `migrations_dir: "drizzle"` relative to the repository,
not `build/server`.

If pending migrations are reported:

1. Confirm the D1 database name and ID belong to the intended target.
2. Review each pending SQL file and its backward compatibility.
3. Confirm the target recovery point.
4. Apply and immediately re-list migrations:

```bash
pnpm db:migrations:apply:staging
pnpm db:apply-prod
```

The wrapper fails if any migration remains pending after apply.

## Rollout and recovery

Apply additive schema changes before deploying readers or writers that need
them. Keep old and new code compatible through the multi-Worker rollout.

D1 migrations are not rolled back by the deployment orchestrator. If a remote
migration causes an incident:

- stop the Worker rollout;
- use the approved D1 recovery process when data restoration is required; or
- deploy a reviewed forward corrective migration.

Do not edit the Drizzle journal to make a failed migration appear applied.

## Seeding

```bash
pnpm db:seed
pnpm db:seed-prod
```

Production seeding must be reviewed separately from schema deployment.

## Administrator account creation

```bash
pnpm db:create-admin
pnpm db:create-admin:production
```

Use target-specific credentials and verify the selected D1 configuration before
creating or resetting an administrator.

## Emergency operations

`pnpm db:drop` is local-only. Never run destructive database commands against
a remote target without an independently reviewed recovery plan.

## Troubleshooting

- If a migration fails because an object already exists, inspect the remote
  migration list and schema. Do not mark it applied manually.
- If the remote connection fails, verify Wrangler authentication and the
  target-specific D1 ID in the deployment resource manifest.
- If deployment preflight reports pending migrations unexpectedly, rerun the
  status wrapper with the same manifest and confirm the source-root config was
  generated and removed.
