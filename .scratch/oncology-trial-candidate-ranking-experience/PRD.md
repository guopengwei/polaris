# Product Design Specification: Oncology Trial Candidate Ranking and Experience

Status: ready-for-agent

Source map:
[Oncology Trial Candidate Ranking and Experience](map.md)

Supersedes the Oncology Trial Candidate Assessment and Clinical Trial Results
Redesign specifications for future product decisions. Existing results remain
historical artifacts governed by their original versions.

## Problem Statement

Patients and care teams do not need an opaque match score or a claim that
Polaris knows whether enrollment will happen. They need three practical,
evidence-linked answers for every oncology Trial Candidate:

1. Why may this trial be clinically relevant to this Patient Snapshot?
2. How does the known medical evidence align with the trial's inclusion and
   exclusion criteria, and what remains unknown?
3. Where is the nearest site that the source registry lists as recruiting?

Polaris currently has two incompatible result meanings. Legacy results combine
model decisions and heuristic discovery factors into a numeric score. The
newer Trial Candidate Assessment uses Review Tiers, private discovery factors,
Criterion Findings, and a Review Portfolio, but does not expose the same
clinical detail to every audience or consistently present the portfolio and
complete candidate set. The existing UI specification centers a persisted
numeric Relevance Score even though canonical assessments may not contain one.

This inconsistency can create false confidence, hide material uncertainty, and
make geographic feasibility difficult to assess. A trial that is clinically
relevant may still have unresolved protocol criteria. A trial with apparently
compatible criteria may have no nearby registry-listed recruiting site. A
registry status does not prove that a site has capacity or will enroll the
patient. The experience must keep these meanings distinct while producing one
reproducible order and one clinical story across authorized audiences.

## Solution

Polaris will publish one immutable, versioned Trial Candidate Assessment for a
Patient Snapshot and ClinicalTrials.gov Registry Version. Each retained Trial
Candidate will expose three first-class, evidence-linked concepts in this
order:

1. **Clinical Relevance Rationale** explains the disease, subtype, stage,
   biomarker, mutation, exact variant, treatment-history, or intervention-scope
   evidence that caused the trial to be retained.
2. **Screening Outlook** categorizes known protocol alignment as **Strong
   apparent fit**, **Possible fit—confirmation needed**, or **Known conflict**.
   It is not an eligibility or enrollment probability.
3. **Recruiting Site Proximity** identifies the nearest registry-listed
   recruiting site when both patient and site coordinates are sufficient,
   shows straight-line distance and freshness, and explicitly distinguishes
   registry status from confirmed site availability.

Candidate Ranking will be lexicographic and explainable. A minimum Clinical
Relevance gate determines which studies become Trial Candidates. Verified
Conflicts are segregated and cannot enter the Review Portfolio. Among remaining
candidates, stronger exact clinical relevance precedes broad relevance,
Screening Outlook precedes site feasibility, and the nearest sufficiently
fresh recruiting site precedes registry freshness and deterministic identity
tie-breakers. No public global score will collapse these factors.

The results page will lead with a diverse Review Portfolio of up to six Trial
Candidates and then provide server-filtered, cursor-paginated access to every
retained candidate. Each card will answer the three questions before exposing
exact Criterion Findings and longer registry details through progressive
disclosure. Patients, caregivers, clinicians, and support staff will consume
the same assessment, ranking, and source facts. Permissions may vary actions,
sensitive evidence visibility, and explanation depth, but never the underlying
Screening Outlook or order.

ClinicalTrials.gov is the initial operational registry. Every source fact will
retain registry identity, retrieval time, source update time, and payload
lineage. Results from earlier policies will remain immutable Legacy
Assessments. Polaris will offer reassessment under the new policy rather than
silently rescoring historical data.

## User Stories

### Patients

