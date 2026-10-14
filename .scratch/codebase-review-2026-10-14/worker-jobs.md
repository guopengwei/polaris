# Worker job audit — 2026-10-14

Scope: source at HEAD `9e6dcef`, focusing on canonical LLM lifecycle, document ingestion/recovery, AI, guidelines, second opinion, Deep Search, trial matching, Molecular Tumor Board, pro reports, and report PDFs plus service/route callers. No production code or remote resources changed. The local reproduction file and log are retained beside this report.

## Verification

`pnpm --config.verifyDepsBeforeRun=false exec vitest run --config .scratch/codebase-review-2026-10-14/vitest.audit.config.ts worker-jobs.repro.ts` passes **7 tests**. These are bug-characterization tests: each asserts the incorrect state produced by current code, rather than claiming the bugs are fixed. They use the repository sql.js D1 harness with actual migrations/triggers and actual Worker/service functions; external generation is bypassed or mocked. The failure-handover tests deliberately reproduce ownership change while the old invocation remains in flight. The regeneration test exercises the same persistence/dispatch sequence as the route, rather than the route's HTTP/auth wrapper.

Cloudflare's current [delivery guarantee](https://developers.cloudflare.com/queues/reference/delivery-guarantees/) explicitly allows duplicate delivery. Its [acknowledgement documentation](https://developers.cloudflare.com/queues/configuration/batching-retries/) supports per-message acknowledgement and retry. Conclusions below do not assume exactly-once processing.

## Confirmed findings

### W1 — P1 — Recovered Deep Search jobs become permanently stuck behind an impossible completed intent

Primary location: `workers/deep-search/index.ts:481-487`.

A Worker dies after setting report metadata `attempts: 1` and `status: processing`. The canonical sweeper requeues a fresh message once the lease expires. Cloudflare delivery attempts for that new message start at 1, independently of the canonical execution attempt. `processDeepSearchTask` uses `queueMessage.attempts` (line 344) and therefore returns early at the duplicate check even when the canonical claim has correctly acquired execution attempt 2. Its wrapper treats every normal return as success and calls `terminalizeLlmJob(... completed)` at lines 214-226. That helper persists the immutable completed intent before checking the owner. The report still has no result and is processing, so owner validation fails. Later sweeps keep trying to complete the nonexistent result; migration 0080 prevents another execution or opposing outcome from taking over.

Consequence: interrupted Deep Search cannot recover; frontend remains processing with no report, reservation remains unsettled, and subsequent Deep Search dispatch recovery is aborted by the poisoned row (W8).

Evidence: first reproduction test seeds exactly this persisted state, invokes the actual Deep Search queue handler with generation 2/delivery attempt 1, observes canonical `processing` plus `terminalOutcome={"status":"completed"}`, report `processing`/null body, and observes the next sweep throw `llm_job_owner_not_completed`.

Solution: pass the acquired canonical attempt/ownership into Deep Search execution; do not deduplicate canonical executions using delivery-local attempt counters. Return a discriminated processing result (completed, deferred, stale) and terminalize only a confirmed completed owner. Add controlled remediation for already poisoned jobs preserving audit history; do not simply discard terminal intent globally.

Regression: kill after the owner claim, run real sweep/new queue delivery, and assert one completed report and settled canonical job. Include fresh-dispatch attempt 1 after a previous attempt >1.

Supporting paths: `workers/shared/llm-jobs/sweeper.ts:176-193`, `workers/shared/llm-jobs/terminalizer.ts:234-277`, `drizzle/0080_llm_terminal_intent.sql`, `workers/shared/llm-jobs/owner-terminalizers.ts:34-38`.

### W2 — P1 — Single-trial failures use an owner table that is never created

Primary location: `workers/shared/llm-jobs/owner-terminalizers.ts:233-236`.

`single-trial-assessment` jobs are persisted only in `llm_jobs` by `app/lib/services/trial-matching.worker.server.ts:523-544`. The shared trial terminalizer special-cases `trial-candidate-assessment`, but sends all other job types to `trialDefinitionBase`, which requires a corresponding `trial_matching_jobs` row. A terminal single-trial provider/validation error calls this terminalizer in `workers/trial-matcher/index.ts:839-867`. It writes the failed terminal intent, then fails owner synchronization with `llm_job_owner_not_found`. The later dedicated `markSingleTrialAssessmentJobFailed` is unreachable because the catch retries and continues. Attempt-exhaustion and sweeper failure use the same broken owner definition.

