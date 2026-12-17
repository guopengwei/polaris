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

## Structural parity and local D1

For changes to Drizzle declarations, SQL or trigger-backed writes, run:

```bash
node scripts/db/check-schema-parity.mjs
pnpm exec vitest run tests/schema-contract.test.ts tests/migrations-runtime.test.ts tests/drizzle-meta.test.ts tests/credit-trigger-migration.test.ts tests/account-data-deletion.test.ts
```

The first command creates two independent in-memory SQLite databases. One
replays journal-ordered SQL. The other executes DDL produced from the live
Drizzle exports. The JSON report compares names, types, defaults, nullability,
primary keys, index keys, sort order and predicates, foreign keys and checks.
It includes the migrated SQL trigger inventory, integrity and foreign-key
checks after applying the repository seed, and digests for the reviewed
structures and immutable inputs. Material differences appear under
`differences`. The command exits nonzero when a reviewed digest or integrity
check changes. Source-only moves must preserve the normalized digests.
A new DDL change requires a reviewed structural diff and a deliberate update
to the gate. The [parity checker](../../scripts/db/check-schema-parity.mjs)
pins SQL, snapshots and journal entries through 0099 in its immutable-input
digest. It replays the entire journal for the schema and trigger checks.
Use the target's migration history to establish what has shipped.

The second command also replays all migrations on an isolated workerd D1
binding with persistence and remote bindings disabled. It repeats an actual
application credit purchase with the same fixture session ID and exercises
snapshot invalidation, the terminal-intent fence and deletion of an account
with a managed artifact. The sql.js tests continue to exercise the broader
application behavior.

### Reviewed differences at migration 0105

Both sides contain 132 tables. Five primary-key columns have an explicit
`NOT NULL` on the Drizzle side and omit it in their handwritten migrations:

| Column | Migration |
| --- | --- |
| `caregiver_email_invitations.id` | 0084 |
| `cohort_refresh_progress.id` | 0085 |
| `llm_terminal_repairs.job_id` | 0089 |
| `message_mutation_clock.id` | 0079 |
| `patient_snapshot_heads.patient_id` | 0081 |

Four are text primary keys on rowid tables. SQLite can accept NULL there
unless an explicit constraint prevents it. The message clock uses an integer
rowid alias and an independent singleton check. The sixth difference is
`llm_jobs.release_set_id`: migration 0063 uses SQLite's default
`ON DELETE NO ACTION`, while Drizzle declares `RESTRICT`. Enforcement timing
can differ for deferred writes. The database maintainer owns the follow-up
to inventory existing rows and plan compatibility before altering constraints.
All 86 trigger definitions live in migration SQL. Their normalized text is
independently fingerprinted.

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

## Workflow and report migrations

Review the target's pending SQL before starting the release workflow. These
migrations change existing data, indexes and write paths. Pause PDF publication
and drain the previous PDF writers before applying 0105. Resume only after
the new writers register ownership before upload. The deployment scripts
leave that coordination to the operator.

| Migration | What changes |
| --- | --- |
| [0101](../../drizzle/0101_case_work_recovery.sql) | Separates dispatch failures from execution attempts, schedules reconciliation and protects direct MTB starts from late registration. |
| [0102](../../drizzle/0102_caregiver_lifecycle.sql) | Clears privileges on ended grants, enforces one live grant per patient and caregiver, and applies Manage decisions with their audit entry. |
| [0103](../../drizzle/0103_publication_receipts.sql) | Publishes a document, its processing job, audit entry and upload receipt together. Trial checkpoints publish the manifest and batch descriptors together. |
| [0104](../../drizzle/0104_release_repair.sql) | Adds the activation revision to active Case Refresh identity, protects publication across cutovers and records per-patient repair attempts. |
| [0105](../../drizzle/0105_report_derivative_ownership.sql) | Registers PDF ownership, captures pending writes during account deletion, removes orphaned report translations and caps translation cache lifetime at 24 hours. |

Check [activation repair](../architecture/case-refresh.md#activation-and-inventory-repair)
and [report erasure](../architecture/data-and-storage.md#erasing-report-presentations)
before retrying interrupted work. Deploying an earlier Worker version leaves
the migrated database in place.

## Document queue leases (0100)

Apply `0100_document_queue_lease.sql` before deploying the document Worker.
The nullable lease column lets in-flight claims finish under their original
deadline. When an interrupted job exhausts its attempts, a trigger marks its
current document and active recovery batch failed in the same write. The
Worker then settles the original payment reservation. [Document recovery](runtime.md#documents)

## Future-runs-only clinical activation (0099)

Migration `0099_future_run_release_activation.sql` adds the release event scope
and the retained-results flag on release sets. Two triggers guard and apply a
scoped activation as one transaction. Installing the migration changes no
clinical pointer or patient state. Historical scope-less audit events retain
their original semantics. Apply the migration before deploying the new app and
Case Refresh Worker. [Activation and verification](deployment.md#case-refresh-release-preparation-and-cutover)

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
