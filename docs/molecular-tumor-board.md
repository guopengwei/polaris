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
`immutable-source-provider-grounding-v2` contract salt. Requests that enable
Google Search also include the tool in the hash. This gives them a distinct
cache entry even when the structured prompt and uploaded documents are
identical. The package reference contains its SHA-256 digest and input hash.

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

Production and staging configure `GROUNDED_EVIDENCE_V1_MTB=true` on the app
and the MTB Worker. New direct requests use structured prompt 8 with schema 2.
Case Refresh takes its prompt version from its pinned clinical release. The
checked-in release contract selects prompt 7 with schema 2, which adds Google
Search to the section-based report. Earlier releases pinned to prompt 6
produce record-only reports. Prompts 6, 7 and 8 remain readable.
[Release contract](../config/release-contracts.json) · [Activation procedure](operations/deployment.md#case-refresh-release-preparation-and-cutover)

For search-enabled requests, Gemini receives a research brief built from
structured extraction and uses the Interactions API's `google_search` tool.
The worker verifies provider citation spans before publishing external claims.
In the section-based report, verified guideline and resistance claims can
supply the Pathways and Tumor Biology section.

Prompts 6 and 7 render deterministically from structured extraction and
validated external claims. Prompt 8 adds an interpretation pass, validates the
assembled typed result, and derives Markdown for distribution. Grounding-disabled output is explicitly partial and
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
[structured MTB release record](validation/mtb-structured-result-production-release-2026-10-16.md)
records deployment checks and their limits. Flags, health responses, and test
passes are not live clinical-validation evidence.

## Structured results and actionability tiers

Migration `0093_mtb_structured_result.sql` adds nullable `structured_result` and
`result_schema` columns. The same typed result is included in `ai_task_outputs`.
There is no backfill: existing reports retain their original Markdown and
legacy viewer. The shared contract and safe parser live in
`app/lib/analysis-report/mtb-result.ts`; Markdown is a derived presentation for
copy, email, and the existing PDF pipeline.

Prompt 8 validates extraction with Zod and adds one interpretation call using
the extraction, registered alteration IDs, source-tagged evidence packet, and
verified external claims when grounding is enabled. Successful extraction and
interpretation are cached in the task payload against their input digests;
failed interpretation parses are cached as a deterministic fallback. Invalid or
unsafe interpretation falls back to source facts, unclassified tiers, standard
discussion questions, and a partial assessment. It does not fail the run solely
because interpretation is unavailable.

Prompts 6–8 reject an empty or truncated 48,000-character evidence packet
before model calls and cache reuse. The worker treats this as unavailable source
material, not an assessment. It does not silently drop the second report.

Patient finding citations require an unambiguous matching OCR row in the pinned
source. A worker-generated fact ID records package SHA-256, source role and
half-open UTF-16 offsets into that role. Display locators use the actual line.
An alteration must match the gene and alteration (and distinct HGVS if present);
a biomarker must match its name and value. Unrecognized layouts and duplicate
rows are gaps, not guessed citations. A bibliography never supplies missing
finding references.

VAF, copy number and classification require matching labelled values in the
same pinned variant row. The worker records verified attribute names next to
the row span. It never converts fractions to percentages, borrows a neighbour's
value, or resolves a conflict by guessing. Unsupported attributes become null,
with a gap and a partial assessment. Discussion quotations must match a linked
patient row (source, line and text) or a single verified external claim; the
question is a neutral review prompt unless itself verified. With conflicting
evidence the optional interpretation is discarded before publication.

The source package's verified input hash groups manifests and lineage, separate
from retry and Case Refresh execution IDs. New admissions use the v4 source
evidence contract; existing artifacts are not retroactively revalidated.

A source tier requires a matching quote on that same row identifying the exact
system and level. AMP/ASCO/CAP, ESCAT and OncoKB labels are supported; ambiguous
or unnamed lab systems stay unclassified. An external tier requires a verified
single-span claim ID as locator and a referenced source from that claim. The
claim must state the tumor type, histology if supplied, stage/grade, variant,
system and level in the exact form described in the interpretation prompt.
Free prose, including plausible but ambiguous wording, fails closed. On any
downgrade the report becomes partial, records a gap, and replaces potentially
dependent summary, notes, rationales, limitations and questions before Markdown
and PDF rendering. These are attribution checks, not clinical verification.

“No tier in source reports” is a neutral state. All results carry a standing
clinician-review notice. Summary, tier rationale, notes, and discussion items
pass the shared directive/dosing checks before publication. Structured results
replace MTB trial recommendations with a link to the dedicated trial-matching
workspace; the research transformer no longer requests the trial claim topic.

### Rollout controls

- `MTB_STRUCTURED_RESULT_V1`: exact-true generation flag, kept identical in app
  and MTB Worker configuration because the resolved prompt version participates
  in the input hash. Requires `ANALYSIS_REPORT_V2_MTB=true` and prompt-v5 support.
- `MTB_STRUCTURED_VIEWER_V1`: exact-true app-only viewer flag.
- Production and staging enable structured generation and the viewer; the MTB
  preview consumer enables generation. The rollout switches remain available
  for rollback. Deployment receipts record the active remote versions.

Apply the additive migration before deploying readers/writers. Validate staging
with both flags, then enable the production viewer, then production generation.
This deployment sequence completed on October 16. Authenticated generation
follow-up remains outstanding before promoting the global current-version
target to 8 and removing the temporary flags. Keep the migration when disabling
a flag.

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

Completed reports expose copy, PDF, email, print, source, and freshness controls
when their version and manifest permit those actions. MTB uses one clinical
layout, without a simple/clinical toggle or `?view=` state. With the structured
viewer flag enabled and a valid result, the page starts with a plain-language
summary, followed by biomarkers, responsive alteration rows with expandable
evidence, data gaps, discussion questions, and a trial-matching link. The link
respects patient, managed-patient, and support routes. The support view retains
its source card and a raw-Markdown disclosure. Legacy reports keep their
section navigation and `?section=` links. Task selection remains `tasks[0]`;
run-history/provenance UI is outside this change.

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
