# Runtime and clinical-state review — 2026-10-12

Scope: current repository at `c35382d92e77fffc61125c3afe25f086067aaa9b`, focused on document ingestion, Patient Snapshots, Case Refresh, canonical LLM jobs, analysis Workers, trial assessment batching, and report publication. This is the behavior/spec axis, not a style review. No production services or data were accessed or changed.

Five confirmed findings follow. Local reproductions are retained in `.scratch/code-review-2026-10-12/probes/runtime.test.ts.txt`. The command `node .scratch/code-review-2026-10-12/run-probes.mjs` (the archived suite is one part of this combined run) passes **5/5 bug-observation tests** against the current code (2.04 seconds). These tests assert the incorrect observed outcomes to demonstrate the defects; they should be inverted into permanent regression tests when fixes are implemented. Fixture setup errors were corrected before the final successful run.

## R1 — P1: Reject stale ownership before terminalization side effects

**Primary location:** `workers/shared/llm-jobs/terminalizer.ts:229–249`; guard only at `:310–319`. Related: `workers/shared/llm-jobs/owner-terminalizers.ts:43–57,98–129`; callers include `workers/guideline/index.ts:414–424`, `workers/second-opinion/index.ts:667–677`, and `workers/trial-matcher/index.ts:839–849`.

**Requirement:** `docs/architecture/data-and-storage.md`, D1 consistency: “Claim work and advance state with guarded conditional updates.” `docs/architecture/case-refresh.md`: “Event IDs, item revisions, terminal-state guards, and unique provenance identities make duplicate or reordered delivery harmless.”

**Trigger and impact:** A Worker attempt loses its lease; a sweeper/retry advances the canonical row to a new attempt and trace. The old attempt later calls `terminalizeLlmJob` with its old attempt/trace. The helper reads the new row, invokes the owner terminalizer using it, and finalizes the payment before checking the caller's guard. For guideline/second-opinion/trial/MTB owners, failure can mark the new attempt's owner failed. Payment settlement or upgrade release can also occur despite the canonical CAS returning `false`. Terminal-status conflicts are likewise checked after effects.

**Executable evidence:** Seed a processing recommendation owner and canonical `attempt=2, traceId=new-owner`; call failure terminalization with `attempt=1, traceId=stale-owner`. Return value is `false`; canonical job is still processing attempt 2; the owner is now `failed`. This proves the cross-table corruption without requiring an external provider or real payment. The payment side effect is traced in the same pre-guard block, not asserted by this fixture.

**Solution:** Check supplied ownership and terminal conflicts before effects, and make the authorization durable/atomic. A read-only precheck alone still races a concurrent requeue. Use a guarded terminal-intent transition or conditional owner writes tied to the canonical attempt/trace; then perform idempotent owner/payment settlement and finalize the canonical state. Resume interrupted settlement from that durable intent. Preserve the repository's no-`batch()` rule.

**Regression verification:** Assert that old trace, old attempt, and conflicting terminal outcomes leave owner, payment, upgrade grant, and canonical row unchanged; inject an ownership change between read and owner write; retain existing interrupted-owner-settlement tests.

## R2 — P1: Preserve a newer current artifact when an older completion arrives

**Primary location:** `workers/case-refresh/orchestrator.ts:631–650`. Related: terminal-state condition at `:687–705`; canonical item CAS at `:773–790`; separate event IDs from `workers/shared/llm-jobs/terminalizer.ts:195–210` and `workers/case-refresh/index.ts:150–155`.

**Requirement:** `docs/architecture/case-refresh.md`: “Event IDs, item revisions, terminal-state guards, and unique provenance identities make duplicate or reordered delivery harmless.” It also requires currentness to track the exact newest Patient Snapshot.

**Trigger and impact:** A newer snapshot/release refresh completes, then a late old completion or an independently generated terminal event for the old completed item arrives. The same-terminal check permits a completed item with another completed event. `publishArtifact` overwrites the shared patient/family projection before the guarded item update; its WHERE contains only patient ID and report family. The computed `current=false` only labels the old artifact stale—it does not prevent replacing the newer current artifact. The later item CAS rejects the already-completed item, after the projection was changed. This can hide the current result and cause unnecessary automatic regeneration.

