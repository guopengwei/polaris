# Trial Candidate Assessment replacement

Status: active for authenticated, patient-scoped audiences under explicit
product-owner authorization. This is not an eligibility determination or a
claim of independent clinical validation.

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

The public ordering has three categorical tiers:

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
then the Review Portfolio, followed by all retained candidates. Candidate cards
foreground Review Tier, freshness, Verified Conflicts, unknowns, and exact
criteria/evidence. Expanded cards disclose Registry Version and Trial Cluster
identity, phases, intervention modalities/mechanisms/targets/provenance, site
precision and distance, plus registry contact channels and freshness
timestamps. Structured landmarks, headings, articles, live status,
native disclosures, keyboard focus, non-color labels, responsive grids,
wrapping identifiers, and untruncated criteria support assistive technology,
small screens, zoom, and long clinical content.

Clinician Review Dispositions and evidence-correction proposals appear in a
separate append-only history so they cannot be mistaken for machine findings.
The authenticated export route produces canonical print HTML, PDF, CSV,
Markdown/copy, JSON, and email-safe text with private no-store controls. Those
formats retain safety language, source coverage, criterion evidence, sites,
contact freshness, provenance, and human review history.

Patient, managed-patient, and support deep links all call the same read service
and React component. Clinician-sensitive evidence is an explicit permission;
it does not alter the clinical invariants. The conformance harness compares
patient, managed-patient, support, clinician, print, and export projections.

All outputs are generated from the same package. Output filenames are sanitized
and responses use private no-store caching, MIME sniffing protection, and a
sandboxed content policy.

Interface copy in the component is an English fallback. Source-language
criteria remain exact. Before limited activation, product copy must be added to
the approved localization dictionaries and clinically reviewed; translation
must never replace the source criterion.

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
audiences. Raw evidence remains administrator-only, sensitive evidence and
review mutations remain clinician/administrator-only, and generation remains
clinician/administrator-only. Every surface retains the screening-only notice.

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

1. Apply migrations 0039 and 0040 in the target environment.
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

Local tests, builds, benchmarks, and health checks are engineering evidence.
They are not clinical validation, source admission, human approval,
operational-readiness proof, or public-launch authorization.
