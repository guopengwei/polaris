# Clinical pipeline audit rollout and historical inventory

This procedure accompanies the [October 14 audit](../../.scratch/clinical-pipeline-audit-2026-10-14/README.md).
Local regression tests establish implementation behavior. They do not establish
that an environment has received these changes or that historical artifacts are
clinically correct. No production inventory or repair is part of the local test
run.

The [completed release receipt](../validation/clinical-pipeline-audit-production-release-2026-10-14.md)
records staging and production on schema 0092, all 19 final Worker versions,
resumed queue delivery and zero remaining dirty snapshot heads. It also records
the unproven legacy HTTP drain and the limits of live validation. The cutover
below is for environments still before that schema boundary; do not redeploy
maintenance entrypoints or reapply completed migrations merely to run a
historical inventory.

## Release prerequisites

Follow [deployment](deployment.md), [database operations](database.md) and the
[Case Refresh runtime procedure](runtime.md). Record the target account,
environment, immutable release identity and UTC cutover time in release evidence.
Capture migration status, queue settings, deployed versions and a D1 Time Travel
bookmark first. Prepare the complete matching graph and verify PDF assets before
starting the bounded writer suspension.

The release includes three ordered migrations, with matching Drizzle snapshots
and journal entries:

- `0090_clinical_snapshot_invalidation.sql` adds dirty-head state, its retry
  index and mutation triggers. Existing snapshot heads are marked dirty for
  reconciliation; their historical snapshots remain retained.
- `0091_case_refresh_planning.sql` adds persisted planning intent, initialization
  revisions and pinned language. Completed legacy plans require their final
  planning event; partial plans with unknown intent remain blocked. Follow
  [planning recovery](case-refresh-planning-recovery.md) for those rows.
- `0092_immutable_report_generations.sql` replaces the GA/SO input uniqueness
  indexes with nonunique cache lookup indexes. Each new execution owns its
  report artifact, while earlier report rows remain intact.

Migration 0092 and the corresponding GA/SO writers require a coordinated
cutover. Old writers target the removed unique indexes in their upserts. Queue
pause alone does not suspend every writer:

- Authenticated `POST /v1/guidelines/analyze` and
  `POST /v1/guidelines/second-opinion` run synchronously and publish outside the
  queues. They have no canonical job row or explicit provider deadline.
- GA/SO scheduled sweeps requeue or terminalize jobs; the legacy SO sweep can
  update pending reports and refund payment. They must also be suspended.
- Case Refresh can produce queue work directly, so blocking the GA/SO HTTP
  endpoints alone does not stop admission.

Use the following sequence, recording each deployment and pause timestamp:

1. Check queued/processing counts in both `llm_jobs` and `guideline_jobs`, pending
   report counts, and available invocation telemetry. Stop new admission and
   drain existing work where possible. Zero database counts do not establish
   that synchronous HTTP calls or old cron/queue invocations have exited.
2. Pause delivery for `polaris-guideline` and `polaris-second-opinion` with
   `wrangler queues pause-delivery`, using the matching target configs. Deploy
   temporary bridge entrypoints to those exact services: non-health fetches
   return `503` with `Retry-After`, scheduled handlers do nothing, and queue
   handlers call `retryAll({ delaySeconds: 60 })` without writing or acknowledging
   work. Preserve bindings and record the bridge versions. Pausing retains queued
   messages subject to retention expiry; it does not cancel executing handlers.
