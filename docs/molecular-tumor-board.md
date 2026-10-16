# Molecular Tumor Board

The Molecular Tumor Board (MTB) workflow creates an unverified, source-bound
clinical decision-support report from governed pathology and genomics evidence.
It supports clinician review and patient/caregiver discussion; it is not a
diagnosis, treatment directive, or substitute for qualified clinical judgment.
The shared [clinical analysis contracts](architecture/clinical-analysis-contracts.md)
define evidence budgets, typed research inputs, citation validation, and the
limits of the internal grounding status.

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

## Source discovery and captured inputs

A clinician signature alone does not establish a pathology source. The generic
“Biomarkers and Mutation Profiling” insight heading does not establish a genomic
assay; the content beneath it must supply assay or result evidence. Reported
negative genomic assay findings remain eligible.

Unpinned `getTumorBoardSources` discovery considers at most 80 ready documents
ordered newest first. For each document it selects the latest non-empty insight
revision. An insight can use inline legacy text or R2-backed
Markdown/extracted-text keys.

Snapshot-based requests, including Case Refresh and Run All, resolve the
patient-scoped snapshot ID and supplied hash, then use its recorded
`sourceInsights`. They do not select newer live insights. The first source
revision for a document is its accepted narrative; later references retained
for individual historical facts cannot replace it. A missing or mismatched
snapshot, missing source manifest, or unavailable required source stops
generation. An empty source manifest produces no available source roles.

Source classification uses document metadata first and report content second.
It prefers distinct metadata-labelled pathology and genomics documents, but a
single combined report can satisfy both roles when its evidence supports both.
Missing or blank insight text is not treated as a source.

Before dispatch, the producer writes the selected text, document/insight/job
identities, patient identity, and optional snapshot identity to an immutable R2
source package. The evidence input hash includes full selected text, source
identity, model, language, prompt/schema versions, and the
`immutable-source-provider-grounding-v2` contract salt. The package reference
contains its SHA-256 digest and input hash.

Every attempt checks the package namespace, digest, patient, report input hash,
source roles, nonempty text, and insight/job identities. The report's input hash
is the evidence identity; task idempotency and generation keys may additionally
identify a Case Refresh execution or retry. They are not interchangeable.
There is no live-source fallback after dispatch. Missing or identity/digest-
mismatched source packages fail closed with `MTB_SOURCE_UNAVAILABLE` or
`MTB_SOURCE_DIGEST_MISMATCH`. Cached external research is reusable only for the
same package digest, extraction, language, and prompt version.

Each insight can require two R2 reads. Source resolution therefore processes
three documents at a time, bounding the loader to at most six simultaneous R2
reads. Do not replace this with an unbounded `Promise.all`; managed patients can
have dozens of ready documents and the Worker request has a finite concurrent
connection budget.

Sources: [source selection](../app/lib/services/molecular-tumor-board.server.ts),
[snapshot resolution and package creation](../app/lib/services/molecular-tumor-board-source-package.server.ts),
[Worker verification](../workers/molecular-tumor-board/sources.ts), and
[snapshot provenance](architecture/clinical-evidence.md).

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

Active work is idempotent. A duplicate start reuses the active task and its
payment reservation. Queue messages can be delivered again; canonical job
ownership prevents duplicate publication or settlement.

A failed legacy task is retried in place only while its canonical `llm_jobs`
row remains claimable. A terminal canonical job is immutable. User retry then
creates a new task/report/canonical-job identity with `:retry-<new-task-id>`
suffixes on its idempotency and generation keys. The original failed task and
its refund remain intact for audit. The replacement has its own payment record,
queue message, and terminal outcome.

## Report versions and validation

The application and MTB Worker resolve prompt/schema versions from their
checked-in release flags. Base production configuration uses schema 2 with
`GROUNDED_EVIDENCE_V1_MTB=false`; staging and preview consumer overrides enable
grounding. Prompt 6/schema 2 is the accepted transitional MTB contract;
prompt 7/schema 2 is the grounded contract. The Worker requires both the true
flag and the grounded prompt version to perform external research.

Both publication paths render deterministically from structured extraction and
validated external claims. Grounding-disabled output is explicitly partial and
record-only, with no external citations. A recognized `GroundedEvidenceError`
also produces partial output and clears external claims; unexpected errors
propagate to job failure handling. External claims and references require
provider evidence spans; model-authored bibliographies are never a publication
source. Word or reference quotas do not force unsupported material into partial
reports. The evidence-contract salt prevents new requests from reusing
pre-remediation cached generation identities.

`groundingStatus: verified` means the provider evidence checks passed. It does
not mean that a clinician verified the extracted facts, source quality, or
clinical conclusions. Both verified and partial output remain unverified
clinical discussion drafts.

Completed schema-2 reports must carry a valid `AnalysisReportManifestV2`.
Completed legacy or unsupported artifacts remain fail-closed in the shared
versioned workspace. PDF rendering and distribution also require stored
`groundingStatus` to be `verified` or `partial`. Historical artifacts without
that status retain their identity and unavailable state; a version-compatible
manifest alone does not make them distributable. Queued and processing tasks do
not have a completed manifest yet, so the workspace renders the pending viewer
directly until the report reaches a terminal state.

Sources: [generation](../workers/molecular-tumor-board/index.ts),
[version resolution](../app/lib/analysis-report/versioning.ts),
[grounding gate](../app/lib/analysis-report/grounding-status.ts), and
[Report PDF operations](operations/report-pdf.md). The
[October release record](validation/clinical-pipeline-audit-production-release-2026-10-14.md)
records deployment checks and their limits. Flags, health responses, and test
passes are not live clinical-validation evidence.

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
pnpm exec vitest run tests/clinical-audit-sources.test.ts
pnpm exec vitest run tests/molecular-tumor-board-generation-card.test.tsx
pnpm exec vitest run tests/analysis-report-workspace.test.tsx
pnpm exec vitest run tests/analysis-report-route-defaults.test.ts
pnpm exec vitest run tests/managed-patient-loader-authorization.test.ts
pnpm build
```

Source-loading tests must cover more artifact-backed documents than the
six-connection boundary, exact snapshot revisions, retained historical sources,
and package identity/digest mismatches. Retry tests must preserve terminal
history and assert that a replacement task, report generation key, canonical job, and queue
message are created. UI tests must cover pending-manifest rendering, accessible
status feedback, managed-route wiring, responsive layout, and completed-report
actions.
