# Runtime operations

Operate Polaris from durable state outward: inspect the D1 job/request record,
the referenced R2 object, queue/Worker logs, and PHI-safe metrics before taking
action. Prefer the owning sweeper or an idempotent repair script to manual row
changes.

## Environment and secret changes

The variable inventory is `config/env.manifest.json`; secret distribution is
`scripts/env/push-secrets.mjs`.

```bash
pnpm env:generate
pnpm env:check
pnpm env:push:staging
pnpm env:push:production
```

The push commands are remote mutations. Use the staging bootstrap flow for the
normal fail-closed staging policy instead of copying every local provider and
payment secret. See [Configuration](../reference/configuration.md).

See [October 14 recovery procedures](codebase-review-recovery.md) for invalid Deep
Search completion intent, interrupted Case Refresh admission, attachment email and
payment recovery, and professional artifact erasure/auditing.

The [clinical pipeline release](../validation/clinical-pipeline-audit-production-release-2026-10-14.md)
records the completed staging/production deployment of migrations 0090–0092.
Use [planning recovery](case-refresh-planning-recovery.md) for interrupted
initialization and the [historical inventory procedure](clinical-pipeline-audit-rollout.md)
for retained evidence/report candidates. Deployment does not certify or repair
historical clinical output.

## Queue and job triage

For any stuck workflow, capture:

- durable job ID, owning user/patient ID, job type, status, stage, attempt and
  lease timestamps;
- enqueue timestamp/error and idempotency key;
- referenced input version, Patient Snapshot or source-selection hash;
- payment reservation/status where applicable;
- R2 object existence for required source/output keys; and
- safe Worker logs and dead-letter records for the same trace/job ID.

Do not reset status to `queued` or publish an improvised message before checking
the consumer's claim and idempotency rules. A stale writer can otherwise
overwrite a newer result or charge twice.

Canonical LLM jobs record dispatch separately from execution. Inspect
`dispatch_pending_at`, `queue_enqueued_at`, `dispatch_attempts`,
`dispatch_generation`, and `last_dispatch_error` before treating a queued job
as a slow model call. Pending dispatches are retried by each owning Worker every
minute; execution leases retain their longer stuck-job thresholds.

Campaign export recovery also runs every minute. A queued export with no saved
payload (including legacy seed rows), malformed JSON, or an invalid queue
message becomes `failed` with `QUEUE_PAYLOAD_INVALID` and the PHI-safe
`queue_payload_invalid` dispatch marker. Its original payload is retained for
diagnosis; the Worker does not reconstruct patient identity or export scope.
Other valid exports in the batch still dispatch, and jobs claimed, canceled,
or deleted after the recovery scan are skipped. A transient queue-send failure
remains queued with `queue_send_failed` for the next recovery run. Submit a new
export through the normal consent-checked flow if an invalid request is still
needed; do not fabricate a payload or reset the failed row to queued.

Generic template email processing excludes report attachments and claims only
due `pending` rows and expired `processing` leases. Retry counts 1 and 2 remain
eligible; a due row already at the three-attempt limit is claimed and moved to
`failed` without another send.
Future `scheduled_at` rows remain untouched. If pending email health does not
drain after the 15-minute notification cron, group rows by `status` and
`retry_count`, then inspect due time and lease expiry without selecting the
recipient, subject, or payload.

Audit legacy jobs whose completed result was not mirrored to terminal job state
without writes by default:

```bash
pnpm jobs:reconcile-terminal-state -- --remote --limit=100 --worker=guideline
```

After reviewing the exact job/result pairs, apply the guarded reconciliation:

```bash
pnpm jobs:reconcile-terminal-state -- --remote --write --limit=25 --job-id=<reviewed-job-id>
```

### Admin Operations surface

`/admin/operations` is the only write-capable Case Refresh operational surface.
It reads canonical jobs, refresh cohorts/items/events, Clinical Review Tasks,
admission weight, release sets, pending emails, dead letters, compatibility
runs, and invariant counts. Each health count is independently recoverable: a
failed query renders unavailable rather than silently becoming zero. Overall
state is:

- `critical` when the active release has failed jobs, terminal job/item state
  diverges, or current results are missing provenance;
- `unavailable` when a metric cannot be read and no known critical condition
  takes precedence;
- `warning` when dispatches are overdue, emails or dead letters are pending,
  or clinical reviews are open; and
- `healthy` otherwise. Normal in-flight jobs, runs, refreshes, and admission
  reservations do not indicate an incident.

All-time failed jobs remain visible as historical context and do not drive the
badge. Pending dead letters remain actionable regardless of age; do not delete
or mark them resolved solely to clear a warning. Admission weight counts only
unexpired active reservations. Current-release failures and both invariant
counts are displayed separately from historical totals.