1. As a patient, I want every Trial Candidate to explain why it relates to my medical condition, so that I can understand why it appears.
2. As a patient, I want disease, subtype, stage, and biomarker relevance distinguished, so that a broad cancer association is not mistaken for an exact fit.
3. As a patient, I want the explanation linked to my Patient Snapshot evidence, so that generic trial language is not presented as personal reasoning.
4. As a patient, I want the exact registry evidence behind the explanation, so that I can verify the source.
5. As a patient, I want Screening Outlook shown categorically, so that I am not given a misleading enrollment percentage.
6. As a patient, I want Strong apparent fit to require verified favorable evidence, so that unconfirmed data cannot create reassurance.
7. As a patient, I want Possible fit—confirmation needed to list material unknowns, so that I know what to ask my care team.
8. As a patient, I want Known conflict to appear before positive details, so that an important incompatibility is not buried.
9. As a patient, I want unknown evidence kept separate from favorable evidence, so that missing records do not improve a candidate.
10. As a patient, I want inclusion and exclusion findings explained without reversing their meaning, so that a met exclusion is clearly a concern.
11. As a patient, I want exact protocol wording available beside plain language, so that simplification does not replace the source.
12. As a patient, I want unconfirmed model findings labeled as unconfirmed, so that automation is not mistaken for clinical review.
13. As a patient, I want the nearest registry-listed recruiting site shown, so that I can judge practical feasibility.
14. As a patient, I want the distance measurement labeled as straight-line distance, so that I do not mistake it for travel time.
15. As a patient, I want the location precision disclosed, so that an approximate city or region is not presented as an exact address.
16. As a patient, I want the source update date shown for site status, so that I can recognize stale information.
17. As a patient, I want clear language that registry-listed recruiting does not guarantee an open slot, so that I know site confirmation is still required.
18. As a patient, I want Polaris to abstain when no reliable nearest site can be calculated, so that missing coordinates do not create a false answer.
19. As a patient, I want remote participation distinguished from physical-site distance, so that remote options remain understandable.
20. As a patient, I want my maximum travel preference reflected after clinical factors, so that convenience never overrides safety.
21. As a patient, I want a small Review Portfolio before the complete list, so that I can begin with meaningful alternatives.
22. As a patient, I want the Review Portfolio to preserve different phases, modalities, mechanisms, and feasible locations, so that similar trials do not crowd out alternatives.
23. As a patient, I want every retained Trial Candidate reachable, so that portfolio selection does not silently hide options.
24. As a patient, I want canonical rank preserved during filtering, so that filters do not create a new unexplained ranking.
25. As a patient, I want to filter by Screening Outlook, recruiting-site distance, phase, location, and freshness, so that I can focus my review.
26. As a patient, I want filters applied before pagination, so that later candidates are not excluded from search results.
27. As a patient, I want to shortlist Trial Candidates, so that I can prepare a care-team discussion.
28. As a patient, I want shortlist state retained while filtering and opening details, so that I do not lose my selections.
29. As a patient, I want exports to preserve the three-question hierarchy, so that shared results retain their meaning.
30. As a patient, I want the Patient Snapshot and assessment dates visible, so that I know which medical evidence was used.
31. As a patient, I want the last completed assessment retained during reassessment, so that useful information does not disappear.
32. As a patient, I want earlier results labeled as Legacy Assessments when policies differ, so that I do not compare incompatible rankings.
33. As a patient, I want one action to request a current reassessment, so that I do not need to understand internal pipelines.
34. As a patient, I want terminal failures and partial registry coverage explained, so that missing candidates are not mistaken for a complete search.
35. As a mobile patient, I want the three answers readable without horizontal scrolling, so that I can review results on a phone.

### Caregivers and care teams

36. As a caregiver, I want the same Trial Candidate order as the patient, so that we discuss one set of results.
37. As a caregiver, I want the managed patient's identity and Patient Snapshot visible, so that I do not review the wrong record.
38. As a caregiver, I want restricted medical evidence withheld without changing Screening Outlook, so that permissions do not create contradictory conclusions.
39. As a caregiver, I want actions limited by my authority, so that I cannot mutate clinical records accidentally.
40. As a clinician, I want every Clinical Relevance Rationale traceable to governed evidence, so that I can audit why a candidate was retained.
41. As a clinician, I want material criteria distinguished from informational criteria, so that Screening Outlook reflects screening significance.
42. As a clinician, I want to confirm, reject, or correct model-generated Criterion Findings, so that reviewed evidence can affect a later assessment.
43. As a clinician, I want review events appended instead of rewriting an assessment, so that the original machine result remains auditable.
44. As a clinician, I want contradictions and superseded evidence surfaced, so that stale facts cannot silently drive ranking.
45. As a clinician, I want Known conflict to cite the governing deterministic rule, so that exclusion behavior is reproducible.
46. As a clinician, I want incomplete criteria parsing to force abstention, so that the system cannot infer completeness from missing text.
47. As a clinician, I want the ranking rationale exposed factor by factor, so that I can understand why one viable candidate precedes another.
48. As a clinician, I want clinically relevant basket trials retained only with verified molecular overlap, so that broad oncology language does not dominate exact evidence.
49. As a clinician, I want candidates with Verified Conflicts kept outside the Review Portfolio, so that safer review options lead.
50. As a clinician, I want all conflicted candidates still auditable in the complete set, so that exclusions are transparent.
51. As a clinician, I want site-level and trial-level recruitment states separated, so that local actionability is not inferred from an overall status.
52. As a clinician, I want source freshness considered after clinical and site factors, so that recent but irrelevant records do not rise.
53. As a clinician, I want prospective shadow results to have no user influence, so that validation cannot alter care workflows prematurely.