3. Establish old invocation completion where telemetry permits. HTTP calls
   have [no fixed wall-time drain guarantee](https://developers.cloudflare.com/workers/platform/limits/).
   If telemetry is unavailable, explicitly record that HTTP drain is unproven;
   a timed wait or zero job count must not be described as proof. An old direct
   upsert reaching D1 after 0092 fails on its removed conflict target instead of
   publishing a report. Provider work may already have incurred cost. Existing
   queue/cron updates need separate scrutiny because they can still execute.
4. Apply 0090–0092 and deploy the matching app and Worker graph while delivery
   remains paused. Keep the window short: GA/SO reject jobs older than **10
   minutes from `queuedAt`**, and sweeps can fail aged jobs. Check the oldest
   accepted job, not just time since pause; any arrivals during maintenance
   also age. Do not promise that retained backlog will resume successfully or
   rewrite timestamps to bypass expiry.
5. Verify schema, active versions, health, queue pause state and any aged-job
   failures before `wrangler queues resume-delivery` and admission resume.
   Record transient failures and use the authorized recovery workflow.

Use the installed Wrangler with the explicit target. For production:

```sh
pnpm exec wrangler queues pause-delivery polaris-guideline --config wrangler.guideline.jsonc
pnpm exec wrangler queues pause-delivery polaris-second-opinion --config wrangler.second-opinion.jsonc
# After the schema and matching graph are verified:
pnpm exec wrangler queues resume-delivery polaris-guideline --config wrangler.guideline.jsonc
pnpm exec wrangler queues resume-delivery polaris-second-opinion --config wrangler.second-opinion.jsonc
```

For staging, use the `-staging` queue names and append `--env staging` to each
command. Queue pause retains messages; never substitute purge or consumer
deletion. A reviewed temporary bridge needs only the following entrypoint,
deployed at 100% to each exact GA/SO service with its existing configuration and
bindings. It is a cutover artifact, not the normal application entrypoint:

```js
export default {
  fetch(request) {
    if (new URL(request.url).pathname === "/health") {
      return Response.json({ status: "maintenance" });
    }
    return Response.json({ error: "maintenance", retryable: true }, {
      status: 503,
      headers: { "Retry-After": "60", "Cache-Control": "no-store" },
    });
  },
  queue(batch) { batch.retryAll({ delaySeconds: 60 }); },
  scheduled() {},
};
```

Record its version and verify the maintenance response, then restore the
reviewed workload entrypoints during graph deployment. The deployment script
does not install this barrier for you. If the graph stops partway through,
assess the deployed subset and job ages before resuming; use only code compatible
with the applied schema. Retain the barrier and recovery evidence in the release
workspace, without clinical logs or secrets.

After 0092, rollback is forward-only at the schema boundary: retain the migrated
schema and deploy a compatible release or forward repair. Do not restore old
writers, and do not recreate input uniqueness once duplicate generations exist.

Prepare and verify the pinned PDF font assets and deploy the renderer according
to [report PDF operations](report-pdf.md). This release uses
`presentation-v2.pdf` derivatives; deploying fonts or a renderer does not replace
old stored bytes. Exact-artifact regeneration follows that document's existing
retry action and preserves the original object. Confirm the actual asset bucket
and Worker bindings for each target.

Verify in a controlled environment that interrupted plans resume, dirty heads
clear after successful rebuilds, replacement reports retain their predecessors,
and PDF actions stay on the selected artifact. Verify runtime/version and
migration evidence before resuming traffic. These checks establish release
operation, not historical clinical validation.
Use the [aggregate dirty-head checks](runtime.md#dirty-patient-snapshot-recovery)
to verify 0090 recovery separately from the document job sweeper. Runtime tail
observations must be bounded and retain only event time/type, outcome, version
and exception counts. Do not capture raw request details, logs or exception text;
a window without events is inconclusive.

## Read-only inventory

The [inventory script](../../scripts/clinical-pipeline-audit-inventory.mjs)
requires the schema through migration 0092. It uses only a SELECT statement;
there is no write mode, and unknown flags including `--write` are rejected.
Default execution is local. Its output contains opaque record IDs and fixed
reason codes, never patient names, emails, dates of clinical events, source
text, reports, prompts, audit notes or R2 object keys. Treat the record IDs as
restricted operational references.
This inventory discovers candidates; it has no clinical review or repair mode.
It is independent of deployment health checks and the general dirty-head sweep.

Choose one UTC cutoff for a scan and reuse it for every page. The timestamp
below is an example; use the recorded rollout cutoff. Print the SQL without
connecting to D1, then run against a synthetic local database:

```sh
pnpm exec node scripts/clinical-pipeline-audit-inventory.mjs \
  --before=2026-10-15T00:00:00Z --limit=25 --print-sql
pnpm exec node scripts/clinical-pipeline-audit-inventory.mjs \
  --before=2026-10-15T00:00:00Z --limit=25
```

After confirming the target, an operator can run the same read-only inventory
against staging or production. Production uses the top-level Wrangler config;
there is no `--env production`:

```sh
pnpm exec node scripts/clinical-pipeline-audit-inventory.mjs \
  --before=2026-10-15T00:00:00Z --limit=25 --remote --env staging
pnpm exec node scripts/clinical-pipeline-audit-inventory.mjs \
  --before=2026-10-15T00:00:00Z --limit=25 --remote
```

Use `--after='<nextCursor>'` until `nextCursor` is null. The page size is capped
at 100. `--kind=<findingKind>` limits a scan to one cohort; retain the same kind,
cutoff and target for its pages. Save each JSON result in the approved restricted
incident/release workspace. The script makes no changes and performs no clinical
adjudication. On failure it emits a fixed error code rather than raw database or
provider output. Check migration status and target configuration before retrying.

The cutoff bounds record creation, not a point-in-time database snapshot.
Current retained records can change between pages. For a strict historical
reconstruction, use a controlled retained export under the database procedure;
otherwise rerun a complete scan after the initial pass and reconcile IDs.

| Finding kind | Candidate selection | Required interpretation |
| --- | --- | --- |
| `document_dates` | A manual document date or retained date-edit audit entry, with derived biomarker/timeline rows | A candidate for past bulk date propagation. Compare original source dates and row provenance; the query cannot reconstruct an overwritten date or prove a bulk rewrite occurred. |
| `corrected_ready` | A ready document whose latest insight carries legacy `manualOverride` | Includes failed extraction overrides and other unverified legacy corrections. The old flag is not evidence of successful fact-level verification. |
| `snapshot_manifest` | Missing/invalid evidence manifest, or document-bearing snapshot without source insight entries | A candidate for incomplete lineage. A present manifest is not a clinical completeness certification. |
| `report_generation` | A GA/SO PDF pair with a legacy artifact ID instead of a per-execution ID | Content and PDF may have diverged under old upserts. Neither a matching timestamp nor an existing PDF proves consistency. |
| `pdf_presentation` | Any stored report-family PDF without the v2 derivative suffix | Includes unsupported-language and other legacy presentation risks. All languages are included because old records do not reliably retain rendering language. A v2 suffix alone does not establish source correctness. |
| `planning_command` | An uninitialized parent without a durable original command | Its missing family selection must be recovered explicitly; never infer a complete bundle from partial items. |

Some records appear in more than one cohort. These are candidates, not confirmed
incident counts. Missing old audit records, already overwritten evidence and
inconsistencies inside apparently complete manifests can evade these predicates.
A zero-row result does not certify the historical corpus.

## Review and replacement

Preserve the original row, artifact identity, source revisions, PDF object and
recorded uncertainty. In the authorized patient workspace, compare retained
source evidence with the affected facts, snapshot manifest and report. Use
Clinical Review Tasks for ambiguous clinical findings; follow the existing
patient-workspace Needs attention or Admin UI review/recovery workflow, according
to the actor's capabilities, rather than writing status or clinical values
through a script. Retained artifacts remain subject to current authorization
and family evidence gates; retention alone does not permit display, PDF or email.

If source inputs can be established, request a new labeled analysis generation
through the authorized workflow. Record the predecessor and replacement IDs,
source/snapshot identity, release/contract versions, reviewer disposition and
reason. Only a presentation defect with unchanged verified source content should
use the exact-artifact PDF regeneration path. A rerender cannot repair an
unsupported clinical assertion or recover missing source provenance.

If inputs or original planning intent cannot be recovered, retain the uncertainty
and route the case for review. Do not silently relabel, overwrite, certify or
claim repair of historical output because this release was deployed. Closure
requires recorded review evidence and, where appropriate, a verified replacement.