The page records its read time and links to read-only audit or research detail
surfaces. Admins can start the history cohort, pause/resume/cancel/exclude a
refresh, resolve/exclude a Clinical Review Task, and activate or roll back a
release. Each mutation requires a fresh session, expected revision, and reason,
and writes an append-only event. The page cannot deploy code, alter schema, or
rewrite an artifact. Patient-scoped reviews and recovery are available through
Needs attention to patients, proxy owners and confirmed managing caregivers
as well as admins.
Professional membership is not required for these actions.

### Case Refresh triage

Start with `patient_analysis_state`, then follow `refresh_id` and
`refresh_item_id` to the parent, dependency graph, canonical `llm_jobs` row,
artifact provenance, payment, and admission reservation. Do not infer an owner
from a Worker name or encoded ID. The revision-aware reconciler runs every
minute with bounded batches. A terminal canonical job with a nonterminal item is
repaired when its batch is processed; the cadence is not a one-minute completion
guarantee. Inspect the active backlog, scan progress and invocation outcomes
before escalating.

Capacity is the sum of unexpired active leases by Worker across all release
sets. An expired row still marked `active` is a sweeper lag, not live capacity.
Use the query and limits in [Deployment](deployment.md#case-refresh-release-preparation-and-cutover).
Automatic release/document refresh payments must be `free_upgrade` with zero
credits. Deep Search and professional reports are not automatically rerun.

`planned` means an item is waiting for admission; it is not synonymous with
`queued`. A recovered item can retain a canonical job created before interrupted
linkage, so inspect its execution generation before creating or replaying work.
The reconciler scans up to 50 refreshes per invocation and rotates active parents
by scheduling timestamp. A parent timestamp that never advances across enough
scans to cover the active backlog is a scheduler-fairness failure.

Before diagnosing a planned item as capacity-blocked, compare the parent's
`planning_revision` and `initialized_revision`. Admission requires equality
and initialized item state. A gap means the stored plan is still being rebuilt,
not that its families have all been accepted for execution. Inspect
`planning_command_missing` and `planning_resume_failed` under
[planning recovery](case-refresh-planning-recovery.md); never set revision
columns by hand. Family extensions preserve existing billing intent and add
their complete dependency closure before new admission.

Release activation and rollback must use Admin Operations. Never repair
`release_activations`, currentness, or release status with direct D1 writes.
See [Case Refresh](../architecture/case-refresh.md) and the
[original activation receipt](../validation/production-case-refresh-cutover-2026-09-05.md).
The October deployment preserved that clinical activation pointer; deployed
Worker versions are recorded separately in its release receipt.

### Dirty Patient Snapshot recovery

Governed mutations mark `patient_snapshot_heads.dirty` and increment its
revision in D1. Dirty-aware reads rebuild immediately. Case Refresh's minute
reconciler retries at most 50 dirty heads per pass, rotating by
`refresh_attempted_at`; failures retain the dirty bit. It runs after earlier
resolution, planning and terminal-projection work, so an earlier failure can
prevent a pass from reaching snapshot repair.

Use aggregate-only checks first, with the target selection from
[database operations](database.md#read-only-verification):

```sql
SELECT COUNT(*) AS total_heads,
       SUM(CASE WHEN dirty = 1 THEN 1 ELSE 0 END) AS dirty_heads,
       SUM(CASE WHEN dirty = 1 AND refresh_attempted_at IS NULL
                THEN 1 ELSE 0 END) AS dirty_never_attempted,
       MAX(refresh_attempted_at) AS latest_attempt_utc_epoch
FROM patient_snapshot_heads;

SELECT strftime('%Y-%m-%dT%H:%M:00Z', refresh_attempted_at, 'unixepoch')
         AS attempt_utc_minute, COUNT(*) AS heads
FROM patient_snapshot_heads
WHERE refresh_attempted_at IS NOT NULL
GROUP BY attempt_utc_minute
ORDER BY attempt_utc_minute DESC
LIMIT 5;
```

If attempts do not advance, check the deployed Case Refresh version, schedule
and exceptions before the dirty scan. If attempts advance but heads remain
dirty, investigate rebuild failures or continuing mutations with authorized
record-level diagnostics. Empty context can publish a null head and clear dirty
state through the same revision comparison; never force-clear dirty manually.

Document cron's `repairPendingPatientSnapshots` handles completed document jobs
marked `snapshot_refresh_pending`: it settles payment, rebuilds their snapshot
and emits the event before clearing that job marker. It does not scan all dirty
heads or write the dirty reconciler's attempt timestamp. A successful document
cron therefore does not establish Case Refresh reconciliation health.

Observe enough bounded passes to cover the backlog. A tail window without events
is inconclusive; use invocation metadata and durable aggregate progress together.
The [October deployment evidence](../validation/clinical-pipeline-audit-production-release-2026-10-14.md)
records 72 production heads clearing in passes of 50 and 22 despite inconclusive
Case Refresh tail windows. Clean heads establish rebuild progress, not historical
clinical correctness.

### Retry failed Case Refresh executions

Needs attention provides free replacement recovery for all five standard
analysis families and failed document ingestion. Admin Operations remains an
operational adapter. Recovery checks the current source revision, patient
capability, settled payment and paused/canceled/excluded state. It retains the
failed canonical job and original payment and creates a zero-credit replacement
through normal capacity admission.

The immutable command journal enforces the shared five-minute, three-per-issue
and ten-per-patient limits. Duplicate commands reuse their execution. Interrupted
resolution/recovery is repaired by the minute Case Refresh reconciler. Inspect
`patient_resolution_commands` and `patient_resolution_phases` to locate an
accepted command's last completed phase; do not reset jobs or edit the journal.
See [Needs attention](../architecture/patient-actions.md).

Before production recovery, diagnose provider failures using authorized
historical telemetry or a synthetic probe. Capture only safe diagnostics. A
small probe that succeeds does not explain a historical timeout or quota event.
Monitor unresolved-action age, processing without executable work, command
completion and resume latency, retry throttles, provider failure rate, and
payment/reservation invariants. Preserve reports and ledger history.

### Report-index discrepancies

The Reports index is derived at request time; there is no aggregate row to
repair. If a family card or history entry looks wrong, inspect the owning
family table, its Patient Snapshot reference, report manifest/language, and PDF
key. A pending or failed row belongs in the family card but not completed
history. Missing snapshot provenance displays unavailable, and a snapshot
other than the newest patient snapshot displays stale.

For guideline analysis and second opinion, input identity is a cache lookup,
not a unique report identity after 0092. Each execution owns its report artifact;
retries of that execution recover the same ID, while replacement executions
retain previous rows and PDFs. Check `result_ref`/`result_id` and the selected
artifact's PDF key. Do not choose a newer matching-input row to repair an older
job or PDF link. Second Opinion runs from the pinned snapshot and stores its own research citations.

For aggregate caregiver Reports, first verify the relationship and
`clinical-report.read`; unauthorized patients are removed before the read
model runs. Do not add a direct link that escapes the selected support-patient
workspace. See
[Report and Queue read models](../architecture/report-and-queue-read-models.md).

### Documents

Inspect `documents`, `document_processing_jobs`, `document_upload_attempts`,
the source R2 object, and `job_payment_records`. For a processing queue job,
`queue_lease_expires_at` is the next time another Worker can take ownership,
in Unix milliseconds. Migration 0100 adds this field. A Worker renews its
two-minute lease every 30 seconds while it processes the report, including
time spent waiting for a provider. A duplicate delivery waits until the current
lease expires.

After an interruption, redelivery can claim the same job at expiry. A
one-minute sweep also re-enqueues paid uploads with expired leases or stale
queue acknowledgements. Allow up to one sweep interval after expiry, plus
queue delivery time. Claims started by an older Worker have an empty lease
field and retain their original 30-minute window. Once the job exhausts its
attempts, recovery marks it failed and releases the original payment
reservation. The patient or managing caregiver can then use **Retry processing**.
Resolve missing R2 objects or payment records before attempting recovery.

### Native queue dead letters

AI, document, Deep Search, PDF, and professional-report queues use native DLQs
in production and staging. Provision the names declared in their Wrangler
files before deploying consumers. Inspect them with `wrangler queues list` and
the Cloudflare dashboard. Replay only after fixing the cause: move a bounded
set of unchanged canonical envelopes to the owning queue, verify guarded
terminal state, and only then acknowledge the DLQ messages.

Professional-report request identity pins snapshot, language,
audience/source-result, and prompt/schema versions. Each retry after failure
gets a new job, idempotency key, payment record, and `replacesJobId`; refunded
history is never charged or reopened.

Current Trial Candidate Assessments run on the trial-matcher queue only when
`TRIAL_CANDIDATE_ASSESSMENT_ASYNC_V1=true`. Disabling the producer fails closed
and does not restore synchronous or legacy generation. Keep the consumer
deployed until queued assessments drain.

For local or controlled test recovery:

```bash
pnpm queue:process-stuck
```

The upload idempotency key is patient-scoped. A retry with the same key should
reuse the durable attempt/document instead of creating a second charge.

### Guideline recommendation and run-all

Patient snapshots use condition resolver v3. The snapshot hash includes the
resolved condition, its candidates, source identifiers, and resolver version.
Guideline recommendation contract v2 reuses work only when snapshot hash,
language, limit, condition fingerprint, and contract version all match. A
schema-v2 snapshot or recommendation job without
`recommendationContractVersion: 2` is intentionally not reusable.

Inspect `run_all_runs`, `run_all_child_jobs`, both the legacy `guideline_jobs`
row and canonical `llm_jobs` row, and every linked `job_payment_records` row.
For a completed recommendation, classify its persisted result through the
run-all outcome rules: at least one usable recommendation is a result, while a
valid empty recommendation array is the expected not-applicable outcome.

Recommendation failures use these safe terminal or retry categories:

- `guideline_recommendation_not_applicable` means the provider returned a
  valid empty set. This is an expected no-result outcome: the job is refunded,
  acknowledged, and not copied to `integration_dead_letters`.
- `guideline_recommendation_provider_error`,
  `guideline_recommendation_incomplete`,
  `guideline_recommendation_unparseable`, and
  `guideline_recommendation_invalid_output` are retryable while the attempt and
  latency budgets permit. Exhausted failures are refunded and dead-lettered.

In run-all v2, a no-result recommendation produces the expected child code
`guideline_recommendation_not_applicable`. A Guideline Analysis that needed
that recommendation is skipped with `prerequisite_not_applicable`. Second
Opinion, Trials and eligible Molecular Tumor Board work continue. Provider and structured-output failures remain
unexpected and produce `partial_failed` or `failed`. Legacy v1 retains parent
error `no_recommendations`. Verify every child payment rather than inferring
settlement from the parent status.

`active_run_exists` is a rejected duplicate request and does not create another
`run_all_runs` row. The Explore page reports the existing run as in progress.
After polling observes a failed parent, it renders `no_recommendations`
separately from a temporary service failure.

Do not rewrite a historical charged payment to `refunded`. If an older empty
recommendation was charged before this behavior shipped, use the reviewed
admin credit-adjustment path with a stable idempotency key, retain the original
payment and usage entries, and verify the compensating ledger entry and wallet
balance.

Failed charged MTB reports use the same append-only rule:

```sh
pnpm run-all:compensate-failed-mtb -- --remote
pnpm run-all:compensate-failed-mtb -- --remote --write \
  --admin-user-id=<admin-user-id>
```

The transaction ID is `remediation:failed-mtb:<payment-record-id>`. The
command is dry-run by default and verifies the resulting wallet balance.

### Molecular Tumor Board

Use [Molecular Tumor Board](../molecular-tumor-board.md) for the current source,
job, retry, report-version, UI, and polling contract.

For a reported route 500, compare the managed-patient MTB route with another
child route for the same authorized session, then isolate source discovery,
task loading, and patient-name lookup. A source failure after the document and
insight queries usually points to R2 artifact resolution. Verify the referenced
objects individually, but also check fan-out: successful individual reads do
not prove that an unbounded concurrent loader is safe.

Do not reopen a terminal `llm_jobs` row. A user retry of terminal failed MTB
work must create a new replacement identity with retry-suffixed idempotency and
generation keys. Confirm that the original failed payment remains refunded and
that the replacement progresses together across `ai_tasks`,
`molecular_tumor_board_reports`, `llm_jobs`, and `job_payment_records`.

Queued and processing reports have no completed manifest. The page must render
its pending status surface directly and poll the refresh action; a missing
manifest during active work is not an unsupported completed report. The UI is
single-column: generation controls precede a full-width report surface.

### Clinical history rework

Historical clinical rows are reworked with the resumable phase runner. Run
each phase in order; writes are capped at ten generation units with concurrency
two. Inventory is always safe to run without service credentials.

```sh
pnpm run-all:rework-history -- --remote --phase=inventory --batch-id=<batch>
pnpm run-all:rework-history -- --remote --phase=inventory --batch-id=<batch> \
  --write --admin-user-id=<admin-user-id>
pnpm run-all:rework-history -- --remote --phase=archive --batch-id=<batch> \
  --write --admin-user-id=<admin-user-id>
```

Continue with `regenerate`, `promote`, then `verify`. Write phases require the
access-controlled clinical rework service URL and API token. The runner
archives and checksum-verifies the original row before generation, binds each
replacement to the original snapshot and parameters, creates `free_admin`
payment rows, and promotes only validated replacements. Missing historical
inputs become `manual_source_unavailable`; they are never silently promoted.

To refresh the current user-visible case for every patient with at least one
ready document, use the bounded current-case runner after deploying the app
version that contains the maintenance route:

```bash
pnpm run-all:reprocess-current-cases -- \
  --remote --scope=all-current --max-batches=1 --batch-id=<reviewed-batch-id>
pnpm run-all:reprocess-current-cases -- \
  --remote --write --scope=all-current --max-batches=1 --batch-id=<reviewed-batch-id>
```

The runner installs a random, temporary `CLINICAL_REPROCESS_TOKEN` on the main
app, invokes batches of at most five cases, and deletes the token in cleanup.
Writes require an explicit scope and a bound of 1–100 batches. Use the returned
`nextCursor` to resume a reviewed batch with the same batch ID.
Admin recovery always uses the latest orchestration version, creates
deterministic run identities, and uses `free_admin` payment rows so patient and
caregiver balances are unchanged. Reusing a batch ID is idempotent.

For a reviewed, targeted recovery, combine `--cursor=<previous-patient-id>`,
`--limit=1`, and `--max-batches=1`. The cursor must be the immediately preceding
eligible patient from a read-only production query; always dry-run the exact
command before adding `--write`.

If cleanup fails, delete the temporary secret explicitly before retrying:

```bash
pnpm exec wrangler secret delete CLINICAL_REPROCESS_TOKEN \
  --config wrangler.jsonc
```

Confirm the interactive deletion prompt. Wrangler 4.125 does not support a
`--force` option for `secret delete`.

Review `ambiguousCount`, `retryableFailureCount`, and the PHI-safe opaque issue
IDs after every pass. An ambiguous primary condition requires authorized human
selection and must never be guessed by a maintenance operation. Monitor the
deterministic `rework:v3:run-all:case-refresh:<batch-id>:` runs and all child
payments until terminal before declaring the refresh complete.

Failed document ingestions can be retried through the same guarded runner after
reviewing their status and latest job state:

```bash
pnpm run-all:reprocess-current-cases -- \
  --remote --scope=failed-documents --batch-id=<reviewed-batch-id>
pnpm run-all:reprocess-current-cases -- \
  --remote --write --scope=failed-documents --max-batches=1 --delay-ms=30000 \
  --batch-id=<reviewed-batch-id>
```

This scope excludes documents already queued or processing. It also excludes
`manual_review` documents because those require a human decision and must not
be automatically promoted or repeatedly reprocessed.

Inventory charged historical empty recommendations locally by default, or
against production with an explicit remote target:

```bash
pnpm run-all:remediate-empty-guidelines -- --remote --limit=100
```

Save and review the reported payment IDs and total credits. An approved batch
of at most 100 requires the admin actor and preserves the original payment and
usage rows:

```bash
pnpm run-all:remediate-empty-guidelines -- \
  --remote --write --limit=100 --admin-user-id=<admin-user-id>
```

Use `--patient-id=<id>` to put a specifically reported patient first in the
reviewed batch. The compensating transaction ID is
`remediation:empty-guideline:<payment-record-id>`; reruns are no-ops.

### Guideline dead letters

Use the repository replay command only after classifying the failure and
confirming the target URL/token:

```bash
pnpm queue:replay:guideline-dead-letters -- \
  --worker-url=https://<target-guideline-worker> \
  --api-key=<API_AUTH_TOKEN>
```

The command can create provider traffic and new writes. Use a bounded selection
and verify terminal state after replay.

Do not replay `guideline_recommendation_not_applicable`; it is intentionally
not a dead letter. Before replaying an exhausted structured-output failure,
confirm that the deployed Worker includes the compatible provider response
schema and runtime validator.

### Second-opinion structured-output failures

Inspect the matching `guideline_jobs` and `llm_jobs` rows, pinned Patient Snapshot,
`second_opinion_reports`, `job_payment_records`, and
`integration_dead_letters`. A terminal generation failure has no successful
report row and should have a refunded payment.

The safe marker appended to the public error begins with
`second_opinion_output_invalid:`. Current categories distinguish a truncated
response, a non-object response, missing top-level fields, invalid diagnostic
certainty, inconsistent assessment status, invalid treatment review, invalid
action sections, and other invalid payloads. These categories never contain
provider output or patient text.

The Worker retries validation failures while the attempt and latency budgets
permit. After exhaustion it persists both legacy and canonical failure state,
refunds the payment, records the dead letter, and acknowledges the queue
message. Do not replay until the deployed schema/validator version is known to
accept the intended contract; after replay, verify the report row, both job
states, payment settlement, PDF dispatch, and dead-letter disposition.

The admin recovery command is also report-only by default. It selects only
pending structured-output dead letters whose snapshot is still current, whose
guideline analysis remains complete, whose failed payment was refunded, and
which have no successful replacement:

```bash
pnpm run-all:recover-second-opinion -- --remote --limit=100
```

After reviewing the IDs, schedule a bounded free-admin replacement through the
deployed second-opinion Worker:

```bash
pnpm run-all:recover-second-opinion -- \
  --remote --write --limit=100 --admin-user-id=<admin-user-id> \
  --worker-url=https://<second-opinion-worker> --api-key=<API_AUTH_TOKEN>
```

The replacement ID is deterministic and retains the original job/dead-letter
provenance. The historical job is never reopened. Rerun the command after
processing; it resolves the dead letter only when the replacement report is
completed, and otherwise keeps a PHI-safe recovery code on the pending row.

### Second-opinion queue payload failures

Case Refresh second-opinion jobs use the same `default-no-questions` question
identity as the second-opinion service. The consumer also accepts the original
Case Refresh value `default` for already-persisted jobs, preserving the stored
job/report identity. A historical `Invalid second opinion queue payload` log
may have been a canonical hydration or claim failure hidden by legacy parsing.
Inspect both `llm_jobs` and `guideline_jobs` before treating it as bad queue data.

Canonical claim errors now retry without legacy parsing. Early deliveries retain
their scheduled delay; invalid stored payloads fail through the owner
terminalizer, including payment settlement. Safe `failureCode` fields distinguish
`early_delivery`, `canonical_claim_failed`, and `second_opinion_payload_invalid`.
Terminal historical jobs remain terminal; deploy the producer and consumer fixes
before creating replacements through the governed recovery surface.

### Trial assessment retries

Enhanced trial batches validate JSON shape, complete trial coverage, distinct
trial keys, and supplied NCT identifiers before writing or accepting an LLM
cache entry. Invalid existing entries are bypassed so a retry can call the
provider again. Partial assessments still fail validation.

Assessment requests contain at most four trials and have a 90-second deadline.
For HTTP 408/504/524 or an aborted/timed-out request, enhanced assessments split
into sequential halves, down to one trial. Each half uses the same evidence,
validation and cache path. Persistent single-trial failures still fail the job;
authentication, quota and other provider errors retain the normal queue retry
policy. Successful halves can be reused from cache on a later attempt. No
partial batch is published as complete.

The batch failure log includes safe provider diagnostics, batch size and a
`failureCode`:
`assessment_invalid_json`, `assessment_missing_trials`, or
`assessment_model_failed`. Raw provider errors remain redacted. The code identifies
the failing boundary; `assessment_model_failed` alone does not establish whether
the provider timed out, rejected the request, or returned no output.

## Document artifact backfill

Older insight rows may contain inline D1 text without R2 artifact keys. First
enumerate a small batch without writes:

```bash
node scripts/backfill-document-insight-artifacts.mjs --limit=25
node scripts/backfill-document-insight-artifacts.mjs --remote --limit=25
```

An approved production write uses deterministic objects and bounded batches:

```bash
node scripts/backfill-document-insight-artifacts.mjs \
  --remote --write --all --limit=500 --concurrency=8
```

After each batch, verify the document detail full-text endpoint and MTB source
loading. The operation is resumable because object keys are deterministic and
D1 pointer updates are separate bounded statements.

## Document-date provenance

Audit before writing:

```bash
node scripts/audit-document-date-provenance.mjs
node scripts/backfill-document-date-provenance.mjs --limit=100
```

Read each script's options before remote execution and verify timeline and
biomarker chronology on a sample of changed records.

## Analysis rollout and rollback

Report-schema and grounded-evidence flags are independent by engine and several
paths use an exact `"true"` check. The shared LLM job-runtime helper instead
normalizes case and whitespace. Treat the consuming code as authoritative and
write the canonical lowercase value in configuration. Preserve the dependency
order guideline, second opinion, trial matcher, Deep Search, then MTB when
enabling a new shared report contract. Confirm the required migration,
engine-specific release approval, provider policy, PHI-processing gate,
authorization, and billing path independently.

Rollback disables only the affected gate. Keep durable reports, lineage,
upgrade grants, and payment records for audit/retry. Monitor safe counters for
schema rejection, source/citation validation, retries, generation failures,
latency, upgrade state, viewer failures, and export failures.

## Analytics

The analytics Worker is the only analytics deployment and schedule owner.
Production schedules are hourly for cost, every 15 minutes for document
ingestion, and every 30 minutes for queue, streaming, and smoke checks. Staging
schedules are disabled.

Patient-workspace decisions emit `patient_workspace.capability` with the
capability, allow/deny result, actor mode and role, effective access,
confirmation state, verified-professional state, and billing source. These
dimensions contain no patient or actor identifiers. During Manage and
professional rollout, monitor denied attempts, pending confirmations,
collaboration writes, professional starts and charges, and compatibility-route
usage before consulting patient-scoped audit data.

## Performance checks

```bash
pnpm loadtest
TARGET_BASE_URL=https://<authorized-target> \
  DURATION_SECONDS=120 CONCURRENCY=16 pnpm loadtest
pnpm perf:route-budgets
```

Remote load tests require explicit authorization and an agreed traffic budget.
Record P95 latency, errors, target version, duration, and concurrency.

The [Needs attention release record](../validation/patient-needs-attention-production-release-2026-10-08.md)
distinguishes parent projection repair from a replacement execution. Repairing
a misleading parent state does not constitute a clinical decision or grant
permission to retry an unrelated failed report. The reported failures were
left untouched when the user asked to skip their recovery.


## Parallel trial assessment

Apply additive migrations `0076_parallel_trial_assessment.sql` and
`0077_parallel_trial_capacity.sql` before deploying the trial worker or app.
`TRIAL_ASSESSMENT_PARALLELISM=3` allows three active screening batches across parallel matching jobs. Prompt 4 groups up to eight trials and 192 indexed criteria per request within the existing evidence packet budget. A single trial with a longer checklist gets its own batch. Earlier prompt versions group up to four trials. The configured candidate limit remains 100.

Each batch has a 12-minute lease and at most three attempts. An invocation stops claiming new batches after two minutes and finishes the work it has claimed. Ready work resumes immediately on the queue. If all slots are occupied, a lease is outstanding, or a retry is still in backoff, the worker sends a delayed continuation for 15 seconds later. The atomic claim enforces capacity and the provider's Retry-After deadline on every delivery. Completed batches survive retries. Publication requires every requested batch to complete.

Validated candidate results and known timeout partitions use the encrypted
LLM cache for six hours. Keys include patient/snapshot evidence scope, model,
language, prompt and criterion contract, registry version and full criteria.
Public registry response pages have a separate 15-minute cache; ranking is
recomputed for the patient. Cache failures remain misses.

Both trial views can show a bounded preview of validated completed candidates
while processing. Preview text explicitly identifies incomplete results; the
final published report and ranking still require complete coverage.

Use `trial_provider_timing` in Workers Logs for individual provider durations and tokens. Analytics Engine records the duration and cumulative completed, assessed, failed and retrying counts for each `trial_performance` assessment window. Compare the canonical job's first processing and completion events with the dashboard acceptance time. A phase requeue with reason `reschedule` records a continuation. Use failed attempts and provider failure codes to identify retries. The PDF worker sends the matching job's completion event after storage succeeds. Scheduled reconciliation can recover a lost event.

For operational rollback, deploy the current worker with
`TRIAL_ASSESSMENT_PARALLELISM=1`. New manifests retain serial behavior and
existing version-2 manifests drain with one local worker. Keep migrations in
place. Do not roll back to code that cannot read version-2 manifests while
those jobs remain active. Jobs already pinned to a prompt keep that contract while they drain.

## Review recovery rollout (0078–0085)

Apply migrations `0078` through `0085` before deploying the changed app, document,
Case Refresh, payments, payouts, exports, cohorts, and cleanup Workers. The
[remediation record](../validation/code-review-remediation-2026-10-12.md) lists
local evidence and the remaining environment checks.

- Document completion persists `snapshot_refresh_pending` before payment or
  snapshot follow-up. The document sweep settles payment idempotently, refreshes
  the snapshot, and publishes the event before clearing the marker.
- Case Refresh waits up to 24 hours for a completed analysis's asynchronous PDF
  without consuming analysis retry generations. After that window, ordinary
  artifact-validation retry/failure handling surfaces the missing artifact.
- Payout recovery scans up to 25 unfinished dispatch intents independently of
  unassigned rewards. A payment batch takes at most 200 rewards. Delivery can
  repeat after an enqueue/acknowledgement interruption; provider submission uses
  the stable batch idempotency key. Terminal-parent replay repairs its children.
  Terminal state and an idempotent dead letter precede queue acknowledgement.
  When batch creation was interrupted, retry the same batch: its already-owned
  pending members are selected before fresh eligible rewards inside the 200-row
  bound. Starting a different batch can strand that durable membership.
  The stored batch outcome projects to its items, payment records, reward ledger
  and linked export payment status in the same D1 write. Provider submission
  leaves payments processing. Reconciliation records completed rewards and paid
  exports. Failed batches record failed payments. Migration 0098 repairs
  pending historical projections using the recorded outcome time. It preserves
  existing terminal records and makes no provider calls. Queue replay reapplies
  the stored outcome. Provider failures retain HTTP status and a diagnostic
  category suitable for logs and dead letters.
  Missing or unrecognized success receipts and transport interruptions put the
  batch in `reconciliation_required` without marking its items submitted. An
  operator must verify the exact batch and idempotency key with the provider
  before authorizing any correction; do not create a replacement payout or use
  a different idempotency key. This state is deliberately excluded from queue
  resubmission and dispatch recovery.
- Export execution uses a 15-minute lease and at most five execution attempts.
  Transient failures remain queued with a retry delay; scheduled recovery reclaims
  expired leases. Export, audit, and reward identities derive from the job, and
  the persisted export fixes its financial terms across interrupted writes.
- Cohort matching checkpoints one campaign and up to 75 patient profiles per
  scheduled invocation. It advances only after writes succeed and wraps to a new
  pass after the final campaign. Inserts and ID queries stay within D1's
  100-parameter limit; a repeated page is safe.

Research export schema `structured_allowlist_v2` was explicitly approved by the
operator on 2026-10-12. The checked-in app/export Worker configurations enable
`RESEARCH_EXPORT_RELEASE_APPROVED`. This schema omits narratives and accepts
only defined categorical vocabulary, numeric values, and shifted dates.
Approval applies to this schema; future schema changes require another review.

All 19 Worker configurations enable trace sampling at one percent. Existing
PHI-safe logging rules also apply to trace attributes; sampling does not permit
clinical content in telemetry.

## Document Workflow admission and recovery

Migration 0096 adds Workflow ownership and stage receipts. Apply it before deploying a reader or writer that selects the new columns. Deploy the document Worker with its Workflow class first, then the app with the same environment's cross-script binding. Verify the binding in a staging dry run and with synthetic jobs. The pinned release procedure is in [Deployment](deployment.md).

The app's `DOC_WORKFLOW_PERCENT` chooses a percentage of new PDF, JPEG and PNG uploads by job ID. Its default is zero. The document Worker's `DOC_WORKFLOW_CAPACITY` limits simultaneous Workflow jobs across patients. The initial allowance is two. Reserve headroom for legacy traffic before setting the staging or production allowance. Word-compatible files, multipage recovery, historical jobs and authorized reprocess commands use the legacy queue. The app's separate `DOC_NATIVE_PDF_PILOT=true` setting pins the native-text candidate on newly admitted Workflow PDFs. The initial native cohort accepts simple labeled laboratory measurements, report dates and a small set of explicit negative findings. It masks recognized patient-name headers before structured extraction. Any other text or uncertain layout uses visual extraction. Leave the pilot disabled during the initial scheduling comparison.

The scheduled document Worker reconciles up to 25 eligible dispatches per pass. It uses the job and generation to identify the instance. Check `execution_engine`, `execution_generation`, `dispatch_attempts`, `first_dispatch_at`, `first_work_at`, `next_retry_at` and `deadline_at` on the original job. The new timing columns store Unix milliseconds. Existing `queued_at` and `completed_at` store seconds. Compare successful, failed and clinical-review cohorts separately. Stage metrics use `doc.processing_stage`. Stage receipt input/output digests and timings are in D1. The underlying text is in patient-scoped R2. The initial 12-minute deadline is a staging allowance pending long-report measurements.

Apply migration 0097 before deploying the checkpoint candidate writer. Each candidate R2 key is registered before upload and transfers to its stage receipt in the receipt transaction. An interrupted write retains its key for cleanup. Account and document erasure wait for pending uploads to expire before closing the deletion job. Erasure also purges the stage prefixes recorded for older Workflow jobs. The document cron clears expired candidates for retained sources.

Jobs waiting for capacity retry with jitter up to 30 seconds, bounded by the original deadline. A failed terminal publication repair is deferred for five minutes so later jobs can advance. A replay of an interrupted unpaid upload can resume authorization for the original payer when the actor, payer and content checksum match.

Workflow backoff releases its reservation. An interrupted instance with an active job is reconciled to service recovery. Archived or superseded work cannot publish through the current-owner guard. A patient or managing caregiver can follow **Retry processing** from the document row. A date review opens on the original source. Account and document artifact deletion include the stage receipts.

For a local scheduling check, run one of the following from the repository root. Each command builds the staging bundle and uses disposable local D1, R2, Workflows and a synthetic provider. The staggered check takes three minutes.

```sh
node scripts/perf/document-workflows.mjs staggered
node scripts/perf/document-workflows.mjs burst
node scripts/perf/document-workflows.mjs large
```

For rollback, set the app's admission percentage to zero and disable the native pilot independently. Keep the Workflow binding, active model contracts, stage definitions and scheduled reconciliation deployed until all pinned jobs have settled. Use the original job's engine for recovery.