**Executable evidence:** Seed old completed refresh/item/job for S1, latest snapshot S2, and a current projection containing a newer artifact for S2. Process a new completion event ID for the S1 item. The projection changes to S1's artifact with `currentness=stale`. The canonical ownership and same-terminal guards were exercised through exported `processCaseRefreshMessage`; they do not prevent the overwrite.

**Solution:** Always retain immutable historical provenance, but publish into the current projection only when the projection still belongs to that refresh item/revision or the candidate is demonstrably newer. Use guarded SQL for projection updates, including refresh linkage and snapshot/release identity; terminal duplicate handling should return before changing projections. Reconcile currentness without replacing a newer artifact with an older candidate.

**Regression verification:** Complete S2 before S1; replay S1 with both its original and a different event ID; interleave original queue completion and reconciler completion; verify S2's artifact and currentness survive. Also test a release activation during publication.

## R3 — P1: Returning to a historical clinical state leaves the wrong snapshot current

**Primary location:** `app/lib/services/patient-context.server.ts:189–213`; same historical reuse in `ensureLatestSnapshot` at `:245–260,310–318`. Related: `app/lib/services/patient-snapshot-read.server.ts:10–19`, `app/lib/services/case-refresh.server.ts:253`, and actual deletion caller `app/lib/services/patient-dashboard/self-reports.server.ts:121–135`.

**Requirement:** `docs/architecture/case-refresh.md`: “Current” requires “the exact newest Patient Snapshot.” `docs/architecture/data-and-storage.md`: durable clinical state belongs in D1/R2, and workflows must remain consistent between statements.

**Trigger and impact:** Clinical content changes from A to B and later returns to A—for example correcting a profile stage back to its original value, or adding and then deleting a self-report or source document. Snapshot writers find any matching historical content hash and return A with `updated=false`; they do not record that A is now current. Consumers using `getLatestPatientSnapshot` select B by generation/insertion time. Case Refresh and currentness continue using B, even though `ensureLatestSnapshot` returns A and live clinical data matches A. Deleted or corrected evidence can therefore remain the canonical input for analysis.

**Executable evidence:** Create stage II snapshot A, stage III snapshot B, then reset stage to II. `updatePatientContextSnapshot` reports `updated=false` and A's ID, `ensureLatestSnapshot` returns A, but `getLatestPatientSnapshot` returns B. Same-second timestamp ties are handled by the existing rowid tie-breaker and do not prevent this defect.

**Solution:** Separate immutable content identity from current snapshot selection. Maintain a durable patient current-snapshot pointer (or an explicit monotonic snapshot occurrence/revision) and update it when live content returns to an old hash. Every current-snapshot read must use the same source of truth. Emit a change when the current identity moves, even when content storage can be reused. Do not rewrite historical generation timestamps to fake a new immutable event.

**Regression verification:** Cover profile A→B→A, add/delete self-report, and add/delete document; verify all snapshot readers agree and old B reports become stale. Also cover concurrent snapshot writes and repeated unchanged A updates.

## R4 — P2: Mark snapshot repair pending before completing document ingestion

**Primary location:** `workers/doc/index.ts:902–911,1559–1578`. Related: `workers/doc/job-claim.ts:84–96`; `workers/doc/snapshot-refresh.ts:29–45,72–76`.

**Requirement:** `docs/architecture/data-and-storage.md`: “Every workflow must tolerate stopping between statements” and “Use a sweeper or bounded repair command when a persisted state can become stranded.” `docs/architecture/case-refresh.md` requires changed Patient Snapshots after ingestion to trigger replacement of available standard analyses.

**Trigger and impact:** The document Worker writes `status=completed, currentStage=completed`, then performs payment/type updates and only afterward starts snapshot refresh. If execution stops in that interval, redelivery skips the completed job. The snapshot sweeper scans only `snapshot_refresh_pending`, a marker written only inside the refresh error catch. Consequently the ready document and its facts exist, but the Patient Snapshot is never refreshed automatically. Case Refresh's snapshot-drift scan cannot detect this because no new snapshot exists yet. A later page or unrelated mutation that rebuilds context may repair it accidentally.

