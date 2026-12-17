# Case Refresh

Case Refresh is the application seam for release-aware standard analysis work.
Routes and staff workflows use four operations from
`app/lib/services/case-refresh.server.ts`: request a refresh, read one refresh,
read a patient's Analysis Currentness, and resolve a Clinical Review Task.
Callers do not schedule family Workers, choose owner tables, reconcile jobs,
or derive freshness themselves.

## Durable model

Migration `0063_case_refresh_foundation.sql` adds release sets and contracts,
refresh parents and items, dependency edges and events, cross-family artifact
provenance, the patient currentness projection, Clinical Review Tasks, and
weighted admission reservations. Later additive migrations add the atomic
release pointer, release audit events, resumable history inventory, active
refresh deduplication, immutable Trial Candidate Assessment manifests, a
signed legacy runtime baseline, and the Worker-wide admission index through
`0071_global_admission_capacity.sql`. Migrations 0090–0092 add durable snapshot
invalidation, recoverable planning, and immutable GA/SO report generations.
Migration 0092 changes writer compatibility; its
[cutover procedure](../operations/clinical-pipeline-audit-rollout.md) is required
when upgrading from the old input-identity upserts.

`llm_jobs` is execution state for new Case Refresh work. Each row records the
refresh item, billing owner, release set, policy version, and a structured
PHI-safe failure. The workload registry binds each work type to its
applicability, dependency, owner, queue, admission weight, result validation,
PDF requirement, and failure mapper. Shared terminal code never infers the
artifact owner from an encoded job identifier.

`patient_analysis_state` is the read projection. “Current” requires the exact
newest Patient Snapshot, the active release set and family contract, a
validated result, and a validated PDF when that family requires one. Historical
or `legacy_unknown` artifacts remain retained; reading, PDF and email still
require current authorization and the family's evidence/version gates. Retained
unsupported output is not automatically publishable. Eligible historical
artifacts are presented as stale.

## Delivery and recovery

`polaris-case-refresh` consumes identifier-only events and reconciles every
minute. Requests are persisted before enqueue; queue acknowledgement is not
the system of record. Event IDs, item revisions, terminal-state guards, and
unique provenance identities make duplicate or reordered delivery harmless.

The minute reconciler selects up to 100 canonical mismatches, 50 active
refreshes, 50 stopped reservations, 25 resolution commands, 50 dirty heads,
50 drifted patients, one history cohort and one release per tick. The counts
are scheduled repairs, not successful executions. It advances due times or
scan cursors and queues only the lane and target ID. Keep the Case Refresh
queue consumer at batch size one. Each delivery rereads authoritative state;
redelivery cannot select an earlier generation. History advances 25 rows per
delivery, release repair tries up to three patients, and the inline terminal
projection sweep allows at most 20 row updates. Queue delivery failures do
not remove the underlying mismatch, payment, command or dirty marker.

Migration `0106_case_recovery_fences.sql` must precede these writers. Snapshot
reads and patient action claims use the same head selection, with history
fallback only for absent heads. Refresh-existing activations retain exclusions;
the planner and admission check both family and prerequisite scope. An
unreadable tumor board source can resume on its original reservation with a
command-scoped generation claim. The issue stays pending until registration
or another explicit outcome. Stopping the item also retires any unfinished
task and report for that generation, even if registration was interrupted.

Migration `0091_case_refresh_planning.sql` adds a durable planning command and
an initialization publication boundary. Each accepted request retains its
resolved family closure, snapshot and release identities, actor, billing owner
and billing role. The refresh pins its output language at creation. New requests
can append missing families to an active refresh under a revision guard; existing
family billing intent and executions remain unchanged. Repeating any accepted
request key returns that same refresh, including after completion.

Both request retries and cron reconstruct incomplete item, payment, projection,
review and dependency writes. Admission requires the initialized revision to
match the planning revision; item claims repeat that check atomically. Payments
retain their original item or retry identity, and Workers settle them through
the canonical job's current generation. An unfunded extension cancels only new
items, preserving previously admitted work and its payments.

The initialization boundary covers the union of accepted family selections and
their dependencies. A subset request does not imply that unrequested families
were planned. An extension advances `planning_revision`; only after its writes
and final planning event are durable can `initialized_revision` catch up.
Receipts count items in the published revision, so a persisted parent or partial
item set is never a successful receipt for an incomplete plan. Existing running
work can finish while new admission waits for the extension to initialize.

For pre-upgrade refreshes, the old final `refresh_planned` event is evidence of
complete initialization. Parents without that receipt remain blocked with
`planning_command_missing`. Their original missing family set cannot be inferred
from partial items. An authorized request must supply the intended families;
cron never invents an original bundle. See the
[planning recovery procedure](../operations/case-refresh-planning-recovery.md).