Consequence: a failed per-trial assessment remains processing indefinitely; refund never runs, the active idempotency lookup prevents a new assessment request, and the shared trial sweeper can stop on this row.

Evidence: fourth reproduction test calls actual trial queue processing for a canonical single-trial job whose pinned context cannot be found. It verifies `processing` plus persisted failed intent, retry requested, and the later sweeper throwing owner-not-found.

Solution: define terminal ownership by job type. Single-trial jobs need no `trial_matching_jobs` owner; validate the persisted match on success, terminalize the canonical job and payment, and release active idempotency on terminal completion/failure. Route both success and failure through that adapter rather than direct canonical writes.

Regression: permanent provider error, exhausted transient errors, and sweeper expiration for single-trial assessments all reach failed canonical status and one refund, and a subsequent user retry is accepted.

### W3 — P1 — Late current-assessment errors acquire a newer execution's write guard

Primary location: `workers/trial-matcher/current-assessment-consumer.ts:122-148`.

The handler loses its original `claimed` guard outside the try block. On error it reads the current canonical job, then uses that row's current attempt and trace to reschedule or terminalize. If a lease expires and a new invocation claims the job while the first invocation waits on generation, a late exception from the first invocation cancels the new invocation using the new invocation's valid guard. This defeats the fencing implemented by the shared runtime. Even a claim-path error before owning a job enters this handler.

Consequence: a valid replacement assessment is rescheduled or marked failed by an obsolete invocation; a successful new result can be stranded against a failed canonical job.

Evidence: second reproduction test advances the database to attempt 2/new-owner inside the mocked generation call, then throws a snapshot error from attempt 1. Actual consumer changes attempt 2 to failed.

Solution: retain the initial successfully acquired guard outside the try block. Only mutate via that guard. With no guard or a lost guard, retry/ack the delivery as appropriate without adopting current ownership.

Regression: pause execution A, expire its lease and claim execution B, reject A, and assert B's status, trace, attempt, and results are unchanged. Repeat for transient and terminal exceptions and failures during claim.

### W4 — P1 — Legacy report/payment writes happen before canonical ownership is checked

Primary location: `workers/guideline/index.ts:377-384`; concrete mutation: `workers/guideline/persistence.ts:321-341`.

Guideline's failure handler unconditionally mutates `guideline_jobs` and settles payment before attempting its guarded canonical transition. An old invocation that continues after the 10-minute execution lease can mark the replacement attempt's owner failed/queued and refund it; the later canonical CAS correctly rejects the stale attempt, but cannot undo the owner/payment corruption. Completion/result writes likewise are not fenced by canonical attempt/trace. Second opinion and Deep Search retain the same legacy pattern; AI output/owner writes have the same ownership gap.

Consequence: frontend report/job state can disagree with canonical processing/completed state, a stale failure can remove a successful report from normal navigation, and stale settlement can win over the valid replacement attempt.

Evidence: seventh reproduction follows the actual guideline ordering: seed canonical attempt 2/new-owner, invoke the exported legacy owner failure function from attempt 1, then attempt shared terminalization. Canonical transition is rejected, but the legacy job has already become failed. The existing regression in `tests/review-clinical-state-regressions.test.ts` only calls `terminalizeLlmJob` and thus misses this outer ordering.

Solution: move owner/payment effects behind a successful canonical terminal-intent claim; make all result/owner changes conditional on the original execution guard in the same SQL statement. For retries, guard the owner update against the acquired canonical attempt before changing state. Merely reading current ownership before an unguarded write leaves a race. Make stale execution return without settlement or result publication.

Regression: actual Worker failure/completion paths with lease handover, not only the shared terminalizer; assert canonical state, owner state, artifacts and ledger remain attributable to the winning attempt.

Related locations: `workers/second-opinion/index.ts:1542-1566`, `workers/deep-search/index.ts:1169-1204`, `workers/ai/index.ts:724-748`; leases in AI and second opinion are 10 minutes, Deep Search `ACTIVE_RUN_STALE_MS` is 10 minutes. Trial's main execution has stronger fencing and should not be generalized as equally affected.

### W5 — P1 — Patient education ignores the current snapshot head

Primary location: `app/lib/services/pro-reports.server.ts:290-298`.