### Support and operations

54. As a support professional, I want the same ranking and source facts as other audiences, so that I can explain what the user sees.
55. As a support professional, I want assessment, Patient Snapshot, registry, and policy versions visible, so that I can diagnose stale results.
56. As a support professional, I want clear source-failure and coverage messages, so that I can distinguish an empty result from a failed search.
57. As an operator, I want each assessment published atomically, so that users never see a partially written ranking.
58. As an operator, I want retries to be idempotent, so that queue delivery cannot duplicate or reorder results.
59. As an operator, I want source-health failures isolated and recorded, so that one failed retrieval lane does not masquerade as complete coverage.
60. As an operator, I want policy and contract versions attached to monitoring, so that drift and regressions can be attributed.
61. As an operator, I want rollback to restore the prior presentation without rewriting stored assessments, so that recovery remains safe.

### Governance, safety, and accessibility

62. As a clinical governor, I want intended use frozen before validation, so that benchmark results cannot be generalized beyond the product claim.
63. As a clinical governor, I want false exclusion and false reassurance measured separately, so that different clinical harms remain visible.
64. As a clinical governor, I want Screening Outlook agreement measured against clinician-adjudicated cases, so that automation is judged against qualified review.
65. As a clinical governor, I want subgroup performance reported with uncertainty, so that aggregate results do not conceal unequal errors.
66. As a clinical governor, I want ranking and Review Portfolio quality evaluated separately from discovery recall, so that one strong metric cannot hide another failure.
67. As a clinical governor, I want nearest-site accuracy and freshness validated independently, so that geographic correctness is not inferred from clinical correctness.
68. As a clinical governor, I want prospective shadow evaluation before user influence, so that real-world source and workflow failures are observed safely.
69. As an auditor, I want immutable Patient Snapshot, registry, evidence, schema, model, prompt, and policy lineage, so that every result can be reproduced.
70. As an auditor, I want Legacy Assessments preserved byte-for-byte, so that historical meaning is not rewritten.
71. As an auditor, I want cross-version comparisons blocked or qualified, so that unlike rankings are not treated as comparable measurements.
72. As a privacy reviewer, I want coarse travel origins used only for proximity calculations, so that location data is not exposed unnecessarily.
73. As a privacy reviewer, I want role-scoped evidence and contacts, so that the shared assessment does not broaden sensitive-data access.
74. As a keyboard user, I want portfolio, filters, details, shortlist, and pagination controls in logical focus order, so that I can complete the workflow without a pointer.
75. As a screen-reader user, I want every card named by rank, title, and registry identifier, so that list navigation is meaningful.
76. As a screen-reader user, I want result-count and filter changes announced politely, so that dynamic updates are understandable.
77. As a color-vision-deficient user, I want every state communicated by text and structure as well as color, so that meaning is never color-dependent.
78. As a low-vision user, I want readable contrast and zoom behavior, so that clinical evidence remains legible.
79. As a user of a right-to-left language, I want hierarchy and distance information to remain correct, so that localization does not alter meaning.
80. As a user, I want localized plain-language explanations paired with immutable source text, so that translation does not replace protocol evidence.

## Implementation Decisions

### Intended use and terminology

- The product identifies oncology Trial Candidates for clinician-assisted
  screening. It does not predict actual enrollment, confirm eligibility,
  recommend treatment, or perform Enrollment Verification.
- The canonical user-facing concepts are Clinical Relevance Rationale,
  Screening Outlook, and Recruiting Site Proximity. New canonical results do
  not expose a match score, eligibility score, enrollment percentage, or
  universally best-trial label.
- One canonical Trial Candidate Assessment is the clinical source of truth for
  every authorized audience and export.

### Evidence and source authority

- Every assessment is bound to an immutable Patient Snapshot, admitted
  ClinicalTrials.gov Registry Version, retrieval coverage, payload digests, and
  versioned policies.
