# Database operations

D1 is the relational system of record and Drizzle defines its TypeScript
schema. Run remote commands only after confirming the active Cloudflare account
and explicit target.

## Change the schema

1. Edit `app/lib/database/schema.ts`.
2. Generate SQL:

   ```bash
   pnpm db:generate
   ```

3. Review the new file under `drizzle/`, including upgrade behavior for
   existing rows, indexes, triggers, and foreign keys.
4. Apply it locally and run focused tests:

   ```bash
   pnpm db:apply
   pnpm d1:writes:check
   pnpm exec vitest run tests/<affected-test>.test.ts
   ```

5. Commit the schema and migration together.

Generated SQL is a starting point, not a substitute for migration design.
Large transforms must be bounded and resumable. Deploy additive/compatible
migrations before Workers that depend on them; split incompatible removals into
a later release after old readers and writers are gone.

## Apply migrations

```bash
# Local Miniflare D1
pnpm db:apply

# Remote staging
pnpm db:apply:staging

# Remote production (top-level Wrangler environment)
pnpm db:apply-prod
```

Inspect migration status with the matching `pnpm exec wrangler d1 migrations
list DB` command and the same `--local`, `--remote`, `--env`, and `--config`
selection used by the apply command.

## Seed and accounts

```bash
pnpm db:seed
pnpm db:create-admin
```

The canonical seed is for local development and the controlled staging fixture
workflow. `pnpm db:seed-prod` exists but production seeding is a material data
mutation and requires an explicit release or recovery reason; it is not a
normal deployment step.

Create/reset the production admin only through the reviewed script and an
approved credential channel:

```bash
pnpm db:create-admin:production
```

The admin script performs idempotent upserts across separate Wrangler calls and
then verifies the result. Retrying after interruption is supported.

## Write model

Polaris assumes no application-level multi-statement transaction. Use unique
idempotency keys, conditional state transitions, single-statement mutations,
and scheduled repair. Never add manual transaction-control SQL or D1 `batch()`
to application, Worker, migration-helper, or recovery code.

Credit ledger writes use a migration-managed SQLite trigger in
`mutation_mode = 'trigger_v1'`. Preserve that single-statement invariant when
changing billing code.

## Backups and destructive changes

Before a destructive migration or emergency repair, capture the target,
current migration state, a recoverable export/backup appropriate to the
account, and the exact rows/objects in scope. Test restore or reverse behavior
outside production. `pnpm db:drop` is local tooling; never use it as a remote
recovery procedure.

For job and document recovery, follow [Runtime operations](runtime.md) instead
of editing status columns by hand.