Patient snapshots are immutable and can be reused when the clinical state returns A → B → A; migration 0081 and `getLatestPatientSnapshot` make `patient_snapshot_heads` authoritative. `getLatestPinnedSnapshot` still orders immutable snapshots by generation/creation timestamp. `schedulePatientEducationJob` calls it at line 243, so a patient whose current head points back to older A receives a report from superseded B. The request hash also names B, allowing reuse of an already completed B report. The HIS fallback uses this helper too, although the normal HIS path correctly pins the guideline analysis's snapshot.

Consequence: the generated take-home report can state outdated diagnosis, stage, medications, or treatment details despite correct current snapshot state elsewhere.

Evidence: sixth reproduction creates A, a later B, and head A; shared authoritative reader returns A while actual `schedulePatientEducationJob` saves B in the canonical payload.

Solution: use `getLatestPatientSnapshot(db, patientId)` / `ensureLatestSnapshot` according to the caller's freshness requirement. Preserve HIS pinning to its chosen guideline source; replace only the fallback's notion of currentness. Audit remaining timestamp-ordered snapshot readers.

Regression: A → B → A including same-second timestamps; assert selected snapshot, request key, payload, generated prompt and report UI reflect A. Candidate was independently identified by the security reviewer and confirmed here.

### W6 — P2 — Clinical-summary regeneration is silently blocked by the terminal-intent trigger

Primary location: `app/routes/admin/patients.$patientId.tsx:580-599`.

Admin regeneration removes the cached clinical summary and resets the existing `ai_tasks` owner to queued, then attempts to reuse its completed canonical `llm_jobs` row. Modern AI completion records `terminal_outcome`; migration 0080 silently ignores changes from that terminal status back to queued. The route does not check affected rows or the `not_dispatchable` dispatch result, returns success (617-622), and leaves an empty summary plus queued owner. Canonical recovery ignores the still-completed row. The support summary loader and admin loader reuse the same reset pattern after failed or completed jobs.

Consequence: pressing Regenerate after a modern completed AI summary removes the displayed result and starts indefinite polling without enqueuing work. Failed-summary automatic recovery also becomes permanently stuck.

Evidence: fifth reproduction uses the actual migration trigger and dispatch helper with exactly the two reset writes. Owner becomes queued, canonical remains completed, queue send is never called, and disposition is not_dispatchable.

Solution: create a new attempt/job identity for explicit regeneration and terminal failure retry; retain terminal history. Update the reusable request/owner mapping and preserve the old displayed summary until the new request is durably accepted. Check dispatch disposition and conditional-write result. Do not remove the terminal fence to make reuse work.

Regression: invoke the actual admin action following AI Worker completion under runtime v2 and assert new canonical ID, accepted dispatch, existing summary preserved until replacement, and eventual UI completion. Exercise support auto-recovery after failure.

Supporting locations: `workers/ai/index.ts:873-892`, `drizzle/0080_llm_terminal_intent.sql:4-9`, `app/routes/dashboard/support.patients.$patientId/summary.tsx:224-251`, `workers/shared/llm-jobs/dispatch.ts:114-118`.

### W7 — P2 — A late duplicate PDF failure overwrites a successful artifact pointer

Primary location: `workers/pdf/data-loaders.ts:817-825` (Deep Search example; all six report types have equivalent writes).

PDF production is unclaimed and duplicate delivery is expected. The app's stale-PDF recovery can also enqueue multiple independent messages while rendering is pending. If one delivery stores a valid PDF and another later exhausts rendering/storage retries, `markPdfFailed` writes the literal `failed` over the valid `pdfKey` without checking its current value or generation ownership. Trial PDF uses an unconditional conflict update with the same outcome. The retrying worker also does not short-circuit when the PDF already exists.

Consequence: a usable R2 artifact becomes undiscoverable; frontend shows PDF failure, automated recovery excludes the non-null failed sentinel, and the user must repair an already successful generation manually.

Evidence: third reproduction seeds a completed Deep Search report with successful PDF key and calls the actual terminal failure handler; stored key becomes failed. Full delivery interleaving is derived from the real no-claim Worker paths and documented duplicate-delivery contract.

Solution: at minimum mark failed only if no successful PDF key is present; return existing artifacts on redelivery. Prefer a small durable generation/claim record so only the owning generation can publish success/failure and stale repair deliveries cannot overwrite newer artifacts.

Regression: delivery A succeeds, delivery B fails at its retry cap; all report families must retain A's key and successful download state. Include trial conflict-upsert path.

Supporting paths: `workers/pdf/index.ts:78-139`, `workers/pdf/generator.ts:100-126`, `app/lib/services/report-pdf-recovery.server.ts:201-228` and its null-key candidate conditions.

