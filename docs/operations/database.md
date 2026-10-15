# Database operations

D1 is the relational system of record and Drizzle defines its TypeScript
schema. Run remote commands only after confirming the active Cloudflare account
and explicit target.

## Change the schema

1. Edit `app/lib/database/schema.ts` or the schema module it exports.
2. Generate SQL:

   ```bash
   pnpm db:generate
   ```

3. Review the new file under `drizzle/`, including upgrade behavior for
   existing rows, indexes, triggers, and foreign keys. Keep the corresponding
   `drizzle/meta/` snapshot and journal entry consistent with the ordered SQL.
   Handwritten triggers and compatibility transforms still require review.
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
a later release after old readers and writers are gone, or use an explicitly
coordinated cutover. A migration number alone does not establish compatibility.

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

## Clinical pipeline schema boundary (0090–0092)

The [completed deployment](../validation/clinical-pipeline-audit-production-release-2026-10-14.md)
applied these migrations to staging and production:

| Migration | Operational effect |
| --- | --- |
| `0090_clinical_snapshot_invalidation` | Adds dirty-head revision triggers and retry ordering; existing heads become dirty for normal reconciliation. Historical snapshots remain retained. |
| `0091_case_refresh_planning` | Adds durable commands, pinned language and initialization revisions. An old final `refresh_planned` event establishes initialization; missing original family intent remains blocked. |
| `0092_immutable_report_generations` | Replaces GA/SO input uniqueness with nonunique lookup indexes. New executions own separate artifacts. Old input-targeted upserts are incompatible. |

For an environment still before 0092, follow the
[writer suspension and cutover sequence](clinical-pipeline-audit-rollout.md).
Suspend queue delivery, direct HTTP writers and scheduled writers; database
counts cannot prove untracked HTTP drain. Afterward, keep the migrated schema
and use compatible forward releases. Recreating input uniqueness after multiple
generations exist or restoring an old writer is not a supported rollback.

## Read-only verification

Confirm the target before running SELECT-only SQL. These commands use the same
checked-in bindings as the application:

```bash
pnpm exec wrangler d1 migrations list DB --remote --env staging --config wrangler.jsonc
pnpm exec wrangler d1 migrations list DB --remote --config wrangler.jsonc
pnpm exec wrangler d1 execute DB --remote --env staging --config wrangler.jsonc \
  --command "SELECT COUNT(*) AS violations FROM pragma_foreign_key_check;" --json
```

For production, omit `--env staging`; do not use `--env production`. Use the
aggregate [snapshot-recovery queries](runtime.md#dirty-patient-snapshot-recovery)
to assess 0090 progress and [planning recovery](case-refresh-planning-recovery.md)
for 0091. Under 0092, `pragma_index_list('guideline_analysis_runs')` and
`pragma_index_list('second_opinion_reports')` should show the input lookup indexes
as nonunique and no old `guideline_analysis_unique`/`second_opinion_unique` index.
An empty foreign-key check or dirty backlog is not a clinical validation result.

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

Capture a D1 Time Travel bookmark before an incompatible cutover:

```bash
pnpm exec wrangler d1 time-travel info DB --config wrangler.jsonc --env staging --json
pnpm exec wrangler d1 time-travel info DB --config wrangler.jsonc --json
```

`time-travel info` is remote and read-only; it does not use `--remote`. Retain
the bookmark with the release evidence. Restoring it is a separate recovery
decision that must account for writes since the bookmark; a database restore
does not restore Worker code or R2 objects.

For job and document recovery, follow [Runtime operations](runtime.md) instead
of editing status columns by hand.
