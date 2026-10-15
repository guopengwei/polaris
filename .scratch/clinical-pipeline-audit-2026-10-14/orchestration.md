# Case Refresh and report lifecycle audit

Reviewed the current checkout at `b65e1e14671d75128589be0ec1bf6090986da9ec` on October 14, 2026. Findings below are current implementation defects, not a diff review. They belong to the **Spec** axis: the current architecture promises recoverable planning, snapshot/release-bound execution, immutable historical reports, and preservation of published output during replacement.

## ORCH-01 — P1: Interrupted planning cannot repair itself

**Location:** [case-refresh.server.ts:477](/Users/gw/Documents/polaris/app/lib/services/case-refresh.server.ts:477), parent insertion at line 523, item/payment/projection writes at lines 564–692, and dependency insertion at lines 695–713.

The parent becomes `planned` before its child items, payment links, read projections, and dependency edges exist. A retry with the same idempotency key returns immediately after enqueueing that partial parent; a different key also returns the active parent. Neither path reconstructs the missing plan. The reconciler admits existing items but does not materialize missing ones.

**Trigger and impact:** An interruption after parent insertion leaves a zero-item refresh that stays planned forever. An interruption later can leave a subset that completes without the requested families, or blocked children without their prerequisite edges. Because a `planned` item is schedulable before its payment link exists, the same missing initialization boundary also exposes a scheduler/payment race.

**Evidence:** Database-backed probe inserts the exact post-parent/pre-item durable state, calls the public request interface again and runs admission: the receipt and database still contain zero items and zero edges. The first assertion is reproduced; later interruption windows follow from the same write ordering and require additional recovery tests.

**Solution:** Persist an immutable planning command (requested families, language, billing intent, snapshot/release identities) and an explicit initialization phase. Idempotently materialize items, payments, projections and edges, then publish a planning-complete receipt. Admission must require that receipt. Both requests and cron must resume incomplete initialization. This fits the repository's recoverable-state-machine model without adding unsupported application transactions.

**Regression:** Interrupt after every durable planning write; resume through request and cron; verify exactly the requested family closure, payment ownership, dependency order, and eventual progress. Include simultaneous cron admission during planning.

## ORCH-02 — P2: An active subset silently absorbs a larger request

**Location:** [case-refresh.server.ts:487](/Users/gw/Documents/polaris/app/lib/services/case-refresh.server.ts:487), especially unconditional return at line 510.

Active refresh deduplication compares patient, snapshot, and release, but ignores the requested family set. A trial-only refresh followed by a request for second opinion returns the trial-only receipt. It never adds guideline recommendation, guideline analysis, or second opinion. Single-family refreshes are explicitly supported in the current architecture, so this is not an invalid input.

**Evidence:** Database-backed public-interface probe requests trials, then second opinion with a new idempotency key. Both receipts point to the same refresh and the only persisted item is trials.

**Solution:** Deduplicate only if the existing refresh covers the requested dependency closure; otherwise durably extend it under a revision guard, or persist a successor for missing families. Associate new payment obligations with added work, not already scheduled work.

**Regression:** Trial-only → second opinion; recommendation-only → complete bundle; overlapping concurrent requests; repeated requests while a prerequisite requires review.

## ORCH-03 — P2: Second opinion selects a prerequisite its own worker rejects

**Location:** [workloads.ts:264](/Users/gw/Documents/polaris/app/lib/case-refresh/workloads.ts:264); downstream validation in [second-opinion/shared.ts:159](/Users/gw/Documents/polaris/workers/second-opinion/shared.ts:159) and [second-opinion/index.ts:1100](/Users/gw/Documents/polaris/workers/second-opinion/index.ts:1100).

Dispatch selects the newest completed guideline analysis by patient and context hash. It does not resolve the result of this refresh's guideline-analysis dependency or filter language, selected guideline, or report versions. It then pins that arbitrary result ID. The consumer requires the pinned row to match requested language and versions and rejects it otherwise; retries repeat an irreparable selection. A different guideline in the same language may be accepted despite not being the prerequisite that unblocked this refresh.

