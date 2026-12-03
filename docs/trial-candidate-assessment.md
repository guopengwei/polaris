# Trial Candidate Assessment replacement

Status: active for authenticated, patient-scoped audiences under explicit
product-owner authorization. This is not an eligibility determination or a
claim of independent clinical validation.

The [clinical evidence and snapshot contract](architecture/clinical-evidence.md)
describes source acceptance and omission metadata before assessment. The
[clinical analysis contracts](architecture/clinical-analysis-contracts.md)
describe shared LLM evidence boundaries; this module additionally validates its
own versioned patient/registry package and criterion references.

## Queue-backed current generation

Current-assessment HTTP requests only admit work. With
`TRIAL_CANDIDATE_ASSESSMENT_ASYNC_V1=true`, the app pins the Patient Snapshot
and enabled source admission, computes an immutable request key, and enqueues a
canonical `trial-matcher/trial-candidate-assessment` job. Its job ID is also
the planned assessment ID. Duplicate active requests collapse; retrying a
failed request creates a new job with `replacesJobId` provenance.

Clients poll the patient-scoped status resource at
`/api/patients/:patientId/trial-candidate-assessments/:assessmentId/status`.
Polling backs off, pauses while hidden, and navigates only after publication.
Failures expose a safe code rather than provider output. Disabling the async
flag fails closed and never restores synchronous or Legacy Assessment
generation.

## Screening in Run all

