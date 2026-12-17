# Clinical analysis generation contracts

This page describes the current source, model-output, and publication boundaries
for Guideline Analysis, Second Opinion, Molecular Tumor Board (MTB), Deep Search,
and Patient Education. It supplements
[clinical evidence and snapshots](clinical-evidence.md),
[Case Refresh](case-refresh.md), [data and storage](data-and-storage.md), and
the domain terms in
[`CONTEXT.md`](../../CONTEXT.md). Trial Candidate Assessment has its own
[versioned assessment contract](../trial-candidate-assessment.md).

These checks establish input identity, structural completeness, and mechanical
source attribution. They do not establish clinical correctness, clinician
verification, treatment appropriateness, or Enrollment Verification. An internal
`groundingStatus: verified` means the provider evidence contract passed; it is
not a human clinical review status.

## Bound inputs and source identities

Generation consumes a captured Patient Snapshot or an immutable document source
package. A source reference is an opaque identifier registered for that input,
not an instruction to retrieve whatever is latest when the queue runs.

| Generation | Source boundary |
| --- | --- |
| Guideline Analysis | Patient Snapshot and supplied guideline excerpt, registered as `patient:1` and `guideline:1` |
| Second Opinion | Diagnosis and treatment plan from the selected Patient Snapshot as `patient:1`, plus cited study passages from Gemini Google Search as `external:*` |
| MTB | Selected pathology/genomics text and exact document/insight/job IDs in a digest-verified R2 package; snapshot-based requests resolve the snapshot's recorded revisions |
| Patient Education | Patient-scoped snapshot ID and hash validated before generating the record-only aid |
| Grounded research | A bounded research brief and provider-returned search/citation evidence; external sources never replace patient facts |

The Patient Snapshot records `sourceInsights` independently of the narrative
summary budget. Its evidence manifest also records included clinical row IDs,
source jobs, and value digests. Current narrative revisions precede any earlier
revisions retained for specific historical facts. MTB selects the first revision
per document; an appended retained-row source must not replace that document's
current narrative. Missing snapshot source metadata fails closed rather than
falling back to live document selection.

Guideline and Second Opinion executions publish separate artifact identities.
A cached result must satisfy the current model and
`CLINICAL_EVIDENCE_CONTRACT`. Second Opinion requires the record-based evidence marker and the requested snapshot, language, questions and report versions. Forced/replacement generations do not overwrite completed
reports. Queue recovery and failure updates address the execution's artifact,
not any same-input report generated in the same second. See
[Case Refresh](case-refresh.md) for release, policy, billing, and currentness.

Sources: [snapshot builder](../../app/lib/services/patient-context.server.ts),
[MTB source package](../../app/lib/services/molecular-tumor-board-source-package.server.ts),
[Guideline persistence](../../workers/guideline/shared.ts),
[Second Opinion persistence](../../workers/second-opinion/shared.ts), and
[artifact identity](../../app/lib/analysis-report/artifact-identity.ts).

## Evidence budgets and omissions

There are two separate bounds:

- The Patient Snapshot's narrative is bounded to 24,000 characters. Medication
  reconciliation constraints precede clinical sections; labs and chronology
  precede document narratives. Flagged labs sort first. At most 25 document
  narratives appear, while source lineage covers the eligible revision union.
  Full field text reaches the section budget; it is not first cut to the old
  300/600-character field limits. Over-budget text is removed at complete-line
  boundaries, with no empty section heading or table header presented alone.
  A visible omission notice and `metadata.incomplete` disclose bounded output.
- The shared evidence packet defaults to 48,000 characters and clamps requested
  budgets to 96,000. It has no implicit per-source 16,000-character limit.
  Callers may supply an explicit source limit. Truncation sets `truncated` and
  appends an incompleteness notice within the packet budget. Enhanced Guideline
  Analysis, Second Opinion, and Patient Education reject a truncated packet
  before invoking the model.