**Evidence:** Two completed analyses share patient/hash; the correct English analysis precedes a German analysis. Dispatch pins the German row into an English job, and the production `findAnalysisRun` returns null for it.

**Solution:** Resolve the explicit prerequisite edge and its validated immutable result ID. Check patient, snapshot, selected guideline, language and contract before enqueueing. Carry those identities in the job payload; never substitute the latest family row after dependency completion.

**Regression:** Competing languages, selected guidelines, releases and report versions; ensure the exact prerequisite result is consumed even if unrelated newer work completes.

## ORCH-04 — P1: Regeneration rewrites history and retains an obsolete PDF

**Location:** [guideline/shared.ts:1291](/Users/gw/Documents/polaris/workers/guideline/shared.ts:1291), [second-opinion/shared.ts:411](/Users/gw/Documents/polaris/workers/second-opinion/shared.ts:411), and [pdf/generator.ts:98](/Users/gw/Documents/polaris/workers/pdf/generator.ts:98).

Both report writers upsert on patient/input hash/language/prompt/schema rather than a generation identity. A forced refresh or a release/model/policy change with the same prompt/schema versions overwrites the body and generation date of an already completed report. The update leaves its `pdfKey` intact. PDF generation uses a key derived only from report ID and reuses any existing object without comparing the new content. Thus even a fresh PDF queue delivery preserves the old PDF. Existing provenance is also unique by artifact identity, so the new generation cannot acquire independent historical provenance.

**Evidence:** The actual schema-v2 second-opinion writer is called twice with changed valid content and identical inputs. The second result has the first result's ID, new body, old PDF pointer, and only one report exists. The guideline writer has the same upsert shape. Forced Case Refresh payloads are generated by `workloads.ts`; the guideline worker honors `force` and regenerates.

**Solution:** Allocate immutable report IDs per execution/generation. Keep cache reuse as a separate explicit lookup, not an upsert into published artifacts. Include release/model/policy and exact prerequisite identity in reuse eligibility. Derive PDF identity from immutable artifact revision plus renderer version, then publish provenance and PDF for that same revision. Migrate current unique indexes accordingly. Do not repair existing history by overwriting the old PDF; preserve what remains and flag uncertain historical pairs for review.

**Regression:** Force regeneration with identical snapshot and prompt/schema; require two preserved report IDs, bodies, provenance records and PDFs. Repeat for policy/model-only releases and for interruption between PDF storage and pointer publication.

## ORCH-05 — P2: Professional report status can hide its active replacement

**Location:** [pro-reports.server.ts:324](/Users/gw/Documents/polaris/app/lib/services/pro-reports.server.ts:324).

The status selector orders only by `updatedAt` and `createdAt`. These D1 timestamp columns have second precision, so a completed job and its replacement can tie and the selector returns the old completed job. A later metadata update to the old job can also outrank an active replacement. The UI receives `completed`, stops polling, and misses the work it just scheduled.

**Evidence:** The existing regression `tests/services/pro-reports.test.ts:300` failed in both the full suite and an isolated rerun: expected replacement ID/status `queued`, received original ID/status `completed`. Artifact preservation and staleness were correct; execution selection was wrong.

**Solution:** Select the active replacement explicitly and independently from the last published artifact. Use a durable monotonic execution generation or deterministic insertion sequence for latest-execution ordering; arbitrary UUID ordering makes ties stable but does not establish which job was created last. Do not use mutable `updatedAt` to infer generation precedence.

**Regression:** Freeze time so original completion and replacement creation share a second; update the original after replacement creation; assert replacement execution remains visible and the old artifact stays readable.

## Verification and limits

- Four synthetic database-backed observation probes passed in [orchestration-probes.log](orchestration-probes.log). They assert the current defective behavior, not the desired fix.
- Source retained as [orchestration-probes.test.ts.txt](orchestration-probes.test.ts.txt) to avoid adding bug-preserving assertions to normal test discovery.
- Existing professional-report test failure reproduced in [pro-reports-recheck.log](pro-reports-recheck.log).
- No production code, migrations, deployed services, provider calls, or user records changed.

Spec total for this slice: **5 findings (2 P1, 3 P2)**. Most consequential within this slice: ORCH-04 breaks immutable history and web/PDF agreement.