### W8 — P2 — One terminal-reconciliation error blocks recovery for all later jobs of that Worker

Primary location: `workers/shared/llm-jobs/sweeper.ts:176-193`; dispatch ordering at `workers/shared/llm-jobs/sweeper.ts:343-351`.

The per-job loop awaits terminal synchronization without error isolation. A missing owner, missing R2 artifact, invalid persisted outcome, or one interrupted payment fails the entire sweep. `recoverAndSweepLlmJobs` runs pending-dispatch recovery only after this sweep succeeds. W1 and W2 demonstrate permanent poison records under ordinary application paths, so this is more than hypothetical malformed data. Every cron reruns the same failing synchronization before reaching later rows or pending dispatches.

Consequence: unrelated queued jobs that need queue-send recovery can remain undispatched and other expired jobs remain unrecovered for the whole Worker.

Solution: catch/report reconciliation failure per job, retain durable retry/backoff/alert state, continue bounded scanning, and make dispatch recovery independent of terminal reconciliation. Add ordering/pagination and a bounded per-invocation budget rather than an unbounded failing prefix.

Regression: seed a poisoned owner before a valid expired job and a dispatch-pending job. Run scheduled recovery and assert the latter two recover while the poisoned job retains actionable diagnostic state. First and fourth reproduction tests currently prove the whole sweep rejection; isolation needs a new expected-success regression.

### W9 — P2 — Clinical summary reuse conflates request languages

Primary location: `app/lib/services/clinical-summary.server.ts:17-27` and `44-54`.

Caregiver/admin loaders resolve the request language and send it to the AI Worker, but clinical-summary metadata stores only text/hash/prompt version and its idempotency key omits language. The loaders reuse any summary for the snapshot before considering language. The AI Worker repeats that same hash/version-only shortcut and writes one shared `clinicalSummary` value. A caregiver who first generates an English summary fixes the summary language seen by a later caregiver requesting another supported language; no alternate generation is scheduled.

Consequence: the localized caregiver workspace displays clinical content in the first viewer's language and cannot retrieve a correctly localized cached variant.

Solution: include normalized language in summary identity and metadata, store variants per snapshot/language, require a language match on reads, and treat legacy summaries with unknown language as a miss (or explicitly tagged legacy source). Keep the service and worker extraction contract shared to avoid drift.

Regression: same patient/snapshot, English request then Spanish request and a return to English; assert two appropriately localized jobs/variants and correct cached reuse. This finding is confirmed by dataflow/source inspection, not one of the seven executed tests.

Supporting locations: `app/routes/dashboard/support.patients.$patientId/summary.tsx:96-126` and canonical payload around 147-157; `workers/ai/index.ts:540-545`, `612-622`; `app/routes/admin/patients.$patientId.tsx:148-168`.

## Coverage and rejected candidates

- Read canonical runtime create/ensure/claim/reschedule/complete/fail, dispatch acknowledgement/recovery, supersession, owner terminalizers, terminal-intent migration and sweeper. The dispatch send failure itself is durable and recoverable; no generic lost-enqueue finding is warranted.
- Read primary queue entrypoints and success/failure settlement paths for document, AI, guideline, second opinion, Deep Search, trial matcher, MTB, pro-reports and PDF. Traced pro-report producers and snapshot pins, clinical-summary loaders/regeneration, trial single assessment producer, PDF automatic/manual repair. Selected lineage, checkpoint, batch assessment/cache, language, PHI gating, and source-resolution helpers inspected; this was not a line-by-line review of every prompt/template in the approximately 37k-line assigned surface.
- Document processing has latest-job status guards and a separate 30-minute ownership window. No unproven generic duplicate-ingestion finding included. Broader document upload authorization is assigned elsewhere.
- Main trial matching renews its canonical lease and rejects lost ownership. Its checkpoint format is versioned/checksummed in R2, with guarded publication; did not claim general trial checkpoint loss without a concrete reproduction.
- Simple PDF enqueue failure is intentionally repaired by the main app's report-PDF cron for all families, so the enqueue helper swallowing errors alone is not a finding.
- HIS export's ordinary path correctly binds the guideline analysis snapshot; wrong-snapshot finding is limited to patient education and the HIS fallback.
- Did not flag possible platform constraints without retrieving current Cloudflare documentation. No external provider calls, queue writes, migrations, deployments, or patient data inspection occurred.