A packet can be complete relative to a snapshot whose narrative already carries
an omission notice. The packet flag does not certify that all underlying
clinical evidence was rendered. Models are instructed to abstain from conclusions
that require omitted evidence; the captured manifest preserves the source
boundary for review. These paths do not automatically retrieve omitted facts.

Evidence content is delimited and escaped as untrusted data. Prompt rules forbid
following embedded instructions, inventing source IDs, turning unknowns into
positive findings, or treating trial screening as eligibility. Prompt text is
one layer; each publication path also has the validation described below.

Sources: [snapshot rendering](../../app/lib/services/patient-context-formatters.ts),
[snapshot assembly](../../app/lib/services/patient-context.server.ts), and
[evidence packet and common rules](../../app/lib/analysis-report/prompt-contract.ts).

## Guideline Analysis and unknown hereditary risk

Enhanced findings carry `evidenceRefs`, `sourceExcerpts`, guideline section
labels, score rationale, and `reportPaths`. Generation checks that excerpts are
nonempty exact substrings of the supplied patient and guideline inputs. Section
labels must match supplied Markdown headings, or the single fallback label
`Supplied guideline excerpt` when there are no headings. Report paths must name
allowed fields or existing rows.

Assessed scalar fields and populated governed arrays require finding bindings.
The sanitizer removes unsupported array rows and remaps retained paths. Unbound
scalar claims become localized not-assessed text, staging becomes null, and
omitted scalar assessments force `insufficient_evidence` with a null compliance
score. An excerpt's presence proves traceability, not that it entails every
model interpretation attached to the path.

`familialPattern` includes `not_assessed`. Missing, invalid, incomplete, or
conflicting hereditary information must not default to `sporadic`. An assessed
category requires a binding. The UI and PDF preserve the unknown state instead
of displaying an assessed-risk badge or a genetic-counseling implication based
only on the fallback category.

Sources: [evidence validation](../../workers/guideline/evidence.ts),
[generation](../../workers/guideline/shared.ts),
[normalization](../../app/lib/guideline/report.ts), and
[holistic-care presentation](../../app/components/guideline/HolisticCareTab.tsx).

## Trial screening against registry criteria

Trial discovery requires a usable resolved diagnosis or an explicit search
condition. The legacy Run all v2 planner skips the trial step before reserving
credits when its pinned snapshot lacks a usable condition. Other steps can
proceed independently.

Trial matching prompt 4 screens every requested candidate against its own numbered registry criteria and the pinned patient record. Gemini returns one result per trial, the count of criteria reviewed, a short rationale, and any criterion conclusions backed by an explicit patient evidence reference. The worker verifies the trial IDs, counts, criterion IDs, and evidence references before it accepts the response. Wrong counts, duplicate findings, and missing trials invalidate the batch.

The worker restores each remaining criterion from the registry as unclear, with a localized site-verification note. When a long registry entry exceeds the evidence budget, a finding can transfer to the full checklist only when the wording and inclusion or exclusion meaning match. Missing information cannot establish a fit or a conflict. A directional screening result requires supporting evidence with the appropriate inclusion or exclusion meaning. The trial site determines eligibility.

