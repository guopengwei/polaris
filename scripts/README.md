# Operational scripts

The [Care Space local rehearsal](../docs/operations/care-space-local.md) uses
`scripts/v2/` and `scripts/db/v2-migrations.mjs`. Keep its fixture resources
separate from the v1 operations below.

## Terminal job-state reconciliation

Audit canonical/owner terminal mismatches, unsettled payments, stale document
dispatches, and completed/refunded professional reports:

```bash
pnpm jobs:reconcile-terminal-state -- --remote --limit=100 --worker=guideline
```

The command is dry-run by default. An approved guarded write is explicit:

```bash
pnpm jobs:reconcile-terminal-state -- --remote --write --limit=25 --job-id=<reviewed-job-id>
```

`scripts/` contains executable support tooling. Package-level interfaces and
their exact commands are defined in `package.json`; implementation-specific
arguments are defined by each script.

Use the task-oriented documentation before running a remote mutation:

- [Deployment](../docs/operations/deployment.md)
- [Database operations](../docs/operations/database.md)
- [Runtime operations](../docs/operations/runtime.md)
- [Configuration](../docs/reference/configuration.md)

## Script groups

| Path | Responsibility |
| --- | --- |
| `deploy.mjs` | build and deploy only the main app |
| `deploy-all-workers.mjs` | discover, order, build, and deploy the full Worker graph |
| `env/` | generate/validate local variables and distribute secrets |
| `staging/` | create scoped staging secrets and canonical QA identities |
| `db/` | admin provisioning and D1 write-model validation |
| `queue/` | bounded dead-letter replay tooling |
| `caregiver/` | caregiver-access rollout inventory and idempotent notification tooling |
| `run-all/` | readiness audit and bounded idempotent run-all remediation |
| `release/` | immutable Worker upload/deploy, signed release manifests, prepared release recording, and legacy baseline recording |
| `i18n/` | translation generation/review and locale-contract checks |
| `perf/` | load tests and route budgets |
| `security/` | repository hygiene checks |
| `clinical-pipeline-audit-inventory.mjs` | SELECT-only, cursor-paged historical clinical pipeline candidates |
| top-level audit/backfill scripts | bounded document artifact and provenance maintenance |

Local queue harnesses named `process-*.test.ts` execute through Vitest and are
exposed as package scripts.

The retained `run-all/` write-capable tools are legacy recovery paths only. New
Case Refresh cohorts and release changes use fresh-session Admin UI actions;
patient-scoped reviews and retries use the capability-checked Needs attention
workflow or its admin adapter. Do not add a bearer route or script that bypasses
those surfaces. The [clinical pipeline release](../docs/validation/clinical-pipeline-audit-production-release-2026-10-14.md)
records the completed schema/Worker rollout; it did not activate a new clinical
release set or perform historical clinical repair.

`deploy-all-workers.mjs` does not apply migrations or suspend writers. An upgrade
from pre-0092 GA/SO writers needs the
[coordinated HTTP, cron and queue barrier](../docs/operations/clinical-pipeline-audit-rollout.md)
before the matching graph deploys. Do not restore old input-upsert writers after
the immutable-generation schema is active.

## Clinical pipeline historical inventory

This script requires schema 0092 and an explicit UTC cutoff. Print its SQL
without connecting, then validate against local synthetic data:

```sh
pnpm exec node scripts/clinical-pipeline-audit-inventory.mjs \
  --before=2026-10-15T00:00:00Z --limit=25 --print-sql
pnpm exec node scripts/clinical-pipeline-audit-inventory.mjs \
  --before=2026-10-15T00:00:00Z --limit=25
```

The date is an example; use the recorded cutoff for the investigation. Add
`--remote --env staging` for staging or `--remote` for production after confirming
the target. Continue with `--after='<nextCursor>'` while preserving cutoff,
target and optional `--kind=<findingKind>`. The page maximum is 100. Unknown flags,
including `--write`, are rejected; there is no mutation mode.