Once the primary tumor type is resolved, admission dispatches guideline recommendation,
Second Opinion, trial matching, and eligible tumor board work concurrently within
the existing capacity reservations. Guideline Analysis can also start immediately
with a valid explicit guideline selection. Otherwise it starts when the recommendation
provides a usable guideline. If the tumor type is unresolved, the
recommendation and Second Opinion share one condition review. Independent items
can still run. Second Opinion uses the pinned patient records and current studies
retrieved with Gemini Google Search.

Trial matching screens short registry checklists together and resumes ready work as soon as a batch slot opens. Successful PDF storage sends a job-specific completion event. The dashboard records the time it accepts the final required artifact, including when a late PDF arrives. [Trial screening contract](clinical-analysis-contracts.md#trial-screening-against-registry-criteria)

Canonical completion immediately releases dependent work. PDF storage wakes the
same validation path if the job completed before its PDF. The scheduled reconciler
recovers missed notifications in either order.

GA/SO input tuples are nonunique cache lookup keys after migration 0092. A
canonical execution owns one report ID, and repeated deliveries recover that
execution's artifact. A new execution, including an explicit replacement after
failure, receives a new artifact; completed content is not overwritten. Forced
execution recovery resolves its exact ID, not the newest row with matching
inputs. PDF lookup and report history stay bound to that artifact. Retention does not bypass the authorization or evidence gates,
and a schema or Worker upgrade does not make legacy artifacts current.

Document ingestion emits `SnapshotChangedV1` after a changed Patient Snapshot
is durable. Existing projections become stale without losing their artifact,
and only previously available standard families receive an automatic,
zero-credit replacement. Deep Search and professional report artifacts remain
stale until their explicit replacement action is used.

Migration 0090 also invalidates `patient_snapshot_heads` on governed profile,
self-report, biomarker, timeline, entity, insight, document, condition-decision
and todo changes. A mutation increments the head revision and marks it dirty.
Dirty-aware reads rebuild synchronously; the Case Refresh scheduled reconciler
retries up to 50 dirty heads per pass, ordered by last refresh attempt. Publication
compares the captured revision before clearing dirty state, preserving changes
that arrived during aggregation. Empty context can publish a null head; failed
rebuilds remain dirty. This general repair is separate from the document
sweeper's completed-job `snapshot_refresh_pending` follow-up. See
[snapshot recovery](../operations/runtime.md#dirty-patient-snapshot-recovery).

Analysis Workers emit `CanonicalJobTransitionV2`. A completed canonical job is
not accepted as a completed refresh item until its result and required PDF can
be resolved and validated. The reconciler reconstructs missed terminal events
from D1, releases expired admission leases, and resumes planned work within the
configured weighted capacity. Admission capacity is Worker-wide across release
sets, so a compatibility cohort and the active release cannot independently
consume the same capacity allowance.

Capacity counts only active, unexpired leases and is summed by Worker, not by
release set. An expired row may remain `active` until the next reconciler pass;
it is not capacity in use. Reservation creation and renewal enforce the limit
inside one guarded D1 statement. Guideline-analysis artifact resolution reads
the PDF key from `guideline_analysis_runs`, the immutable artifact owner, rather
than the dispatch row.

Transition reconciliation compares canonical job state with nonterminal items,
including missed running and retry transitions. Its deterministic event identity
includes the item revision, allowing a later revision to repair an item even
when an earlier event was accepted. Separate terminal projection repair keeps
artifact-backed currentness consistent. Admission writes are revision-guarded
and cannot move an item back from a terminal state.

Migration `0101_case_work_recovery.sql` must be applied before the new writers.
Dispatch failures count separately from execution generations. Owner registration
replays the same generation; a committed canonical row wins over an uncertain
queue acknowledgement. Three confirmed pre-registration failures release the
reservation and allow a new explicit recovery. An operator stop retires the
items, capacity and cancelable jobs in the same guarded parent write. The
reconciler repeats pending refund settlement, excluding any live or completed
canonical work. Historical ambiguous generations require manual reconciliation.

The one-minute scans rotate independently using `next_reconcile_at`, separate
from the user-visible modification time. The 100-job mismatch scan includes
PDF waits without letting them monopolize a page. The parent scan skips settled
partial results and manual-only waits; explicit retries and new work reactivate
them. Guideline selection reviews remain eligible for automatic recovery.
A refresh that still lacks capacity advances its scheduling timestamp without
changing its domain revision. This lets later refreshes enter the next scan
even when the oldest 50 remain blocked.

Molecular tumor board dispatch uses the refresh item and execution generation
as its unique task identity. The report content hash is retained separately, so
a newer Patient Snapshot can request work against unchanged source documents
without colliding with an earlier completed or failed task. Prior reports stay
readable while their replacements run. Legacy discovery and delivery exclude
Case Refresh tasks even before canonical registration. Interactive MTB starts
claim one patient/input slot before payment; the replacement execution key
remains distinct. The canonical insert or legacy publication takes ownership.
After 15 minutes an interrupted, unpublished claim becomes a failed receipt
and its unconsumed reservation is refunded. Completed cache hits are read-only.

A refresh with completed, failed, or retrying work remains in progress while
other items wait for capacity. It does not return to planning merely because
no item is currently executing; Explore therefore does not show “starting”
after work has already finished.

An explicit user or operator request for an already active refresh can send a
fresh admission wake-up when planned or retrying items remain. It reuses the
same run, items, and payment records, respects operator pauses and weighted
capacity, and does not redispatch already queued work. Repeating the original
idempotency key keeps the initial enqueue deduplication behavior.

## Automatic guideline selection

Guideline analysis consumes the LLM recommendation for the same patient,
snapshot hash and language. A catalog-valid best match is selected automatically
at confidence **0.85 or greater**, with a lead of **0.10 or greater** over any
other candidate. The recommendation stage requests up to three candidates so
competing matches are visible. Confidence is the model's relevance estimate,
not a calibrated clinical probability. A catalog mapping of the resolved
condition is a prompt hint, not an automatic confidence-one answer.

An explicit manual selection is retained. Otherwise the selection is derived
from the latest recommendation, rather than saved as a patient-entered choice;
its job ID, confidence and policy version are recorded in the analysis job
payload. Older snapshots, other languages and failed jobs cannot supply an
automatic selection. Provider/format failures remain service problems. Low
confidence, competing candidates and no supported matches produce a
`guideline_selection_required` review. When no candidate is available, manual
review offers the supported guideline catalog or the existing exclusion action.

The reconciler can resume an existing selection-only review when a decisive
result becomes available for the still-current snapshot. Revision guards and
capacity admission remain enforced. Review resolution, reservation reset and
item reopening are ordered so a later scan repairs an interrupted transition.
Already-running and terminal work is not restarted.

Patient, managed-patient and support guideline pages use the same selection
policy. Manual selection is requested only for an uncertain completed result;
new work starts with AI recommendations. Viewing a page does not start paid
work. Managed and support views include patient-generated jobs and reports,
and poll both patient and caregiver audiences within patient authorization.

## Clinical operations and release activation

Admin Operations owns infrastructure and release administration. Those
mutations require a fresh session, expected revision and reason. Patient-scoped
evidence decisions and failure recovery use the shared
[Needs attention](patient-actions.md) module and workspace capabilities.

A prepared release contains the Git SHA, lockfile and Wrangler digests,
migration high-water mark, every Worker version ID, and every family contract.
Activation verifies all Worker members and required contracts. The scoped audit
event, singleton pointer and release status updates commit in one D1 statement.
Concurrent submissions against the same revision have one winner.

**Activate for future runs only** selects the new contracts for the next
request. Saved report states keep their currentness, evidence and provenance.
Each in-flight run retains its pinned release and may finish while it owns
the selected item for the current snapshot. A later request or snapshot can
supersede it normally. Successive future-only activations preserve those
rights. Scheduled planning and delayed activation messages skip release-driven
refreshes, including rows previously marked stale.

**Activate and refresh existing cases** marks artifact-backed projections stale,
clears their refresh linkage and ends retention of earlier releases. A Case
Refresh target schedules replacements. A full rollback to the legacy runtime
marks the projections stale and disables new Case Refresh planning. Admin Operations always shows
the active and previous release rows in addition to its recent-release window,
so an older rollback target remains operable.

## Historical migration and compatibility

The history cohort inventories durable jobs, family rows, reports, PDFs,
run-all rows, rework records, and payments. It creates deterministic artifact
provenance; missing snapshot links create migration-review tasks rather than
fabricated provenance. The cohort captures a high-water mark, scans bounded
pages, processes deltas, and completes only after two consecutive zero-delta
passes.

Trial matching writes one immutable search artifact and independent immutable
assessment input/result objects with size and SHA-256 metadata. The D1 manifest
advances through guarded statements. The old monolithic R2/KV loader remains
read-only for the compatibility soak.

Manifest version 2 assigns independent batch leases beneath the existing
canonical trial job. Claims and completed-result pointers are guarded by both
the batch lease and the canonical attempt/trace. The parent remains the sole
billing and cancellation owner. Assessment windows load the shared search
artifact once and each claimed batch separately; finalization requires every
batch to have completed. Existing version-1 manifests keep serial cursor
semantics until they drain. See [runtime operations](../operations/runtime.md#parallel-trial-assessment).

Migration `0070_release_runtime_mode.sql` distinguishes the signed legacy
rollback baseline from Case Refresh releases. A legacy-mode release can own the
active pointer without admitting or planning Case Refresh work. This gives the
first production activation a real compare-and-swap rollback target while the
seven-day compatibility adapters remain deployed.

The [2026-09-05 cutover validation](../validation/production-case-refresh-cutover-2026-09-05.md)
records clinical release activation and its original compatibility gates. The
[October clinical pipeline deployment](../validation/clinical-pipeline-audit-production-release-2026-10-14.md)
updated all 19 Workers and applied 0090–0092 while preserving the activation
pointer. Code deployment and clinical release activation are separate actions.
Compatibility readers remain in current code; remove them only after their
documented drain, rollback and historical-review requirements are established.

## Guided resolution and reconciliation

Review-required roots and blocked descendants produce `waiting_for_review`
when no independent executable work remains. Failed and excluded prerequisites
propagate actionable dependency states and settle downstream reservations.
Running independent work keeps the parent active. Canonical running and retry
transitions publish to Case Refresh, and the reconciler repairs missed events
and dependencies while preserving terminal jobs and execution generations.

The reconciler also resumes accepted resolution commands from their immutable
phase receipts. Evidence is applied and the relevant snapshot verified before
closing a review. Generic legacy resolve requests must contain a typed guided
decision; a status-only resolve cannot unblock analysis work.

## Explore status presentation

Managed-patient Explore reads guideline status across both patient and caregiver
report audiences, matching the reports the viewer can open. Its polling endpoint
uses the same audience scope and viewer language, after checking patient access.
A refresh may contain only one analysis family; other cards retain their latest
report/job status rather than resetting to pending. Tools without any job show
neutral “Not started” badges. The refresh panel names active tools, and running
analyses use the analyzing label. Actual queued, review and failed states remain
visible; an empty result count does not imply that a job is pending.

Once the clinical result has passed validation, Explore shows **Completed** for
the analysis. A separate label shows whether its PDF is generating or unavailable.
Explore polls the status of each selected analysis and its own PDF while the
refresh waits for all required artifacts. A completed report from an earlier run
cannot mark a newly running analysis complete.

## Interrupted admission and changing evidence

Expired or missing admission reservations return an `admitted` item to planning
without advancing its retry generation. Dispatch reuses the canonical execution
for that item if creation preceded an interrupted linkage write. A scheduler that
loses the item's revision comparison does not release the shared reservation.

Terminal projection reconciliation also runs without transition delivery. It
settles only a projection still pointing to the terminal item and expected
revision, retaining any readable artifact. A new snapshot while execution is
running marks the old projection stale and requests a successor. The scheduled
drift scan reads the authoritative snapshot head and recovers a missed request,
including first-generation work without a published artifact. A stale completion
cannot claim a newer item's projection.

The [compatibility register](compatibility-register.md) tracks Run All projections,
canonical and family queue envelopes, recovery paths and historical readers.

## Activation and inventory repair

The [active-work index](../../drizzle/0104_release_repair.sql) groups requests
by patient, Patient Snapshot, release set and activation revision. Returning
to the same release after another activation creates a new revision. A new
request can therefore start a fresh run against unchanged evidence. When two
runs share a creation timestamp, [Run all polling](../../app/lib/services/case-refresh-run-all-compat.server.ts)
returns the run with the higher activation revision.

Selection and publication checks reject owners superseded by a later
refresh-existing transition. Future-only transitions preserve valid in-flight
results. Apply the release-repair migration before rolling out the matching
app and worker.

Repair processes five patients per scheduled tick. Claims persist before launch;
a failed patient backs off from one to 64 minutes, independently of the next
activation. Check the case_refresh.release_repair deferred/quarantined counts and
case_refresh.recovery_lane failures. A quarantined row remains retryable. Repair
the missing snapshot rather than replaying an old activation. Operator controls
apply only to active, unfinished work; terminal rows require the dedicated
failed-item workflow where eligible.

Historical cohorts inventory ineligible as well as eligible source rows.
A completed legacy artifact with a usable result and PDF reference can seed
an empty projection as stale; an unknown snapshot requires review instead.
A stored reference does not prove object availability. An existing selection
always wins. Changes to inventory fingerprints interrupt the two stable passes
required for completion, even if no new source IDs were discovered.