- Verified, non-contradicted patient evidence permitted for trial screening may
  establish Clinical Relevance or a deterministic Criterion Finding.
  A Resolved Primary Disease or Resolved Molecular Finding may establish only
  preliminary Clinical Relevance. Either authority forces Possible
  fit—confirmation needed and cannot establish a deterministic Criterion
  Finding, Verified Conflict, or Strong apparent fit.
- Free-form model evidence and model-generated Criterion Findings are
  automatic-unconfirmed. They may identify questions for review but have no
  effect on Screening Outlook, Candidate Ranking, or the Review Portfolio until
  clinician confirmation is incorporated into a new assessment. Governed,
  source-linked structured disease and molecular resolution is the narrow
  preliminary-relevance exception above.
- Unknown, unavailable, stale, contradicted, prohibited, or insufficiently
  precise evidence never becomes positive support, except that a Resolved
  Primary Disease may retain candidates for confirmation without supporting a
  criterion or favorable Screening Outlook.
- Exact registry criteria and raw source text remain immutable. Plain-language
  explanations and translations are derivatives with source and version
  lineage.

### Trial Candidate generation and relevance

- ClinicalTrials.gov is the only operational registry required by this
  specification. Retrieval remains broad-first, paginated, failure-accounted,
  deterministic, and source-lineage preserving.
- Interventional, cancer-directed treatment studies may become Trial
  Candidates. Supportive, procedural, diagnostic, observational, and unclear
  studies remain accounted for but do not enter the ranked candidate set.
- Exact disease or subtype evidence qualifies directly. A basket trial may
  qualify through verified or resolved biomarker, mutation, or exact-variant
  overlap. Resolved evidence remains visibly confirmation-required.
  Broad oncology terminology alone is insufficient.
- The Clinical Relevance Rationale lists every factor that affected retention,
  cites patient and registry evidence, and distinguishes exact, broader,
  narrower, ambiguous, and unmapped terminology relationships.
- Discovery coverage, excluded records, deferred records, source failures, and
  declared limits remain visible in assessment-level accounting.

### Screening Outlook

- Screening Outlook has exactly three ordered states:
  **Strong apparent fit**, **Possible fit—confirmation needed**, and
  **Known conflict**.
- **Known conflict** requires at least one governed, deterministic Verified
  Conflict: a material inclusion criterion verified not met, or a material
  exclusion criterion verified met. Unconfirmed model output cannot produce
  this state.
- **Strong apparent fit** requires no Verified Conflict, complete parsing of
  the applicable material criteria, verified favorable findings for all
  assessable material criteria, and no material unknown, contradiction, or
  unconfirmed finding.
- **Possible fit—confirmation needed** applies to every clinically relevant
  candidate without a Verified Conflict that does not satisfy Strong apparent
  fit. It names each material unknown and the evidence needed to resolve it.
- A criterion is material only when the source protocol makes it capable of
  changing screening disposition. Materiality, criterion parsing, comparison
  rules, evidence-age limits, and supported value types are versioned and
  clinically governed. Unsupported compound logic forces unknown rather than
  being simplified.
- Screening Outlook persists reasons, applicable Criterion Findings, coverage,
  policy version, and evidence references. It is never converted into a public
  numeric probability.

### Recruiting Site Proximity

- Candidate sites are derived from site-level ClinicalTrials.gov location
  records whose normalized state is recruiting. Trial-level recruitment status
  cannot substitute for a site-level state.
- Distance is the Haversine straight-line distance from the Patient Snapshot's
  coarse travel origin to source coordinates. The result persists kilometers,
  input precision, calculation-policy version, and source evidence; the UI may
  localize display units.
- The nearest site is selected only among registry-listed recruiting sites with
  usable coordinates. Patient maximum travel distance is an explanatory
  feasibility preference, not a clinical exclusion.
- Registry freshness uses the existing source policy: current through 7 days,
  aging from more than 7 through 30 days, stale after 30 days, and unavailable
  when the source update cannot be determined.
- A stale, unavailable, contradictory, or coordinate-free record cannot be
  presented as a definitive nearest recruiting site. The candidate instead
  explains the limitation and lists source locations without a calculated
  proximity claim.
- Remote participation is presented separately and only when supported by
  registry evidence. Polaris never labels a site available or confirms an open
  slot.

### Candidate Ranking and Review Portfolio