Registry matching retains up to the requested candidate limit and sends shorter checklists together. Prompt 4 asks Gemini to review every numbered criterion and return the findings that the patient record supports. The worker fills in the remaining registry criteria as unclear, preserving their original wording for the coordinator. Candidate coverage, review tiers and the final publication checks still apply. [Clinical contract](architecture/clinical-analysis-contracts.md#trial-screening-against-registry-criteria) · [Runtime and retry behavior](operations/runtime.md#parallel-trial-assessment)

## Product and safety boundary

The replacement supports oncology trial discovery, screening, and discussion.
It does not determine eligibility, verify enrollment, confirm site
availability, or claim exhaustive global coverage. Only the responsible trial
site and qualified care team can verify enrollment.

The canonical terms are defined in [`CONTEXT.md`](../CONTEXT.md). Current
assessments use `Trial Candidate`, `Criterion Finding`, `Verified Conflict`,
`Review Tier`, and `Review Portfolio`. The score-first implementation remains a
bounded Legacy Assessment path until the external release gates are satisfied.

## Architecture

The replacement is isolated under
`app/lib/trial-candidate-assessment/` and has four tested public seams:

1. `runTrialCandidateAssessment` converts one version-frozen Patient Snapshot,
   source Coverage Manifests, Registry Versions, and policy versions into one
   immutable Trial Candidate Assessment.
2. `buildPresentation` converts that canonical assessment into audience-safe
   patient, managed-patient, caregiver, clinician, support, print, or export
   content. Audience differences affect actions and sensitive-evidence access,
   not clinical conclusions or candidate ordering.
3. `createAndSaveActiveTrialCandidateAssessment` validates each source's
   admission artifact, builds coverage and explicit registry clusters, persists
   the immutable active package without creating a shadow-run marker. The separate
   `createAndSaveShadowTrialCandidateAssessment` seam remains for prospective
   validation and fail-closed rollback.
4. `requestCurrentTrialCandidateAssessment` is the application-facing creation
   seam. Its caller supplies only the authorized actor role and patient identity;
   the implementation derives the latest governed Patient Snapshot, selects an
   enabled persisted source admission, freezes policy and contract versions,
   retrieves registry candidates, and persists either the first immutable
   assessment or a lineage-linked reassessment. It never falls back to creating
   a Legacy Assessment when current generation fails.

The module separates contracts, recall-first generation, deterministic
assessment, model-output validation, presentation, conformance, exports,
governance, runtime gating, and persistence. The React view is
`app/components/dashboard/trials/trial-candidate-assessment-view.tsx`.

## Data contracts and persistence

Contract version `trial-candidate-assessment/3` is the corrected staging
predecessor. V3 remains immutable and readable.
V3 requires `patient-evidence-manifest/2`, `oncology-study-scope/1`,
`discovery-fit/2`, `eligibility-parser/2`, and `ranking/2`, plus the existing
conflict, portfolio, and terminology policies.

Contract version `trial-candidate-assessment/4` is the candidate-specific
eligibility-assessment predecessor. It remains immutable and readable, while
its staging generation flag is now disabled. Enabling more than one staging
contract flag is a configuration error.

V4 adds `patient-evidence-manifest/3`, `eligibility-assessment/1`, and
`ranking/3`. The eligibility assessor covers the union of the Review
Portfolio and first ten ranked candidates in bounded batches. Every criterion
receives a digest-bound state, exact registry reference, governed patient
evidence references, rationale, model version, and prompt version. Missing,
duplicate, malformed, unsupported, failed, or timed-out output abstains to
`unknown`.

Automatic findings remain `automatic-unconfirmed` and are excluded from
Review Tier assignment, ordering factors, portfolio selection, and Verified
Conflicts. Criterion review is immutable and idempotent; a batch publication
marker is written only after all criterion events are present and
digest-verified. Confirmed findings can affect only a later reassessment whose
registry and Patient Snapshot digests still match.

The centralized presentation permission resolver currently enables clinical
evidence for every authorized patient-scoped audience. Patient, caregiver, and
clinician views can therefore show exact criteria, patient evidence, provenance,
and the contract's clinical explanation. Review actions and discovery audit
access have separate permissions. The presentation layer still supports an
explicitly restricted projection; its v4 summary mode contains study intent,
sponsor, interventions, locations, and aggregate assessment counts. That
restricted mode is not the current default for patients.

The Patient Snapshot module collects the selected disease, profile stage,
cancer biomarkers and mutations, diagnoses, and treatments; applies
digest-bound clinician review events; freezes the manifest; and provides a
publication-time source-drift assertion. Automated and profile facts remain
unverified. Secondary diagnoses and treatments are display-only, and
superseded or rejected facts remain visible for audit without entering
scoring.

Study scope is classified before private discovery scoring. Only
cancer-directed treatment studies can pass the inclusive cutoff of 45.
Supportive, procedural, diagnostic, and screening records remain in the audit
ledger; unclear records are deferred. `ranking/2` orders by safety tier,
private discovery fit, verified inclusion support, unknown-criterion rate,
site actionability, preferences, freshness, and stable identity. The private
fit score is never a patient-facing score or ordering factor.

Contract version `trial-candidate-assessment/2` was generated only when
`ENVIRONMENT=staging` and
`TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING=true` match exactly. Production and
development retain the existing v1 boundary. V2 requires
`policyVersions.discovery = "discovery-fit/1"` and applies the inclusive
discovery-fit cutoff of 45 before criterion assessment. Below-cutoff records
are deferred and preserved in the audit ledger. A below-cutoff basket record
is retained only when verified, non-contradicted, trial-screening-permitted
biomarker or mutation evidence overlaps it. Discovery fit never includes
geography, preferences, protected attributes, model output, or eligibility
conclusions, and it is not a patient-facing Relevance Score.

Migration `drizzle/0049_trial_assessment_packages.sql` adds an immutable
package manifest, one normalized candidate index row per retained candidate,
and one compact discovery-decision row per discovered Registry Version. V2
stores stable uncompressed JSON digests while keeping gzip-compressed canonical
and candidate-view artifacts in R2. The assessment row is inserted last and is
the only publication marker. Missing, malformed, digest-mismatched, or
cross-patient artifacts fail closed. Retries verify existing rows and objects;
failures before publication remain invisible and are eligible for cleanup
after 24 hours. Published and superseded artifacts remain until account
deletion.

Migration `drizzle/0050_trial_assessment_evidence_scope.sql` adds immutable,
patient-scoped evidence review events and nullable compact scope audit fields.
Existing v2 discovery rows retain null scope columns. V2 and v3 use the same
digest-verified R2 package store; v1 remains inline and is not rewritten.

Migration `drizzle/0051_trial_assessment_eligibility_reviews.sql` adds nullable v4 eligibility
index counters, immutable criterion-review events, and review-batch
publication markers. Existing package index rows retain null v4 fields.

Contract version `trial-candidate-assessment/5` is the staging-only
three-answer contract. Checked-in configuration enables exactly
`TRIAL_CANDIDATE_ASSESSMENT_V5_STAGING` in staging and disables v2, v3, and v4
there; production and development keep v5 disabled. Conflicting staging flags
fail closed. Disabling v5 restores the prior readable assessment without
rewriting stored packages.

V5 admits only interventional, cancer-directed treatment records with exact
verified or Resolved Primary Disease evidence, or a verified or Resolved
Molecular Finding basket overlap.
Each retained candidate persists Clinical Relevance Rationale, one of three
Screening Outlook states, Recruiting Site Proximity or an explicit abstention,
canonical rank, ordering reasons, and portfolio status. Ranking segregates
Known conflicts, then applies relevance strength, Screening Outlook, nearest
usable site, travel preference, freshness, and stable identities. It exposes
no public global score.

`clinical-relevance/2` and `screening-outlook/2` distinguish preliminary
resolution from clinician verification. Resolved Primary Disease and Resolved
Molecular Finding evidence may retain a candidate, but always force Possible
fit—confirmation needed. Only clinician-verified evidence may support Strong
apparent fit, a deterministic Criterion Finding, or a Verified Conflict.

Clinical relevance evidence must be exact-precision, non-contradicted,
trial-screening-permitted, and within the versioned age window (10 years for
durable phenotype, 2 years for molecular evidence, and 180 days for stage).
Exact source wording without a terminology mapping is retained below mapped
exact phenotype and is labeled `source-exact-unmapped`, never silently called
a mapped exact relationship.

The ClinicalTrials.gov parser marks simple single-clause criteria as parsed and
keeps boolean or exception-bearing clauses compound. It does not invent a
deterministic comparison rule from registry prose. Until a clinically governed
rule or digest-matching clinician-reviewed successor exists, affected criteria
remain unknown and the candidate stays Possible fit—confirmation needed; the
assessment carries an explicit coverage warning.

Migration `drizzle/0052_trial_assessment_three_answers.sql` adds nullable title,
registry identifier, Screening Outlook, and discovery-policy fields to the
normalized indexes. Nullability preserves existing package digests and browse
behavior. V5 writes and verifies the new fields before inserting the atomic
assessment publication marker.

Contract version `trial-candidate-assessment/1` stores:

- immutable assessment, Patient Snapshot, and Registry Version identifiers;
- the complete governed Patient Snapshot evidence manifest;
- immutable source payload identity and digest metadata;
- source-specific Coverage Manifests, failures, limits, and freshness;
- raw registry disease terms plus optional NCIt annotations;
- multi-valued phases, interventions, modalities, mechanisms, targets, sites,
  contacts, geographic precision, and remote-participation tri-state;
- evidence-linked Criterion Findings and deterministic Verified Conflicts;
- Review Tiers, visible ordering factors, complete candidate accounting, and a
  post-safety Review Portfolio;
- every policy and terminology version needed for replay.

Migration `drizzle/0039_trial_candidate_assessments.sql` adds immutable package
storage and append-only Review Dispositions. A SHA-256 digest is verified on
every read. A stored envelope that disagrees with its indexed patient,
snapshot, assessment, or contract identity fails closed. Review Dispositions
are patient-scoped, actor-attributed, idempotent, lineage-aware, and restricted
to an administrator or oncology caregiver acting as a clinician. They never
rewrite the machine package.

Historical assessments keep their original payload and lifecycle. Material
Patient Snapshot, protocol-payload, or policy changes make an assessment stale
and require creation of a new assessment rather than an in-place rewrite.
Legacy assessments remain non-comparable.

Migration `drizzle/0041_trial_candidate_shadow_operations.sql` adds persisted,
digest-bound registry-source admissions and patient-identity-free shadow-run
operations. Admission evidence is provisioned by governance outside the
generation request; callers cannot self-assert approval.

Migration `drizzle/0042_trial_candidate_review_corrections.sql` adds typed
disposition versus evidence-correction events. Corrections carry proposed
evidence values and verification state, preserve prior-event lineage, reject
competing successors, and never mutate the machine package. Migration 0043
adds expiring, target-state-specific release authorization artifacts bound to
evidence, benchmark, conformance, contract, policy, monitoring, rollback, and
named human approvers. Migration 0044 adds the source-health decision to that
artifact; activation additionally recomputes its canonical digest and requires
fresh clinical, governance, legal, and operations approvals bound to the exact
benchmark, conformance, contract, and policy versions.

## Discovery and source admission

`generateCandidateCorpus` unions every configured retrieval lane before
assessment, deduplicates only identical Registry Version identities, accounts
for every page, retry, record, declared limit, stopping reason, and failure,
and retains partial manifests. Query text must be normalized and represented by
a digest before it enters a Coverage Manifest; patient-sensitive query text
must not be logged.

The ClinicalTrials.gov adapter deterministically schedules all broad disease
lanes before subtype and optional expansion lanes. It fetches and maps source
pages itself, continues to exhaustion or an explicit per-lane page limit,
retries within a bounded policy, and records digested query identity, pages,
records, retries, failures, and stopping reasons. A page limit produces partial
coverage rather than a completeness claim.

Cross-registration clustering uses explicit source identifiers only. Similar
titles or clinical text cannot silently merge records, and source-specific
conflicts remain in their Registry Versions.

No non-ClinicalTrials.gov source is admitted by this change. Before an adapter
can be enabled, `validateSourceAdmission` requires all of the following:

- documented permitted use and accountable owner;
- attributable clinical/source and legal approval evidence;
- an approved timestamp and refresh expectation;
- an explicit enabled state.

The first additional registry remains blocked on external source selection and
legal approval. Do not invent an admission record or use fixture approval as
production authority.

## Assessment and ranking policy

Unknown evidence stays unknown. A deterministic finding uses only verified,
non-contradicted, trial-screening-permitted patient evidence. A Verified
Conflict requires an approved deterministic exclusion rule and linked patient
and registry evidence.

Model assistance is fail closed. Every criterion must appear exactly once,
every patient and registry reference must resolve inside the bound package,
and malformed, omitted, duplicate, hallucinated, inconsistent, unavailable, or
timed-out output becomes `unknown`. Model output cannot create a Verified
Conflict or an enrollment conclusion.

Validation checks the exact `registryVersionId#criterionId` reference, the
permitted use and contradiction state of referenced patient evidence, and the
required model/prompt provenance. V4 additionally requires rationale and keeps
automatic findings unconfirmed. Passing these structural checks is not
clinician confirmation or proof that a model interpretation follows from the
source. Missing evidence and snapshot omission notices must not become support
for a criterion; source coverage and assessment coverage remain explicit.

Sources: [criterion validation](../app/lib/trial-candidate-assessment/assessment.ts),
[bounded eligibility assessment](../app/lib/trial-candidate-assessment/eligibility-assessment.ts),
and [patient evidence manifest](../app/lib/trial-candidate-assessment/patient-evidence-manifest.server.ts).

Contracts v1-v4 use three categorical tiers:

1. Review first
2. Possible with questions
3. Lower priority or conflicts

Safety tier assignment occurs before feasibility or preference ordering.
Within-tier factors disclose their direction, missing-value treatment, value,
explanation, and policy version. The stable Trial Cluster identifier is the
final clinically meaningful tie-breaker, followed only by source-record and
Registry Version identity for total ordering. No eligibility probability or
public suitability score exists in the current contract.

The Review Portfolio is selected only after tiering. It preserves alternatives
across phase, modality, mechanism, and country while never promoting a
candidate above a Verified Conflict. Every unfeatured, unresolved, deferred,
or excluded candidate remains available through complete filter-before-cursor
pagination.

V5 replaces those public tiers with Strong apparent fit, Possible
fit—confirmation needed, and Known conflict. These states describe only known
protocol alignment. They do not predict enrollment, confirm eligibility, or
confirm an open site slot.

The initial read payload contains the bounded Review Portfolio and first
10-item candidate page, never the complete collection. Subsequent pages and
the complete tier, finding, phase, source, freshness, geography, distance,
site, intervention, modality, mechanism, recruitment, preference, lifecycle,
and accounting filter vocabulary are resolved by the patient-scoped cursor
API and exposed in the UI. Historical
`clinical_trial_matches` rows are available through `legacy:<row-id>` and an
explicit adapter that omits the old numeric score, labels evidence unknown,
and renders the artifact as historical and non-comparable.

## Presentation, accessibility, and exports

The canonical view leads with the safety notice and actual source coverage,
then the Review Portfolio, followed by all retained candidates. Candidate
cards with no genuine v1 Relevance Score show categorical Review Priority and
its explanation. Clinician cards foreground Review Tier, freshness, Verified
Conflicts, unknowns, and exact
criteria/evidence. Expanded cards disclose Registry Version and Trial Cluster
identity, phases, intervention modalities/mechanisms/targets/provenance, site
precision and distance, plus registry contact channels and freshness
timestamps. Structured landmarks, headings, articles, live status,
native disclosures, keyboard focus, non-color labels, responsive grids,
wrapping identifiers, and untruncated criteria support assistive technology,
small screens, zoom, and long clinical content.

Authorized audiences share clinical conclusions, candidate ordering, and
governed evidence under the current resolver. They also receive descriptions,
sponsor, interventions, sites, and travel information. Discovery audit remains
clinician/admin-only; review controls require their own permission. The raw
assessment endpoint remains administrator-only. None of these permissions
creates a public global score or changes the contract's clinical invariants.

Clinician Review Dispositions and evidence-correction proposals appear in a
separate append-only history so they cannot be mistaken for machine findings.
The authenticated export route produces canonical print HTML, PDF, CSV,
Markdown/copy, JSON, and email-safe text with private no-store controls. Those
formats retain safety language, source coverage, criterion evidence, sites,
contact freshness, provenance, and human review history.

Patient, managed-patient, and support deep links all call the same read service
and React component. Evidence visibility is an explicit presentation permission;
it does not alter the clinical invariants. The conformance harness compares
patient, managed-patient, support, clinician, print, and export projections.

Sources: [permission resolver](../app/lib/trial-candidate-assessment/access.ts),
[read service](../app/lib/services/trial-candidate-assessment-read.server.ts),
[presentation](../app/lib/trial-candidate-assessment/presentation.ts), and
[export route](../app/routes/api/patients.$patientId.trial-candidate-assessments.$assessmentId.export.ts).

All outputs are generated from the same package. Output filenames are sanitized
and responses use private no-store caching, MIME sniffing protection, and a
sandboxed content policy.

Interface copy in the component is an English fallback. Source-language
criteria remain exact. Before limited activation, product copy must be added to
the approved localization dictionaries and clinically reviewed; translation
must never replace the source criterion.

For v4 and v5 staging assessments, non-English sessions receive an explicit,
English-language fallback notice identifying that clinical translation review
has not been released. This prevents a silent fallback; production activation
remains blocked on attributable localization and clinical review.

## Runtime, shadow monitoring, release, and rollback

The boundary is governed by:

- `TRIAL_CANDIDATE_ASSESSMENT_RELEASE_STATE`, checked in as `active`;
- `TRIAL_CANDIDATE_ASSESSMENT_RELEASE_EVIDENCE_VERIFIED`, checked in as
  `true`;
- `TRIAL_CANDIDATE_ASSESSMENT_OWNER_ACTIVATION_APPROVED`, checked in as
  `true` following explicit product-owner authorization.

Allowed states are `disabled`, `shadow`, `limited`, `active`, `suspended`, and
`rolled-back`. The explicit owner-activation path enables authenticated,
patient-scoped presentation and exports for patients and their authorized care
audiences. The raw assessment endpoint remains administrator-only. Governed
evidence presentation follows the shared resolver above; review mutations and
generation retain their separate capability and role checks. Every surface
retains the screening-only notice.

The independent multi-party release path still fails closed unless attributable
clinical, governance, legal, and operations approvals, benchmark and
conformance versions, healthy sources, monitoring readiness, and rollback
readiness are all present. Environment values alone never constitute release
evidence: the serving boundary loads a fresh persisted authorization for the
exact target state and validates its digest, named approvers, required
versions, monitoring readiness, rollback readiness, and absence of blocking
reasons. Owner activation is recorded as product authorization and must not be
represented as independent clinical validation or regulatory approval.

Shadow results carry a technical `influenceAllowed: false` guard and retain only
aggregate counts, contract version, failures, and latency signals. They omit
patient identity. Contract drift, source degradation, invalid metrics, and
latency thresholds produce alerts; safety-relevant drift recommends shutdown.
The authenticated collection API creates packages for administrators and
oncology clinicians when owner-approved `active` mode is set. It requires an
admission artifact for every source and returns package identity and aggregate
telemetry rather than raw clinical evidence. Owner-approved active presentation
may consume those immutable packages while preserving their operational
telemetry and audit history.
The patient-scoped managed and support actions use the application-facing
request seam for administrators and oncology caregivers. Other roles retain the
explicitly labeled Legacy Assessment refresh path. An authorized current request
fails closed with no legacy fallback when Patient Snapshot evidence, a primary
condition, or an enabled source admission is unavailable.
The patient-scoped assessment POST body is strictly
`{ "expectedSnapshotId"?: string }`. IDs, timestamps, contracts, policies,
Patient Snapshots, evidence manifests, model inputs, source admissions, and
discovery limits are derived server-side. Unknown or legacy request fields are
rejected with 400; stale snapshots and missing prerequisites return 409.
Aggregate shadow runs are stored without patient identity and exposed only by
the authenticated administrator operational endpoint. Schema drift, source
degradation, and evaluation gaps set warning or shutdown state and dispatch an
alert. Any attempt to consume a shadow assessment at a presentation boundary
is blocked, counted as an incident, moved to shutdown, and alerted.

Rollback changes the release state without deleting the replacement package or
its audit history. The legacy production path remains intact while the release
state is disabled, suspended, or rolled back. Do not remove score-first legacy
code until all external approvals are current and a rehearsed rollback has
proved the replacement releasable.

## Operator procedure

1. Apply the complete current migration chain using
   [Database operations](operations/database.md). Migrations 0039–0052 describe
   the assessment contracts above, not the latest application schema.
2. Keep the checked-in owner-authorized `active` flags aligned across the app
   and trial worker. Authentication and patient scoping remain mandatory.
3. Freeze and run the benchmark and cross-surface conformance seams.
4. Obtain and record source-admission, clinical, governance, legal, operations,
   monitoring, and rollback evidence outside the codebase.
5. Run prospective no-influence shadow evaluation and review subgroup,
   abstention, unknown, conflict, source-failure, drift, and latency evidence.
6. Use the governed transition evaluator before `limited` or `active`; an env
   edit alone is never approval.
7. On an incident, move to `suspended` or `rolled-back`, preserve all packages
   and audit events, confirm legacy behavior, and investigate before any retry.

V5 generation remains staging-only. Do not backfill or rewrite earlier
packages or enable a staging-contract generation flag in production. Current
production generation stays on the v1 contract. The owner-activation path is
product authorization; the independent release path additionally requires the
persisted release-authorization, benchmark, policy, monitoring, and rollback
checks described above. Neither path turns machine output into independently
validated clinical evidence.

Local tests, builds, benchmarks, and health checks are engineering evidence.
They are not clinical validation, source admission, human approval,
operational-readiness proof, or public-launch authorization.

### PDF clinical detail and language policy

The direct PDF exporter uses the same governed Markdown discussion projection
and PDF renderer as queued reports. V5 keeps its three-answer summary and the
authorized screening reasons, verified conflicts, exact criteria, unknowns,
interventions, sites, and contacts. The export route applies the same current
evidence-visibility permission as other formats before rendering; if a
restricted projection is used, it also removes screening reason text. Current
authorized patient audiences receive the shared evidence projection. Until
clinical translation of the canonical packet is released, non-English requests
carry an explicit English fallback notice for the whole artifact, including
the requested and effective language. Exact
source-language protocol text remains labeled and unchanged. See
[Report PDF operations](operations/report-pdf.md) for font provisioning,
immutable presentation derivatives, and validation.

Source: [direct PDF exporter](../app/lib/services/trial-candidate-assessment-pdf.server.tsx).