Output contains opaque IDs and fixed reason codes, not clinical values or object
keys. Keep it in the restricted investigation workspace. Candidate counts do not
establish defects; zero candidates do not certify historical correctness.
The cutoff limits record creation rather than providing a database snapshot.
Follow the [review and replacement procedure](../docs/operations/clinical-pipeline-audit-rollout.md#review-and-replacement)
instead of using inventory output to overwrite, relabel or delete artifacts.

## Document Insight Artifact Backfill

Inventory legacy inline-text rows in small batches before enabling writes:

```bash
node scripts/backfill-document-insight-artifacts.mjs --limit=25
node scripts/backfill-document-insight-artifacts.mjs --remote --limit=25
```

After verifying the target and backlog, an approved remote migration can use:

```bash
node scripts/backfill-document-insight-artifacts.mjs \
  --remote --write --all --limit=500 --concurrency=8
```

The script enforces a maximum 500-row batch. Verify document detail full-text
loading and molecular tumor board source loading after each batch. The
canonical procedure and recovery notes are in
[Runtime operations](../docs/operations/runtime.md#document-artifact-backfill).

## Safety contract

Legacy Manage relationships remain effectively View until the patient
re-confirms them. Inventory and notify in bounded, resume-safe batches:

```sh
pnpm caregiver:manage-reconfirmation -- --remote --limit=100
pnpm caregiver:manage-reconfirmation -- --remote --write --limit=100
pnpm caregiver:manage-reconfirmation -- --remote --write --limit=100 \
  --after=<next-cursor>
```

The default is report-only. Write mode creates stable audit and email records;
rerunning a batch does not duplicate either record. Output contains opaque IDs
only and never prints names, email addresses, or clinical data.

Run-all snapshot modernization uses the canonical application snapshot builder
through an ephemeral, token-protected maintenance Worker. It is dry-run by
default and bounded to 100 latest legacy snapshots per invocation:

```bash
pnpm run-all:backfill-snapshots -- --remote --limit=100
pnpm run-all:backfill-snapshots -- --remote --write --limit=100 \
  --admin-user-id=<admin-user-id>
```

This snapshot-backfill write mode never starts analyses or charges credits. It
upgrades snapshot schema and condition evidence, records one stable support audit
entry per source snapshot, and leaves ambiguous conditions for guided review.

Clinical re-resolution and historical rework are dry-run by default:

```sh
pnpm run-all:rework-history -- --remote --phase=inventory --batch-id=<batch>
pnpm run-all:compensate-failed-mtb -- --remote
```

See `docs/operations/runtime.md` for the ordered write phases, service
credentials, stop conditions, and verification requirements.

- A command is local unless its implementation or arguments explicitly select
  `--remote` or a named Wrangler environment.
- Production is the top-level Wrangler configuration; staging is
  `--env staging`.
- Inspect first, write second. Use dry-run/read-only modes and small limits
  before a remote backfill or replay.
- Keep repair operations idempotent and resumable. D1 scripts follow the same
  no-transaction-wrapper and no-`batch()` rule as application code.
- Never print or persist secrets, patient content, prompts, report bodies, or
  source excerpts in operational output.
- Record target, command, bounds, version, outcome, and verification for every
  production operation.

## Invalid Deep Search completion intent

`jobs/repair-deep-search-terminal-intent.mjs` inventories at most 100 impossible
completion intents. It is read-only by default. Write mode requires one exact
`--job-id` and a nonempty `--reason`; migration `0089` validates the inconsistency
and preserves the original intent/claim before the normal terminalizer settles
failure. See [the recovery procedure](../docs/operations/codebase-review-recovery.md#impossible-deep-search-completion-intent)
for staging commands, verification and production targeting.

## Report PDF fonts

`node scripts/pdf/prepare-fonts.mjs` downloads and verifies the pinned full Noto
fonts in `config/pdf-fonts.json`. `--bucket <name>` also provisions local R2;
`--remote` explicitly selects remote R2 and is only for an authorized rollout.
Read [Report PDF operations](../docs/operations/report-pdf.md) before upload.
The test-only font subsets must never be used in production.
