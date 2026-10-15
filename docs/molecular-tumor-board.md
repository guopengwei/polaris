# Molecular Tumor Board

The Molecular Tumor Board (MTB) workflow creates an unverified, source-bound
clinical decision-support report from governed pathology and genomics evidence.
It supports clinician review and patient/caregiver discussion; it is not a
diagnosis, treatment directive, or substitute for qualified clinical judgment.

## Access and route model

The patient-facing report component is reused by authorized managed-patient
caregivers. Every patient-scoped loader and action enforces the shared
patient-workspace policy; parent layouts and navigation visibility are not the
authorization boundary. Reading requires `clinical-report.read`. Starting or
retrying MTB requires `analysis.advanced.run`, which is unavailable to patient
self and View/pending-Manage caregivers. Proxy owners retain the advanced
capability, and confirmed Manage caregivers receive it only while the Manage
release flag is enabled.

The principal implementation surfaces are:

- `app/routes/dashboard/molecular-tumor-board.tsx` for the shared report UI and
  direct route contract;
- `app/routes/dashboard/managed-patients.$proxyPatientId/molecular-tumor-board.tsx`
  for managed-patient authorization and billing ownership;
- `app/lib/services/molecular-tumor-board.server.ts` for source discovery,
  task creation, retries, refresh, and payment integration; and
- `workers/molecular-tumor-board/` for queued generation, validation,
  persistence, and terminal settlement.

## Source discovery

`getTumorBoardSources` considers at most 80 ready documents ordered newest
first. For each document it selects the latest non-empty insight revision. An
insight can use inline legacy text or R2-backed Markdown/extracted-text keys.

Source classification uses document metadata first and report content second.
It prefers distinct metadata-labelled pathology and genomics documents, but a
single combined report can satisfy both roles when its evidence supports both.
Missing or blank insight text is not treated as a source.

Before dispatch, the producer writes the selected text and insight identities to
an immutable R2 source package. Its digest and evidence-contract identity are
part of the task input. Every attempt loads and verifies that package; it never
substitutes a later insight. A missing package or digest mismatch fails with a
source-unavailable error and requires a new request. Cached external research
is bound to the source package, extraction, language, and prompt version.

Each insight can require two R2 reads. Source resolution therefore processes
three documents at a time, bounding the loader to at most six simultaneous R2
reads. Do not replace this with an unbounded `Promise.all`; managed patients can
have dozens of ready documents and the Worker request has a finite concurrent
connection budget.

## Start, payment, and durable state

Starting a report requires both source roles and the exact MTB release approval.
The current price is defined by `MOLECULAR_TUMOR_BOARD_CREDITS` and is nine
credits. Patient-workspace access supplies the billing owner: caregiver,
clinician, and proxy-owner starts charge the initiating actor.

A new runtime-v2 start creates coordinated durable state in:

- `ai_tasks` for the application-facing task;
- `molecular_tumor_board_reports` for report identity and output;
- `llm_jobs` for the canonical queue state machine; and
- `job_payment_records` for reservation and settlement.

Only after durable state exists does the application enqueue the canonical job
message. Queue delivery is at least once; guarded state transitions, stable
identities, attempts, and leases remain authoritative.

## Retry identities

Active work is idempotent. A duplicate start reuses the active task instead of
creating another payment or queue message.

A failed legacy task is retried in place only while its canonical `llm_jobs`
row remains claimable. A terminal canonical job is immutable. User retry then
creates a new task/report/canonical-job identity with `:retry-<new-task-id>`
suffixes on its idempotency and generation keys. The original failed task and
its refund remain intact for audit. The replacement has its own payment record,
queue message, and terminal outcome.

## Report versions and validation

The application and MTB Worker resolve prompt/schema versions from the checked-in
release flags. Production currently uses analysis-report schema 2 without the
grounded-evidence path. Prompt 6/schema 2 is the accepted transitional MTB
contract; prompt 7/schema 2 is the grounded contract. Both publication paths
now render deterministically. When external grounding is disabled or fails,
the report is explicitly partial and record-only, with no external citations.
External claims and references require provider evidence spans; model-authored
bibliographies are never a publication source. Word or reference quotas do not
force unsupported material into partial reports. The evidence-contract salt
prevents new requests from reusing pre-remediation cached generation identities.

Completed schema-2 reports must carry a valid `AnalysisReportManifestV2`.
Completed legacy or unsupported artifacts remain fail-closed in the shared
versioned workspace. Queued and processing tasks do not have a completed
manifest yet, so the workspace renders the pending viewer directly until the
report reaches a terminal state.

## UI and polling

The managed-patient experience is a single-column flow. The compact generation
card appears above the report, and the report card uses the full dashboard
width. The report's internal navigation and prose still preserve readable
content structure.

After a successful start, the route creates or selects the pending task and
polls through the refresh action. The adaptive polling intervals are two
seconds for the first 30 seconds, four seconds until 90 seconds, and eight
seconds thereafter. Polling pauses while the document is hidden and refreshes
immediately when visibility returns.

The durable public statuses are `queued`, `processing`, `completed`, and
`failed`; no percentage or ETA is currently persisted. Queued/processing
states render a visible status surface instead of the completed-report
workspace. The status surface uses `role="status"` with a polite live region
and respects reduced-motion preferences.

Completed reports expose copy, PDF, email, print, view-mode, section, source,
and freshness controls when their version and manifest permit those actions.

## Operational triage

For a loading failure, separate the three loader boundaries before changing
data:

1. source discovery and R2 artifact reads;
2. MTB task/report/output loading; and
3. authorized patient-name lookup.

Inspect the durable task, report, canonical job, payment, selected insight
revisions, and referenced R2 keys. Do not rewrite a terminal canonical job to
queued. Use the product retry path to create a replacement identity. Do not
rewrite a charged historical payment to refunded; use the append-only
compensation procedure in [Runtime operations](operations/runtime.md).

Production logs and temporary diagnostics must contain only safe boundary
names, counts, durations, statuses, and error categories. Never log patient
names, document identifiers, object keys, prompts, report text, or source
excerpts.

## Verification

Minimum focused verification for MTB changes includes:

```bash
pnpm exec vitest run tests/molecular-tumor-board.server.test.ts
pnpm exec vitest run tests/molecular-tumor-board-generation-card.test.tsx
pnpm exec vitest run tests/analysis-report-workspace.test.tsx
pnpm exec vitest run tests/analysis-report-route-defaults.test.ts
pnpm exec vitest run tests/managed-patient-loader-authorization.test.ts
pnpm build
```

Source-loading tests must cover more artifact-backed documents than the
six-connection boundary. Retry tests must preserve terminal history and assert
that a replacement task, report generation key, canonical job, and queue
message are created. UI tests must cover pending-manifest rendering, accessible
status feedback, managed-route wiring, responsive layout, and completed-report
actions.