- Ranking is deterministic and lexicographic. The ordered policy is:
  minimum Clinical Relevance gate; exact phenotype and verified molecular
  relevance; Screening Outlook; nearest usable recruiting-site distance;
  travel-preference alignment; registry freshness; stable Trial Cluster,
  source, and registry identifiers.
- Candidates with Known conflict are retained for audit and complete-list
  access but are segregated below viable candidates and cannot enter the Review
  Portfolio.
- Missing site distance sorts after known feasible distance within the same
  clinical state but never changes Screening Outlook.
- The Review Portfolio contains at most six viable candidates. After canonical
  ordering, deterministic selection preserves meaningful alternatives across
  phase, modality, mechanism, and feasible country. Diversity cannot override
  a Verified Conflict or the clinical-relevance gate.
- Every candidate persists canonical rank, portfolio status, and plain-language
  ordering reasons. Internal discovery values may remain in clinician or audit
  data but are not public scores.
- Filters never rerank candidates. Server filtering occurs across the complete
  retained set before stable cursor pagination.

### Canonical contract, lifecycle, and transition

- The next assessment contract adds structured Clinical Relevance Rationale,
  Screening Outlook, Recruiting Site Proximity, ranking-reason, and portfolio
  fields while retaining exact evidence and registry lineage.
- Assessment creation, source storage, normalized candidate indexes, and
  publication remain atomic and idempotent. A new result becomes visible only
  after the immutable package and browse indexes agree.
- Material Patient Snapshot, registry protocol, site recruitment, evidence,
  criterion, terminology, ranking, portfolio, model, prompt, or schema changes
  create a new version or mark an assessment stale; they never mutate history.
- Legacy score-first and earlier canonical results remain immutable Legacy
  Assessments with their original labels and scores. New fields are never
  synthesized for them, and cross-policy score or rank comparisons are blocked.
- Reassessment produces a successor linked to its predecessor. The last valid
  result remains visible during processing and failures.

### Shared results experience

- The page leads with Patient Snapshot context and coverage status, then the
  Review Portfolio, followed by the complete retained candidate set.
- Each candidate card answers, in order: **Why it may fit**, **Screening
  outlook**, and **Nearest recruiting site**. Verified Conflicts and material
  unknowns remain visible without expansion.
- Exact inclusion and exclusion Criterion Findings, evidence provenance,
  alternate sites, interventions, sponsor, source metadata, and longer study
  descriptions use progressive disclosure. Essential safety meaning never
  requires a modal.
- Desktop may use a side panel for long details; mobile uses a full-screen
  detail view. Both preserve list position and shortlist state.
- Search and filters cover title or registry identifier, Screening Outlook,
  site distance, recruiting status, country, phase, freshness, and criterion
  state. Result counts and active filters are accessible and shareable.
- Patients, caregivers, clinicians, and support staff receive identical
  assessment identity, canonical order, Screening Outlook, and registry facts.
  Role permissions control mutation actions, contacts, sensitive evidence, and
  audit depth only.
- Print, PDF, CSV, JSON, copied shortlist, and email-safe discussion packets
  preserve canonical rank, all three answers, uncertainty, source freshness,
  snapshot identity, and the Enrollment Verification boundary.
- The interface is keyboard operable, screen-reader structured, text-not-color
  dependent, usable at 320 px and high zoom, reduced-motion safe, localizable,
  and correct in right-to-left layouts.

### Release boundary

- Implementation begins behind a version-specific feature boundary. Existing
  production behavior remains the rollback path until the new contract passes
  engineering qualification and independently approved clinical gates.
- Shadow assessments have no influence on user-visible ordering or actions.
  Production influence requires attributable approvals bound to exact source,
  contract, terminology, evidence, criterion, ranking, portfolio, presentation,
  and validation versions.
- Engagement, shortlist, click, export, and site-link activity are product
  signals only. They cannot establish clinical correctness or train future
  ranking without separate consent and governance.

## Testing Decisions

- Tests assert externally observable behavior through one logical Patient
  Snapshot → published Trial Candidate Assessment → shared results experience
  seam. Existing job-to-assessment and assessment-to-presentation seams compose
  this boundary; no new lower-level production seam is required.
- Fixed Patient Snapshot and ClinicalTrials.gov fixture corpora verify candidate
  retention, evidence provenance, all Screening Outlook states, Ranking,
  Review Portfolio membership, Recruiting Site Proximity, source accounting,
  presentation, and export in one deterministic flow.