The published report retains schema 2. Older queued work uses its pinned prompt and records that version in its manifest. [Screening prompt](../../workers/trial-matcher/prompts.ts) · [Response validation](../../workers/trial-matcher/batch-response.ts) · [Batch scheduling](../operations/runtime.md#parallel-trial-assessment)

## Second Opinion on the documented diagnosis and treatment plan

Second Opinion reads the selected Patient Snapshot and the optional questions.
The case facts come from the records uploaded by the patient or family. A resolved
primary tumor type permits the job to run independently of guideline selection
and Guideline Analysis.

Gemini uses Google Search with a de-identified research brief containing the
tumor type and available structured stage and treatment information. Older snapshots supply these fields from the labeled profile and clinical entity sections of the captured record. Citation
validation binds study passages to provider-returned sources. The assessment
compares these passages with the documented diagnosis and treatment plan,
including limitations on applying study findings to the patient. Only exact
source-bound statements receive manifest attribution. If external evidence
cannot be verified, the report marks that portion unassessed and records a
partial result. Search results are checkpointed for the specific job and snapshot.

Every normalized clinical section, including action text and rationale, is
checked for restricted directives before storage and display. This pattern
check is not a multilingual medical safety guarantee. Shared report history,
PDFs and downloads use the patient projection without caregiver-only assessment
or raw evidence bindings. Authorized caregiver views retain the assessment.

[Second Opinion generation](../../workers/second-opinion/shared.ts) ·
[Search and citation handling](../../workers/second-opinion/research.ts)

## External research and citations

The research brief is a typed version-2 object containing `{path, field, value}`
facts. Recognized clinical fields retain exact string/number values, object and
array association, variants, units, negation, status, and timing. Deep Search
passes the explicit research question separately instead of collapsing all input
into a short deduplicated vocabulary. Known identifier fields are excluded;
unknown container names become neutral group labels. Identifier-like or oversized
accepted text fails closed. This field filtering and pattern checking is not a
general anonymization guarantee for arbitrary free text.

The collector requires provider search/citation metadata. It validates citation
byte offsets against exact UTF-8 text, normalizes permitted public HTTPS source
URLs, and assigns stable `external:*` IDs. Provider redirect handling is bounded.
The transformer selects registered spans; published claim text must match those
spans and use their actual source references. A model-written URL or bibliography
alone is never evidence for an external claim.

MTB prompts 6/7 render their reports deterministically from structured extraction
and validated claims. Prompt 8 adds a cached interpretation pass, validates a
`mtb-result/v1` result with source-checked actionability tiers, and derives
Markdown for distribution. Invalid interpretation falls back to a partial
source-bound result; the [MTB contract](../molecular-tumor-board.md#structured-results-and-actionability-tiers)
defines tier verification, viewer behavior, and rollout flags. With grounding disabled or a recognized grounding-contract
failure, its output is explicitly partial and has no external claims/citations.
Unexpected errors still propagate to job failure handling. Report length or
reference-count expectations do not manufacture evidence. Extraction and provider-grounded text
remain machine outputs requiring human review. Historical MTB artifacts lacking
an audited `verified` or `partial` grounding status are not newly distributed as
current grounded reports; their original artifact identity remains historical.

Sources: [research DTO](../../workers/shared/research-brief.ts),
[collector and transformer](../../workers/shared/grounded-evidence.ts),
[Deep Search prompt](../../workers/deep-search/gemini-grounding.ts),
[MTB generation](../../workers/molecular-tumor-board/index.ts), and
[grounding gate](../../app/lib/analysis-report/grounding-status.ts).

## Patient Education completeness

Patient Education contract 2 is an exact-record-excerpt discussion aid. Its JSON
must contain each of six sections exactly once: diagnosis, plan, medications,
side effects, daily life, and contacts. Entries cite `patient:1` and must occur
verbatim in the supplied snapshot JSON. Empty sections remain not assessed;
status is `review_required` or `insufficient_evidence`. Headers and review notices
use the requested supported locale while source quotations retain their wording.

The medication section must be empty. The validator rejects dose-like patterns
covered by its unit checks and URLs in every section; the prompt additionally
forbids dosing, inferred plans, currentness, contacts, and appointments. There is
no search tool. This is not a medication-administration or discharge plan.

The professional-report provider helper requires `finishReason: STOP` and
nonempty text before parsing or storing output. An incomplete response never
becomes a new Markdown artifact or PDF request. Reuse requires a nonempty stored
artifact with contract version 2, completion `STOP`, and matching snapshot ID and
hash. Unvalidated legacy fragments regenerate. Stored metadata includes the
review status. Canonical job completion and PDF presentation readiness remain
separate lifecycle states.

Sources: [education contract](../../workers/pro-reports/patient-education.ts),
[provider, cache and persistence gates](../../workers/pro-reports/index.ts), and
[professional-report read model](../../app/lib/services/pro-reports.server.ts).

## Retry classification and publication

The shared Gemini adapter preserves known `AiResponseError` and
`AiTransportError` instances. `MAX_TOKENS` is retryable within the adapter's
configured attempt/backoff limits; safety and other non-success finish reasons
are not converted into retryable transport failures. Structured HTTP 408, 429,
and 5xx statuses, plus timeout/network failures, are retryable. The generic
transport error does not expose raw provider payload text.

Completion policies differ by caller: the shared adapter permits absent or
`FINISH_REASON_UNSPECIFIED` finish reasons when usable text exists, whereas the
professional-report helper requires explicit `STOP`. Generation-specific JSON,
evidence, and manifest checks still apply. Queue retry/lease policies bound later
attempts independently; a retryable response is neither a publication approval
nor an unlimited retry. Professional reports cap queue attempts at five, and
incomplete/safety output cannot be stored even when that queue retries it.

Sources: [Gemini adapter](../../workers/ai/adapters/gemini.ts),
[retry policy](../../workers/shared/retry-policy.ts), and
[professional-report worker](../../workers/pro-reports/index.ts).

## Flags, evidence, and verification

The app and each consumer resolve their own checked-in configuration. Base
production configuration enables schema-2 report families and
`GROUNDED_EVIDENCE_V1_SECOND_OPINION`. The checked-in MTB Worker
configuration also enables `GROUNDED_EVIDENCE_V1_MTB`. The production Deep
Search V1 flag remains false; consult the specific consumer configuration for
staging/preview behavior. These declarations are not proof of deployed flags.
Supported transitional prompt versions remain readable;
"current" schema compatibility is separate from provenance, currentness, and
clinical review.

Use [version resolution](../../app/lib/analysis-report/versioning.ts),
[`wrangler.jsonc`](../../wrangler.jsonc), and the corresponding Worker manifest
as configuration truth. Flags, code tests, health responses, and artifact
existence do not establish live clinical validation. The
[October clinical pipeline release record](../validation/clinical-pipeline-audit-production-release-2026-10-14.md)
records deployed versions and explicitly states which live workflows were not
exercised. Historical plans and validation reports remain evidence of their own
time, not the current contract.

Focused regression coverage lives in `tests/clinical-audit-*.test.ts`,
`tests/guideline-audience.test.ts`, `tests/second-opinion.fail-closed.test.ts`,
`tests/grounded-evidence.test.ts`, and the MTB/professional-report worker suites.
These test source integrity and failure behavior; they do not replace clinical
adjudication of generated reports.

## Provider deadlines and publication provenance

The non-streaming Gemini calls in Guideline Analysis, Second Opinion, Molecular Tumor Board, Trial Matching and Deep Search use a shared request deadline. It passes the remaining time to the SDK, aborts on expiry and rejects late responses. Callers retain their own execution budgets and queue retry policies. [Gemini request implementation](../../workers/shared/gemini-request.ts)

New canonical Guideline Analysis, Second Opinion, Trial Matching and Deep Search requests pin the selected snapshot’s source manifest before charging or dispatch. Previously admitted work may finish with unknown provenance if its exact inputs are unavailable. A later document correction cannot supply the missing historical source. [Publication and replay rules](clinical-lineage-compatibility.md)

### Outbound research capability

`GROUNDED_EVIDENCE_V1_DEEP_SEARCH` must equal the string `true` on both the
producer and worker for new Deep Search work. False or absent means no
external research, including legacy rounds. Production stays disabled until
the research scope is approved. Existing reports remain readable. Reject
disabled/unsupported requests before charging and settle existing queued
work via the terminal failure path if it is no longer authorized.

Search-enabled rounds receive only a closed vocabulary of population topics
and question categories. A topic is a retrieval hint, never a diagnosis.
Unsupported or ambiguous topics require clarification or a reviewed vocabulary
change. No free text, prior answers, biomarkers or patient packets may be
added to these prompts. Full-context synthesis, assistant responses and
report translation must not enable search tools; they still use their
configured model providers.
