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
pins SQL, snapshots and journal entries through 0109 in its immutable-input digest. That is the applied watermark recorded by [production release 50015432565](https://github.com/guopengwei/polaris/actions/runs/50015432565) at commit `10c34f644fe23806d9d19603bca451875bf469bd`.
After each recorded cutover, advance the watermark to the highest migration
applied in either environment, verify those inputs against the deployed SHA,
extend the mutation test and review the new digest before committing it. It replays the entire journal for the schema and trigger checks.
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
```

The remote aliases `pnpm db:apply:staging` and `pnpm db:apply-prod` are
[release workflow](deployment.md#case-refresh-release-preparation-and-cutover)
entry points. They require the verified main revision and an inventory of the
existing database and deployed graph. They are not bootstrap commands.

Inspect migration status with the matching `pnpm exec wrangler d1 migrations
list DB` command and the same `--local`, `--remote`, `--env`, and `--config`
selection used by the apply command.

### September 7 migration history

Staging and production recorded `0072_mtb_replacement_cohorts.sql` at row 73
before `0072_patient_self_service_resolution.sql`. The
[archived SQL](../../tests/fixtures/0072_mtb_replacement_cohorts.sql) comes
from commit `67b285c9f08282ffd5ced7d71274c3bd3693b75a`. Keep it outside
`drizzle/` so that fresh databases use the canonical journal. Never replay
this file or remove the existing migration record.

The [history check](../../scripts/release/migration-history.mjs) verifies
the exact sequence, target database, timestamp, three cohort tables, four
indexes and the definition of `case_refresh_items` including
`requested_language`. Migration 0101 adds two columns to that table.
[The replay test](../../tests/release-migration-history.test.ts) verifies
the expected schema at every subsequent step. Review the fingerprint when
a migration changes any of those objects. Wrangler selects pending files by
name. At 0100 the next file is 0101 on both installations.

## Workflow and report migrations

Review the target's pending SQL before starting the release workflow. These
migrations change existing data, indexes and write paths. Apply the
[writer barrier](#writer-barrier-for-0104-and-0105) before the migration batch.
Do not release the barrier between migrations or during a partial rollout.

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

### Writer barrier for 0104 and 0105

The following signed procedure applies to full release preparation.
[Direct production deployment](deployment.md#direct-production-deployment)
omits signed freeze evidence and staging qualification and refuses pending SQL. It still checks
the journal, single-version traffic, durable work, activation stability and
review assignments. An empty durable queue cannot rule out racing writes.

1. In **each** environment, exclude other deploys and pointer changes.
   Suspend direct HTTP admissions, producers, cron and replay for PDF,
   Case Refresh and research exports (including legacy exporters before 0107), including constituent workers capable of submitting work.
   Drain consumers, then keep delivery paused. Confirm zero active writers,
   leases, outstanding uploads, queued and delayed deliveries, and DLQ items.
   Account for every retry; never discard messages to make the check pass.
   Verify that the freeze survives trigger updates. Missing telemetry blocks
   the release: D1 counts alone cannot establish HTTP or legacy R2 drain.
2. Capture the target's current migration history, global activation revision,
   all 19 active version IDs, freeze controls and zero counts in a restricted
   evidence bundle. The operator must attest these observations, not copy a
   test receipt. Use the protected environment's approval window to supply
   `CUTOVER_RECEIPT_STAGING` or `CUTOVER_RECEIPT_PRODUCTION` before its
   migration job starts. Each receipt must still be current after migration.
   The jobs read these separately in the GitHub `production` environment.
3. [The gate](../../scripts/release/cutover.mjs) checks the approved main SHA,
   applied D1 journal prefix through at least 0100, live single-version 100%
   traffic against the signed inventory, unexpired reservations, open job
   states and activation revision. It repeats inventory and durable checks
   after apply. Migration 0104 pins each linked selection to the current
   activation. For a fully superseded review, the migration preserves its
   original activation under the conditions below.
   Any pending migration requires a drain receipt. A partially deployed
   graph still requires one even with no pending SQL. A complete already
   migrated graph skips this barrier only when all live versions match a
   single recorded signed release at the exact current watermark.
4. Maintain the freeze until the immutable graph uploader confirms all 19
   new versions at 100%. Before resuming, verify the admission revision,
   selected projection and registration-before-upload path. Release staging
   for synthetic browser checks only. On any failure, keep incompatible
   writers stopped, reconcile applied SQL and versions, and obtain new
   evidence for the next run. A prior contract rollback does not downgrade
   the database or restore an older writer.

#### Holding writers in staging

The [staging maintenance control](../../scripts/release/staging-maintenance.mjs)
uses a private R2 object shared by the 11 staging Workers that can submit
or consume PDF, Case Refresh or export work. Verify those exact deployed
versions before relying on it. It has no production target. Static assets
can still be served. Test a Worker route such as `/auth/sign-in`.

Use one operator at a time, exclude other deployments and control changes,
and retain the window UUID privately. From the repository root, inspect the
current state before closing admission.

```sh
node scripts/release/staging-maintenance.mjs status
```

Before issuing a hold, natively pause delivery for every staging queue with a
guarded consumer. The hold command checks the exact queue IDs and their
provider pause settings both before and after closing admission; it records
the initial observation with the R2 hold. Save the window UUID and command
output, even if the command times out. If the post-close verification fails,
the hold remains closed. Reconcile delivery and re-read the hold; never treat
the failed confirmation as a drain receipt.

```sh
window_id="$(node -p 'crypto.randomUUID()')"
printf '%s\n' "$window_id"
node scripts/release/staging-maintenance.mjs hold "$window_id"
node scripts/release/staging-maintenance.mjs status
```

The [Worker handlers](../../workers/shared/staging-maintenance.ts) register
an anonymous marker before checking the hold a second time. The marker
remains through response streaming, background work and document Workflow
steps. HTTP admissions return 503 with a 60-second retry interval. Scheduled
invocations skip application work. Already delivered batches still retry once
and spend one provider attempt; native pause preserves the retry budget for
the waiting backlog. Provision the staging export dead-letter queue before
publishing its binding. Treat queue and DLQ inventories separately from
persisted job receipts. Reconcile any deferred staging export by its existing
job identity and status before any bounded replay; do not create another
export or replay a whole DLQ. Triggers stay registered.

Held document steps keep their original names and back off from 30 seconds to
daily checks for long holds, without entering extraction or settlement while
held. This substantially reduces workflow history growth but is not an
indefinite pause mechanism. For extended windows, inventory and use native
pause/resume for waiting staging Workflow instances; a sleeping step can still
take up to its current delay to resume. Verify the 503 responses, provider
pause, queue and Workflow inventories, and all other barrier checks above.

`tracked` counts registered operations only. Zero cannot establish that work
started before instrumentation finished. Use independent telemetry for
those requests and uploads. A terminated invocation may leave a marker.
Investigate missing telemetry or remaining markers before signing. Avoid
clearing markers by age. The control neither signs evidence nor changes
clinical activation.

Only reopen after verifying a compatible graph and completing the checks
above. Use the original window UUID. Open the R2 hold before resuming native
delivery, to avoid burning retries on resumed queues. Confirm the hold is off,
native delivery is restored, and the same routes serve normal responses
again.

```sh
node scripts/release/staging-maintenance.mjs resume "$window_id"
node scripts/release/staging-maintenance.mjs status
```

#### Exact graph qualification and recovery

The managed Worker uploader, manual deploy commands and qualified app promotion
invalidate forward activation before changing traffic. Each environment's D1
database serializes deployment generations. A completed deployment proves all
19 Workers have exactly one version at 100%. The protected prepare job then
re-reads the live inventory and attaches the matching signed manifest to that
generation. Forward activation and the pointer compare-and-swap run in one
D1 statement; attestation expires after 24 hours. Rerun protected preparation
if it has aged out. The direct code-only lane and standalone promotions do
not renew browser qualification.

Use managed deploy commands for every traffic mutation. Raw Wrangler version
deploys, dashboard traffic changes and other out-of-band writes are not
attested and can invalidate the database's last observation without notice.
Restrict the traffic-write credential to managed operators/workflows. An
emergency write outside this path needs the activation fence closed in advance
and a full graph verification afterward. Do not rely on SHA equality or
historical prepared rows after any out-of-band change.

If deployment fails while the generation is open, leave activation blocked.
Use `node scripts/release/graph-attestation.mjs status <environment>` to
identify the deployment generation after locating the failed job. Cancel or
otherwise prove every prior writer for that generation has stopped. Only then
may an operator run `node scripts/release/graph-attestation.mjs abandon <environment> <generation>`.
This clears the lock, **not** the mixed-graph blocker. Rerun the managed
rollout to verify an exact single-version graph, then qualify it if forward
activation is needed. A pointer-only rollback never deploys old binaries;
confirm the previous contract is supported by the verified graph before
selecting it.

A staging rehearsal takes the exact release ID from the qualifying job and
refuses a baseline whose broad-refresh work could be suspended. Before
switching, it records the baseline and scope in the rehearsal evidence; the
activation event includes the baseline ID/revision for durable recovery if
the runner dies. If a rehearsal is interrupted, use that evidence and the
current pointer/revision. Restore future-only only if the rehearsal still
owns that revision; otherwise leave the operator's newer decision intact.

#### Superseded review verification

An unlinked review can remain open only when its release is retired, its
plan is initialized, every item is settled or waiting on review, and every
family has a newer selection for the same patient. Both the selected item
and the newer request must agree with the projection. The activation in
effect at admission must be unique and match the retired release.

The [release check](../../scripts/release/cutover.mjs) reuses the selection
in [0104](../../drizzle/0104_release_repair.sql) before the migration. After
migration it checks the persisted revision against the unique observed
activation or rollback at admission, alongside settled items and successor
ownership. Inspect `historicalReviews` alongside `unsafeRefreshes`. The historical
count must stay constant and the unsafe count must remain zero. A missing revision
aborts the SQL. A mismatched revision stops deployment. The backfill changes
only `case_refreshes.activation_revision`. It leaves review decisions, current
selections, items, billing and the active release unchanged.

#### Signed drain receipt format

An independent operator uses the dedicated protected `CUTOVER_SIGNING_KEY`
and [signManifest(canonical(payload), key)](../../scripts/release/manifest.mjs).
Supply the resulting JSON, including `manifestDigest` and `signature`. Do not
store evidence, receipts or keys in the repository or in workflow inputs.
The payload has these exact fields; unknown, omitted or stale claims fail:

- `purpose`: `polaris-writer-drain-v1`; `holdUntilGraphVerified`: true;
  `observedAt`: integer UTC epoch seconds, age 0–900 seconds;
  `evidenceDigest`: `sha256:` followed by the 64 lowercase hexadecimal digits
  of the evidence bundle's SHA-256. Retain that bundle privately for review.
- `environment`, `accountId`, `databaseId`, `gitSha`, `runId` and `runAttempt`
  as strings, `activationRevision` as a number (zero without a pointer),
  `pending` as the exact ordered list of outstanding SQL filenames, and
  `activeVersions` mapping every Wrangler source filename to its version UUID.
- `pdf`, `caseRefresh` and `researchExports`: one object per lane. Each contains
  `queue` and `deadLetterQueue` from the target's consumer config (use null for
  the export worker's absent DLQ), booleans
  `producersPaused`, `consumersPaused`, `httpPaused`, `cronPaused` and
  `replayPaused` (all true), plus numeric `inFlight`, `leases`, `queued`,
  `delayed` and `deadLetters` (all zero). These are signed observations,
  not autonomous queue controls or verification of the private bundle.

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