- Tests compare complete semantic output rather than private helper calls or
  incidental numeric weights. Identical inputs and policy versions must replay
  to identical ordering, reasons, proximity, and package digests.
- Focused assessment fixtures cover exact disease and subtype cases, verified
  molecular basket trials, broad-term false positives, pediatric and adult
  boundaries, treatment history, material inclusion and exclusion criteria,
  compound criteria, conflicting evidence, missing evidence, stale evidence,
  and automatic-unconfirmed findings.
- Screening Outlook tests prove that unknowns never become support,
  unconfirmed findings never create Strong apparent fit or Known conflict,
  exclusion findings retain their clinical meaning, and incomplete parsing
  fails to Possible fit—confirmation needed.
- Site fixtures cover multiple recruiting locations, equidistant sites,
  approximate origins, missing coordinates, non-recruiting local sites, remote
  participation, maximum travel preferences, stale source records, conflicting
  site states, non-US locations, unit localization, and deterministic ties.
- Ranking tests assert the lexicographic policy and invariants, not a single
  aggregate score. A closer site cannot overcome Known conflict or weaker
  clinical relevance; registry freshness cannot overcome Screening Outlook.
- Portfolio tests prove the six-candidate limit, deterministic diversity,
  exclusion of Known conflict, retention of all non-featured candidates, and
  stable results across replay and pagination.
- Presentation conformance tests assert identical assessment identity,
  Screening Outlook, rank, and site facts across patient, caregiver, clinician,
  support, print, PDF, CSV, JSON, and shortlist surfaces while verifying the
  permission matrix for sensitive evidence and actions.
- Lifecycle tests cover atomic publication, retries, partial source failure,
  reassessment, stale state, failed reassessment, rollback, immutable Legacy
  Assessments, and prohibited cross-version comparisons.
- Accessibility tests cover headings and list semantics, accessible candidate
  names, focus order, expansion state, live result-count announcements,
  non-color state cues, zoom, small viewports, reduced motion, and localized
  right-to-left rendering. Representative assistive-technology and device
  checks remain human acceptance gates.
- Clinical validation uses a frozen intended-use contract and locked,
  clinician-adjudicated oncology cases. It reports discovery recall, false
  exclusion, false reassurance, Screening Outlook agreement, ranking and
  portfolio measures, site-distance correctness, abstention, source freshness,
  subgroup performance with uncertainty, and clinician usefulness separately.
- Prospective shadow evaluation verifies real source health, drift, latency,
  abstention, incident handling, subgroup behavior, and workflow burden before
  any new assessment influences users. Acceptance thresholds and adjudicator
  composition require attributable clinical-governance approval.
- Prior art is the existing discovery, discovery-fit, patient-evidence,
  eligibility, job-to-assessment, persistence, criterion-review,
  assessment-to-presentation, view, and legacy-adaptation test suites.

## Out of Scope

- Predicting actual enrollment or showing an enrollment probability.
- Confirming protocol eligibility or performing Enrollment Verification.
- Confirming site capacity, contacting a site, scheduling screening, consenting,
  randomizing, or enrolling a patient.
- Recommending a treatment or predicting treatment benefit, toxicity, safety,
  or outcomes.
- Clinical-trial discovery outside oncology.
- Adding a production registry beyond ClinicalTrials.gov.
- Estimating route travel time, travel cost, lodging, visas, or appointment
  availability; this version uses straight-line proximity.
- Automatically converting clinician feedback, user behavior, or outreach
  outcomes into benchmark truth or training data.
- Rescoring or rewriting Legacy Assessments.
- Production deployment, public activation, or representing local engineering
  qualification as independent clinical, legal, or operational approval.

## Further Notes

- The specification deliberately replaces “enrollment likelihood” with
  Screening Outlook because medical-condition alignment cannot predict site
  capacity, investigator judgment, patient choice, or completion of screening.
- The three answers remain separate even though they contribute to canonical
  ordering. This prevents geographic convenience from being interpreted as
  clinical compatibility and prevents clinical relevance from implying local
  availability.
- The existing immutable package, governed Patient Snapshot, ClinicalTrials.gov
  adapter, candidate browse service, presentation conformance boundary, and
  Legacy Assessment adapter are the preferred implementation foundations.
- Existing research on oncology terminology, registry coverage, and trial
  matching validation remains relevant background. Clinical thresholds and
  release approval must be attributable to qualified humans and exact policy
  versions.