**Executable evidence:** Seed the exact post-completion durable state with a ready document and a new insight, while retaining the pre-document snapshot. Delivery claim returns `{claimed:false}`; `repairPendingPatientSnapshots` scans zero rows; latest snapshot remains old. Explicitly calling `ensureLatestSnapshot` then creates a different snapshot, proving the missed work was necessary.

**Solution:** Persist a pending snapshot/outbox stage as part of the successful document terminal write, before downstream work. Clear it only after snapshot persistence and event publication succeed. Let the existing sweeper resume it, and keep completion/payment idempotent. Use a separate durable marker for any required AI follow-up as appropriate.

**Regression verification:** Interrupt after each completion-side statement, redeliver, run the sweeper, and verify a single eventual current snapshot/change event without reprocessing or recharging ingestion.

## R5 — P2: PDF queue delay permanently fails an otherwise completed refresh

**Primary location:** `workers/case-refresh/orchestrator.ts:707–725`. Related: `workers/guideline/index.ts:309–346`, `workers/case-refresh/index.ts:135–144,150–155`, and `workers/pdf/index.ts:75–92`.

**Requirement:** `docs/architecture/case-refresh.md`: “A completed canonical job is not accepted as a completed refresh item until its result and required PDF can be resolved and validated.” The reconciler must reconstruct missing completion, and the runtime separately repairs missing report PDFs.

**Trigger and impact:** Analysis completion publishes its canonical event before the PDF is enqueued/generated. A missing PDF is treated as an artifact-validation failure that consumes `retryGeneration` on every event/reconciler pass. After three validation attempts with the default starting generation 1, the item becomes `failed`, even though the analysis canonical job is completed and its independent PDF job is still legitimately queued/retrying. Failed items are excluded from terminal reconciliation, and later completed events are rejected by the terminal-state guard. The PDF worker only persists the key; it does not reopen the Case Refresh item. A short backlog or transient PDF outage can thus leave completed reports under a permanently failed refresh.

**Executable evidence:** Seed a completed trial analysis with no PDF and its running refresh item. Three valid completion events produce `status=failed`. Insert its PDF row and process another completion event: the item remains failed while the canonical job remains completed. The event sequence is equivalent to the initial event followed by revision-specific scheduled reconciliation.

**Solution:** Represent missing-but-pending PDF work as a nonterminal dependency, separate from failed result validation and execution retry generation. Reconcile it until PDF success or an explicit durable PDF terminal failure/timeout, with a PDF-ready event or existing bounded scanner. Do not exhaust analysis retries simply by observing the same missing asynchronous artifact.

**Regression verification:** Delay PDF generation beyond several reconciliation intervals, then complete it and assert the same refresh item reaches completed without regenerating/charging analysis. Separately verify permanent malformed-result and permanent PDF failures remain actionable.

## Coverage and limits

Read current architecture/data/Workers/clinical-date/product/MTB/trial docs, canonical runtime/owner terminalization and worker callers, document job claim/status/structured persistence/snapshot integration, patient-context aggregation/readers, Case Refresh request/admission/event/publication/reconciliation, report PDF publication/recovery, trial manifest/batch lease/parallel assessment/ranking paths, and associated existing tests. Additional concerns such as destructive structured-row rollback races and boolean-only artifact validation were not promoted without stronger end-to-end evidence.

The codebase is too large for an honest claim that every issue has been found. This pass did not certify clinical model quality, every international calendar/date edge case, full trial policy conformance, every legacy migration/compatibility path, live provider behavior, or deployed Cloudflare configuration. Root review covers financial/export/configuration and other agents cover remaining routes/standards. The local SQL.js reproductions verify application behavior, not platform stress behavior.

The Workers review used `/Users/gw/.codex/skills/workers-best-practices/SKILL.md` and verified relevant at-least-once delivery assumptions against [Cloudflare Queues delivery guarantees](https://developers.cloudflare.com/queues/reference/delivery-guarantees/). The findings do not depend on undocumented Cloudflare behavior.

## Reproduction archive

The probe sources were archived as text after execution so they cannot enter ordinary Vitest discovery. The earlier command above records the original execution; to rerun all retained evidence use `node .scratch/code-review-2026-10-12/run-probes.mjs`. The runner materializes temporary tests, executes them, and removes them. See `reproductions.log` for the final combined run.
