# Product Design Specification: Oncology Trial Candidate Assessment

Status: ready-for-agent

Superseded for future product decisions by
[Oncology Trial Candidate Ranking and Experience](../oncology-trial-candidate-ranking-experience/map.md).

Source map: [Oncology Trial Candidate Assessment](map.md)

Clinical activation: blocked until the clinical-governance, benchmark,
prototype, validation, and release-gate decisions named in this specification
are resolved and approved.

## Problem Statement

Patients and care teams need help identifying oncology trials that deserve
qualified review, but Polaris currently presents a score-first result set that
can be mistaken for a measure of suitability or eligibility. The current
workflow searches one registry through a capped query plan, uses model and
heuristic signals to produce one numeric ordering, and presents different
amounts of clinical evidence to patient, managed-patient, and support users.
Patient-facing filters operate only after a top-result limit, detail pages can
show less evidence than summary cards, therapy categories are inferred from
prose, and registry freshness is not part of completed-job reuse.

This creates several patient-facing risks. A relevant trial can disappear
because of query order or a hidden cap. Missing information can be visually
overshadowed by a high score. A globally recruiting record can look locally
actionable without a current recruiting site. A registry-provided contact can
look verified when its reachability is unknown. Different authorized users can
make decisions from materially different evidence. Historical results can
also be compared as though their algorithms and source records were current.

Polaris must instead help users review a transparent portfolio of Trial
Candidates. It must maximize discovery recall safely, distinguish facts from
derived annotations, express every protocol relationship as a Criterion
Finding, use clinically governed Review Tiers rather than a score presented as
probability, preserve uncertainty, and make the same canonical assessment
available to every authorized audience. It must remain a screening and
discussion aid: only the responsible trial site and qualified care team can
perform Enrollment Verification.

## Solution

Polaris will produce a versioned Trial Candidate Assessment package for a
specific Patient Snapshot and a set of immutable Registry Versions. Discovery
will operate as a governed federation of authoritative registry-source
snapshots. Each source will expose its coverage, freshness, failures, and field
capabilities; cross-registered records will be clustered without flattening or
overwriting conflicting source assertions.

The workflow will separate five concerns:

1. Recall-first discovery creates an auditable candidate pool and Coverage
   Manifest without allowing query order, pagination, missing biomarkers, or
   source outages to silently erase relevant trials.
2. Deterministic checks identify only evidence-backed Verified Conflicts.
   Every other protocol relationship becomes a met, not-met, or unknown
   Criterion Finding with patient and registry evidence references.
3. Model-assisted assessment can structure text and explain evidence, but it
   cannot confirm eligibility, turn missing evidence into support, or bypass
   schema and provenance validation.
4. Clinically governed Review Tiers determine review priority. Transparent
   feasibility and preference factors order candidates within a tier, and a
   Review Portfolio preserves meaningful alternatives without promoting a
   candidate above a Verified Conflict.
5. An evidence-first interface presents the Review Portfolio before a
   filterable, paginated all-candidates view. Patient summaries lead to safe
   next steps, while expandable clinical details preserve exact criteria,
   source facts, evidence, uncertainty, freshness, and versions.

The same canonical assessment will drive patient, caregiver, managed-patient,
clinician, support, detail, mobile, print, and export experiences. Roles may
change explanation depth and permitted actions, but never the underlying
clinical evidence, Review Tier, exclusions, or candidate ordering policy.
Authorized clinicians may append a Review Disposition without modifying the
immutable machine assessment. Legacy Assessments remain visible under their
original method and cannot be compared directly with materially different
versions.

## User Stories

### Patients and caregivers

1. As a patient, I want Polaris to call each result a Trial Candidate, so that I do not mistake it for confirmed eligibility.

2. As a patient, I want every assessment tied to the facts used about me, so that I can understand whether the result still reflects my situation.

3. As a patient, I want to see when important medical information is missing, so that I know what to discuss or obtain next.

4. As a patient, I want unknown evidence to remain unknown, so that missing records do not create false reassurance.

5. As a patient, I want Verified Conflicts shown before positive signals, so that serious incompatibilities are not buried.

6. As a patient, I want results grouped into understandable Review Tiers, so that I know what deserves attention without interpreting a score as a probability.

7. As a patient, I want to know why a candidate is in its Review Tier, so that the ordering is transparent.

8. As a patient, I want to see a concise Review Portfolio first, so that I can focus on meaningful options without being overwhelmed.

9. As a patient, I want access to every retained candidate after the portfolio, so that a hidden result limit does not control my choices.

10. As a patient, I want filters applied before pagination, so that relevant candidates outside an initial page remain discoverable.

11. As a patient, I want to see which registries were searched and which failed, so that I understand the search's actual coverage.

12. As a patient, I want source and update dates shown for each trial, so that I can recognize stale information.

13. As a patient, I want overall recruitment status distinguished from local site availability, so that a global status does not imply a nearby opening.

14. As a patient, I want structured recruiting sites shown individually, so that I can evaluate realistic participation locations.

15. As a patient, I want travel distance and burden explained with their data precision, so that an approximate location is not presented as an exact journey.

16. As a patient, I want remote participation labeled yes, no, or unknown, so that the absence of a field is not interpreted as remote access.

17. As a patient, I want published contacts labeled as registry-provided, so that I do not assume they were recently verified.

18. As a patient, I want contact-check dates shown separately from registry dates, so that I understand what was actually checked.

19. As a patient, I want to state travel, modality, trial-phase, visit-burden, randomization, placebo, and treatment-goal preferences, so that feasible options appear first within a safe Review Tier.

20. As a patient, I want preferences to affect feasibility rather than clinical eligibility, so that a preference does not become a hidden medical exclusion.

21. As a patient, I want candidate alternatives across mechanisms, phases, interventions, and locations, so that near-duplicate records do not dominate the first screen.

22. As a patient, I want combined or multi-mechanism interventions to retain all relevant tags, so that a trial is not forced into one misleading therapy bucket.

23. As a patient, I want localized explanations beside exact source criteria, so that translation does not replace the authoritative wording.

24. As a patient, I want evidence references to open the relevant patient fact and registry criterion, so that I can inspect the basis of a claim.

25. As a patient, I want contradictions between my records surfaced, so that Polaris does not silently pick the most convenient fact.

26. As a patient, I want a discussion packet listing questions and records to gather, so that I can prepare for a clinician conversation.

27. As a patient, I want the discussion packet to include plausible sites and contact freshness, so that next steps are practical and qualified.

28. As a patient, I want Polaris to state that it cannot enroll me or confirm availability, so that I understand the boundary of the service.

29. As a patient, I want stale assessments clearly separated from current ones, so that old information does not guide a new decision.

30. As a patient, I want reassessment prompted when my clinical evidence or a protocol changes materially, so that the result can be refreshed.

31. As a patient, I want historical reports preserved under their original method, so that their audit history is not rewritten.

32. As a patient, I want cross-version comparison blocked or qualified, so that unlike ranking methods are not presented as comparable measurements.

33. As a patient, I want the same clinical facts visible to my authorized caregiver, so that we can discuss one shared assessment.

34. As a caregiver, I want permissions to control actions without changing evidence, so that access boundaries do not create conflicting clinical stories.

35. As a mobile patient, I want the full preference and filtering workflow available, so that mobile use does not silently reduce my options.

36. As a patient using assistive technology, I want Review Tiers, conflicts, unknowns, progress, filters, and expanded evidence announced semantically, so that I can navigate without relying on color or position.

37. As a patient, I want printed and exported reports to preserve safety notices, Criterion Findings, provenance, freshness, and unknowns, so that shared copies do not lose critical context.

38. As a patient, I want an empty unknowns list described as “none recorded,” so that it is not mistaken for confirmed eligibility.

39. As a patient, I want source failures and partial assessments to remain visible, so that a technically incomplete run does not appear comprehensive.

40. As a patient, I want a deterministic result for the same snapshot, registry versions, and policy versions, so that unexplained reordering does not undermine trust.

### Clinicians and support professionals

41. As a clinician, I want every Criterion Finding linked to exact patient and protocol evidence, so that I can independently review the basis of the assessment.

42. As a clinician, I want inclusion and exclusion criteria decomposed without losing compound logic, so that a simplified checklist does not misstate the protocol.

43. As a clinician, I want model-derived findings labeled with extraction method and version, so that I can distinguish source facts from interpretation.

44. As a clinician, I want truncation, parse failures, and model disagreement to produce unknown findings, so that technical failure cannot create a positive conclusion.

45. As a clinician, I want deterministic Verified Conflicts restricted to governed rules and verified patient evidence, so that an uncertain model judgment cannot exclude a valuable trial.

46. As a clinician, I want Review Tier policy and factor explanations visible, so that I can challenge an ordering without reverse-engineering a score.

47. As a clinician, I want the exact registry payload version and terminology versions recorded, so that the assessment can be reproduced.

48. As a clinician, I want conflicting cross-registry records preserved side by side, so that source disagreement remains reviewable.

49. As a clinician, I want source-specific site status distinguished from trial-level status, so that I can assess local actionability.

50. As a clinician, I want biomarker requirements to retain specimen, method, threshold, polarity, and criterion scope when available, so that a gene-name overlap is not treated as sufficient.

51. As a clinician, I want intervention identity, modality, mechanism, and target represented separately, so that the Review Portfolio reflects real clinical distinctions.

52. As a clinician, I want to append a Review Disposition and rationale, so that my interpretation is auditable without rewriting the original assessment.

53. As a clinician, I want corrections linked to the source fact they challenge, so that later reviewers can understand the disagreement.

54. As a clinician, I want review history to record actor, time, role, and assessment version, so that clinical workflow actions are accountable.

55. As a clinician, I want operational feedback separated from benchmark adjudication, so that convenience feedback does not become ground truth.

56. As a clinician, I want model-training consent separate from review activity, so that clinical work is not silently repurposed.

57. As a clinician, I want an assessment to abstain when the evidence contract is not satisfied, so that uncertainty triggers review instead of inference.

58. As a clinician, I want to see all excluded and unresolved records with reasons, so that I can audit false exclusions and discovery gaps.

59. As a clinician, I want candidate-generation coverage statistics, so that I can distinguish a narrow search from a clinically empty landscape.

60. As a clinician, I want a safe discussion packet rather than an enrollment recommendation, so that downstream actions preserve professional review.

61. As a support professional, I want the same canonical assessment shown on patient and support surfaces, so that I do not counsel from a reduced evidence set.

62. As a support professional, I want view-only access to hide mutation actions while preserving evidence, so that permissions are enforced without information drift.

63. As a support manager, I want assessment controls governed by policy rather than an arbitrary result count, so that depth choices cannot silently change clinical coverage.

64. As a support professional, I want detail navigation and safe export actions equivalent to patient-facing tools, so that I can assist without constructing a parallel workflow.

65. As a support professional, I want accessible job progress and error states, so that asynchronous work is understandable to every user.

66. As a trial-navigation professional, I want contact status and check history separated from recruitment status, so that outreach preparation reflects current evidence.

### Clinical governance, privacy, and operations

67. As a clinical governance owner, I want explicit authority for Verified Conflict and Review Tier policies, so that safety-critical rules cannot change through ordinary code edits.

68. As a clinical governance owner, I want every policy version recorded on each assessment, so that output meaning remains reconstructable.

69. As a clinical governance owner, I want proposed policy changes evaluated against the adjudicated benchmark, so that changes are evidence-backed.

70. As a clinical governance owner, I want false exclusions and false reassurance treated as distinct error classes, so that aggregate accuracy cannot hide clinical harm.

71. As a clinical governance owner, I want subgroup performance reported across approved demographic, disease, stage, site, and data-source cohorts, so that uneven behavior is visible.

72. As a clinical governance owner, I want adjudicator disagreement retained and resolved under a documented protocol, so that benchmark labels do not imply false certainty.

73. As a product owner, I want Review Tier and UI changes shadow-evaluated before replacement, so that user-facing risk is measured before activation.

74. As a product owner, I want clinician usefulness and workflow burden measured alongside technical ranking metrics, so that a statistically improved system is also usable.

75. As a privacy owner, I want benchmark cases de-identified and purpose-limited, so that evaluation does not expand patient-data use silently.

76. As a privacy owner, I want patient-evidence references audience-scoped, so that an authorized assessment does not expose unauthorized source material.

77. As a privacy owner, I want contact data used only for the approved navigation purpose, so that registry contacts are not repurposed for marketing.

78. As a source-governance owner, I want every registry pass a documented admission review, so that public access is not mistaken for production-use permission.

79. As a source-governance owner, I want source licensing, storage, attribution, rate limits, and termination behavior recorded, so that adapters remain compliant.

80. As an operations owner, I want source outages produce explicit partial-coverage states, so that successful sources do not mask a failed global search.

81. As an operations owner, I want independent freshness monitors for source retrieval, registry publication, status verification, and contact checks, so that one timestamp does not imply every fact is current.

82. As an operations owner, I want quality incidents linked to affected assessment versions and patients, so that remediation and reassessment are targeted.

83. As an operations owner, I want rollback criteria defined before release, so that unsafe behavior can be disabled promptly.

84. As an auditor, I want immutable source snapshots, assessment manifests, and human dispositions, so that every displayed claim can be reconstructed.

85. As an auditor, I want model, prompt, schema, terminology, source-adapter, and ranking-policy versions recorded, so that lineage is complete.

86. As an auditor, I want Legacy Assessments preserved without silent migration, so that historical evidence remains authentic.

### Engineering and quality

87. As an engineer, I want one canonical Trial Candidate Assessment contract, so that all audiences consume the same clinical truth.

88. As an engineer, I want registry records stored independently from trial clusters, so that deduplication does not erase source conflicts.

89. As an engineer, I want explicit field-status values for structured, mapped, derived, unavailable, withheld, and not-applicable data, so that empty values retain their meaning.

90. As an engineer, I want NCIt mappings versioned and evidence-linked, so that terminology updates do not silently change old assessments.

91. As an engineer, I want source and derived assertions stored separately, so that a model annotation cannot overwrite registry data.

92. As an engineer, I want query plans and pagination recorded in the Coverage Manifest, so that discovery can be reproduced and audited.

93. As an engineer, I want no result cap applied before coverage accounting and user filters, so that performance controls cannot silently become clinical policy.

94. As an engineer, I want deterministic final tie-breaking, so that identical inputs produce stable ordering.

95. As an engineer, I want model output accepted only after schema, criterion, and evidence-reference validation, so that malformed batches fail closed.

96. As an engineer, I want assessment work resumable without reusing stale Registry Versions, so that queue recovery preserves correctness.

97. As an engineer, I want cached results keyed by Patient Snapshot and every assessment-policy and Registry Version input, so that incompatible runs are never mixed.

98. As an engineer, I want a reusable canonical fixture for every presentation surface, so that parity can be tested without duplicating clinical logic.

99. As a quality engineer, I want the job-to-assessment seam tested as external behavior, so that implementation refactors do not weaken the clinical contract.

100. As a quality engineer, I want the assessment-to-presentation seam tested across roles and formats, so that evidence cannot disappear in one view.

101. As a quality engineer, I want representative duplicate, basket, pediatric, ambiguous-location, multilingual, stale-source, and outage cases, so that known edge cases remain covered.

102. As a quality engineer, I want benchmark evaluation separate from unit-test success, so that green CI is not mistaken for clinical validation.

103. As a release engineer, I want the redesigned workflow behind explicit non-production and shadow gates, so that incomplete policy cannot reach users.

104. As a release engineer, I want production activation require recorded human approvals, so that deployment mechanics cannot bypass clinical governance.

## Implementation Decisions

### Intended use and safety boundary

- The feature remains oncology-specific clinical decision support for
  clinician-assisted screening. It does not confirm eligibility, select
  treatment, predict trial benefit, guarantee availability, or enroll a
  patient.
- All user-facing and exported results use the domain terms Trial Candidate,
  Trial Candidate Assessment, Criterion Finding, Verified Conflict, Review
  Tier, Candidate Ranking, Review Portfolio, Review Disposition, Registry
  Version, Legacy Assessment, and Enrollment Verification as defined in the
  repository glossary.
- “Most suitable,” “best trial,” “eligible,” “match probability,” and similar
  conclusions are prohibited unless they explicitly describe a statement made
  by an external responsible trial site after Enrollment Verification.
- An empty set of unknown findings means only that none were recorded; it is
  never evidence of eligibility.
- The next schema may be implemented and tested behind non-production gates,
  but user-facing activation remains blocked by the unresolved clinical and
  external release gates.

### Canonical domain and persistence model

- A Patient Snapshot is an immutable, time-bounded set of patient facts and
  explicit preferences. Every fact records source, author or reporter type,
  verification state, observed/effective time, precision, freshness, and any
  contradiction links.
- Registry data is represented as immutable Registry Record snapshots keyed by
  registry and primary identifier. Raw fields, source language, source codes,
  timestamps, payload digest, adapter version, retrieval query, and source
  capability metadata are preserved.
- Cross-registered records are grouped into a Trial Cluster through explicit
  identifier edges first. Probabilistic duplicate suggestions remain
  reviewable and never silently merge source records.
- A Trial Candidate references its Trial Cluster and the exact Registry Record
  snapshots evaluated. Conflicting registry assertions remain parallel facts.
- A Trial Candidate Assessment contains the Patient Snapshot identifier,
  source snapshots, Coverage Manifest, Criterion Findings, Verified Conflicts,
  derived annotations, Review Tier, within-tier factors, portfolio membership,
  missing-information tasks, versions, and audit timestamps.
- Every Criterion Finding records the exact criterion, its inclusion/exclusion
  scope, `met | not_met | unknown`, patient evidence references, registry
  evidence references, missing information, derivation method, and applicable
  versions.
- A Verified Conflict is allowed only when a governed deterministic rule can
  join a protocol fact to sufficiently verified current patient evidence.
  Ambiguous, contradictory, imprecise, stale, or absent evidence produces
  `unknown`.
- Review Dispositions are append-only records with actor, role, time,
  assessment version, disposition, rationale, referenced findings, and any
  correction proposal. They never overwrite machine output.
- Legacy Assessments retain their original data and method versions. The new
  read model labels them as legacy and prevents unqualified cross-version
  comparison.

### Registry federation and coverage

- Global discovery is a federation of governed source adapters, not a single
  flattened global feed.
- ClinicalTrials.gov remains the initial operational base because it has an
  official structured API and rich site/contact fields. Its coverage is never
  described as globally complete.
- CTIS and ISRCTN are the first direct-adapter candidates after their
  automation, licensing, attribution, storage, and commercial-use constraints
  pass the source-admission gate. EU legacy records remain available for
  lineage and historical completeness.
- WHO ICTRP defines the global coverage universe and can support authorized
  coverage audits and cross-registration research. Its currently published
  access terms are not treated as production authorization for persistent
  commercial ingestion.
- Every production source requires an approved record of ownership,
  jurisdiction, scope, supported access, schema/version behavior, update
  semantics, rate limits, availability, attribution, storage, redistribution,
  commercial-use rights, contact restrictions, and termination behavior.
- A Coverage Manifest records sources intended, sources queried, source
  versions/times, queries, pages, counts, failures, unavailable capabilities,
  deduplication totals, exclusions, retained candidates, and completion state.
- Partial source success is a partial-coverage result. It cannot be presented
  as a successful global search.
- No source-specific freshness assumption applies to another source. Source
  adapters expose separate retrieval, dataset-processing, posted-update,
  record-verification, site-status, and contact-check timestamps when
  available.

### Oncology terminology and structured annotations

- NCIt is the canonical oncology terminology. Raw registry strings and any
  source-supplied MeSH, SNOMED CT, ICD-O, HGNC, HGVS, LOINC, or other codes are
  preserved rather than replaced.
- Each mapping records terminology version, original assertion, mapping
  method, relation (`exact | broader | narrower | related | unmapped`),
  evidence, and review state.
- Source facts and semantic annotations are separate assertions. Lower
  authority annotations never overwrite higher authority source facts.
- NCI CTRP/CTS enrichment is accepted when present and clearly attributed. Its
  limited corpus means absence is never negative evidence.
- MeSH-derived terms support recall and browsing; they do not prove exact
  oncology phenotype or protocol intent.
- Disease is represented through separate facets for primary disease,
  anatomic site, histology, stage, grade, and molecular phenotype.
- Biomarkers are represented as criterion-bound requirements, including
  required/forbidden state and, when stated, gene, variant, specimen, method,
  comparator, threshold, unit, polarity, and criterion scope. Omitted details
  remain unknown.
- Registry intervention/arm topology is preserved. Intervention identity,
  modality, mechanism, and target are separate, multi-valued annotations.
  “Targeted,” “immunotherapy,” and “cell therapy” are exploration tags, not
  exclusive ranking buckets.
- Phase remains an array in the source vocabulary. Combined phase, `NA`, and
  missing are distinct.
- Sites remain individual source records with site-specific status and contact
  relationships. Registry coordinates retain their source precision and are
  not treated as facility-entrance coordinates.
- Remote participation is `yes | no | unknown` and evidence-bound, with scope
  for consent, screening, treatment, monitoring, and follow-up. Default is
  unknown.
- Published contacts retain registry provenance. Reachability is a separate,
  auditable fact and cannot be inferred from a record update date.
- Every cross-registry field exposes one of `source_structured`,
  `terminology_mapped`, `text_derived`, `unavailable`, `withheld`, or
  `not_applicable`; empty is not a universal state.

### Patient Snapshot and preferences

- The snapshot contract accepts only patient data authorized for this purpose
  and records whether it is clinician-verified, source-derived,
  patient-reported, caregiver-reported, or inferred.
- Missing medication reconciliation, organ function, performance status,
  pregnancy status, treatment timing, washout periods, prior therapy,
  measurable disease, CNS involvement, lab thresholds, or other common trial
  facts remain explicit gaps unless the approved evidence contract supplies
  them.
- Patient preferences include travel radius, remote participation, phase,
  intervention modality, visit/treatment burden, randomization/placebo
  tolerance, and treatment goals. They are explicit and time-bounded.
- Preferences can filter a user-controlled view or order candidates within a
  Review Tier. They cannot create a clinical Verified Conflict or elevate a
  candidate above a safer tier.
- Protected or proxy attributes cannot become hidden ranking penalties.
  Subgroup attributes may be used for evaluation and governed fairness checks,
  not unapproved clinical prioritization.

### Recall-first Trial Candidate generation

- Discovery starts with broad disease and subtype lanes guaranteed to run
  before optional mutation, biomarker, stage, treatment, therapy, and keyword
  expansions can consume resource budgets.
- Query planning is deterministic for the same snapshot, source capability,
  and policy version. It records every emitted, skipped, failed, and truncated
  query lane.
- Pagination continues until the source is exhausted or an approved,
  externally visible safety/resource policy stops it. A stop is recorded in
  the Coverage Manifest and never described as full coverage.
- Basket trials are retained when their asserted disease or biomarker scope is
  relevant. Broad oncology terms cannot outrank exact phenotype evidence by
  themselves.
- Source language and normalized terminology both participate in recall. A
  failed normalization cannot delete the raw-source candidate.
- Initial retrieval excludes only records outside the governed product scope,
  such as known non-interventional or known non-treatment records when the
  approved policy requires treatment trials. Every exclusion carries a reason
  and remains auditable.
- Deterministic age, sex, disease, study-purpose, study-type, and recruitment
  conflicts require both structured protocol facts and sufficiently verified
  patient/source evidence. Missing or uncertain facts remain candidates with
  unknown findings.
- Geographic mismatch and patient preferences are feasibility factors, not
  clinical exclusions.
- Performance limits operate after coverage accounting and before controlled
  downstream work. They may defer assessment, but cannot make a retained
  record invisible.

### Criterion assessment and model boundary

- Protocol criteria are decomposed into stable criterion units while retaining
  original grouping, Boolean relationships, exceptions, and source text.
- Deterministic evaluators handle structured comparisons only when units,
  reference ranges, dates, precision, and evidence authority satisfy the
  approved rule.
- Probabilistic models may extract search terms, propose terminology mappings,
  decompose text, propose Criterion Findings, summarize rationale, and identify
  information to collect. They do not perform Enrollment Verification or set a
  Verified Conflict without deterministic validation.
- Model input preserves the complete patient-evidence and criterion manifest.
  Long criteria are chunked with stable identifiers; unprocessed content is
  reported, not silently removed from the middle.
- Model output must validate against the versioned schema, allowed states,
  complete criterion set, patient evidence identifiers, registry evidence
  identifiers, and policy version. Invalid or missing items fail closed to
  unknown/manual review.
- Timeouts, partial batches, cache misses, parse failures, safety refusals,
  contradictory outputs, and model disagreement remain explicit assessment
  states. They do not fall back to a positive decision.
- Every human-readable rationale is secondary to the structured findings and
  must not introduce claims unsupported by their evidence references.

### Review Tiers and Candidate Ranking

- The primary patient-facing tiers are `Review first`, `Possible with
  questions`, and `Lower priority or conflicts`.
- Clinical relevance and Criterion Finding evidence determine tier placement
  under a versioned, clinically approved policy. A Verified Conflict prevents
  placement in a higher tier.
- A hard-excluded record is removed from the active Review Portfolio but
  remains in an auditable excluded/conflict section with its reason and
  evidence. The lower-priority section distinguishes retained candidates from
  exclusions.
- Unknowns never add positive weight. Material unknowns can lower priority or
  cause abstention according to the approved policy, while preserving the
  candidate for human review.
- Within a tier, transparent factors may include site/recruitment actionability,
  explicit preferences, travel and treatment burden, phase, and source
  freshness. These factors cannot override a Verified Conflict.
- Any internal numeric features remain diagnostic and versioned. The UI, API,
  exports, and discussion packets do not describe them as eligibility,
  confidence, probability, or universal suitability.
- The final deterministic tie-breaker is the stable Trial Cluster identifier
  after every clinically meaningful ordering factor is equal.
- Candidate Ranking is reproducible for identical Patient Snapshot, Registry
  Versions, source capabilities, terminology version, assessment schema,
  model/prompt versions, and ranking policy.

### Review Portfolio

- The Review Portfolio is selected only after safe tier assignment and
  within-tier ordering.
- Portfolio construction limits near-duplicate dominance across linked
  registry records, substantially identical arms, intervention/mechanism,
  phase, and site landscape while retaining clinically meaningful
  alternatives.
- Diversity never elevates an exclusion or weaker clinical tier above a safer
  candidate. It selects among candidates already eligible for the portfolio.
- The portfolio exposes why each candidate was included and which similar
  records were clustered or deferred.
- All retained, excluded, unresolved, deferred, and source-failed records
  remain reachable through paginated views and coverage summaries.

### Sites, feasibility, and discussion actions

- Overall trial status, country availability, and per-site recruitment status
  are separate facts.
- Feasibility calculates distance/travel only from a source whose coordinate
  precision is recorded. Approximate city/region results are labeled as such.
- Travel time and burden calculations record input location precision,
  routing source/version, calculation time, and assumptions.
- Site and contact freshness is displayed independently from protocol
  freshness. Registry-provided does not mean contacted, reachable, accepting
  referrals, or verified.
- Safe actions include opening the authoritative registry record, preparing
  questions, collecting missing evidence, sharing a discussion packet, and
  contacting a clinician. Direct site contact is enabled only if governance,
  permission, intended-use, and contact-freshness policies approve it.
- The discussion packet includes the candidate identity, Review Tier and
  reason, Criterion Findings, Verified Conflicts, unknowns, exact source
  criteria, relevant patient evidence, source/freshness manifest, feasible
  sites, contact provenance, questions, and safety boundary.

### Canonical service and API contracts

- One versioned Trial Candidate Assessment package is the read-model contract
  for every authorized surface.
- The package contains summary metadata, Patient Snapshot reference, Coverage
  Manifest, Review Portfolio, paginated candidate/exclusion collections,
  candidate assessments, site/contact facts, versions, staleness, and allowed
  role actions.
- Filtering occurs against the complete scoped candidate collection before
  pagination. Page size is a presentation concern, not a clinical coverage
  limit.
- APIs accept stable filters for Review Tier, criterion state, country/site,
  distance band, phase, intervention/modality/mechanism, recruitment status,
  freshness, preference fit, source, and legacy/current state.
- Job status reports source discovery, normalization, criteria assessment,
  tiering, portfolio construction, persistence, partial completion, and failure
  independently.
- Job reuse requires an exact compatible Patient Snapshot, search/preferences,
  source set, Registry Versions or freshness policy, terminology, schema,
  model/prompt, and ranking policy. A completed job without a valid freshness
  decision is not reusable.
- Idempotency prevents duplicate active runs for the same complete generation
  key while allowing reassessment after a material input/version change.

### Evidence-first user experience

- Every authorized audience receives the same canonical candidate set,
  findings, tiers, ordering policy, exclusions, provenance, and freshness.
  Roles change copy depth, private evidence visibility, and permitted actions.
- The first screen presents the Review Portfolio by Review Tier, not one global
  score or fixed therapy-category order.
- Each card leads with tier, why it appears, Verified Conflicts, critical
  unknowns, recruitment/site actionability, freshness, burden/preferences, and
  one safe next action.
- Expanded content shows the exact criterion, met/not-met/unknown state,
  patient evidence, registry evidence, missing information, derivation method,
  intervention/mechanism tags, sites, contacts, and versions.
- The detail view preserves at least as much evidence as the card and adds
  source snapshots, complete criteria, coverage, staleness, audit history, and
  discussion-packet actions.
- “All candidates” is a first-class paginated view. Filters operate before
  pagination, and no patient or managed-patient top-30 truncation remains.
- Structured, multi-valued intervention and mechanism filters replace
  free-text single-bucket therapy grouping.
- Support views reuse the canonical components/read model rather than a reduced
  parallel card model. Read-only support access cannot trigger assessment or
  mutate Review Dispositions.
- Mobile exposes the full safe preference/filter workflow through responsive
  disclosure. No clinically relevant control is desktop-only.
- Status, tiers, criteria, warnings, selection, progress, filters, and expanded
  evidence have semantic labels, keyboard support, focus management, and
  non-color cues. Motion respects reduced-motion preferences.
- Localized explanations never replace raw registry source text. Dates and
  structured display terms use the selected Polaris locale; source strings
  retain source language and attribution.
- Print, CSV, PDF, copy, email, and other exports preserve the safety notice,
  tier meaning, criteria, unknowns, provenance, freshness, versions, source
  links, and non-comparability of Legacy Assessments.

### Lifecycle, review, and compatibility

- An assessment is bound to the Patient Snapshot, source-snapshot digests,
  source dataset times, terminology version, assessment schema, prompt/model,
  deterministic-rule policy, ranking policy, and portfolio policy.
- A material patient-evidence change, registry payload/status/site change,
  source-set change, policy change, or expired freshness decision marks the
  assessment stale and determines whether automatic or requested reassessment
  is allowed.
- A freshly retrieved old registry record remains visibly old. Retrieval time,
  source publication/update time, status verification time, and contact-check
  time are not interchangeable.
- Historical records are not rewritten into the new schema as if regenerated.
  Legacy Assessments remain immutable, visibly labeled, and available through
  a legacy renderer or safe adapter that preserves original semantics.
- Review Dispositions remain attached to the assessment reviewed. A new
  assessment can reference prior dispositions but does not inherit them as
  current conclusions.
- Operational feedback, quality incidents, benchmark labels, and consented
  training data use separate stores/contracts and authorization paths.

### Governance and release controls

- Product counsel and the accountable regulatory owner record an intended-use
  and jurisdiction-specific applicability determination before clinical
  deployment or study activity. “Decision support” is not treated as a legal
  classification, and patient-facing output does not inherit a
  health-care-professional exemption automatically.
- Clinical governance owns the approved Patient Snapshot contract, Verified
  Conflict rules, Review Tier meanings, benchmark adjudication, acceptable
  error costs, and clinical release recommendation.
- Product owns user goals, role workflows, explanation hierarchy, and
  usefulness criteria without redefining clinical evidence.
- Privacy/security owns authorized data use, evidence visibility, contact-data
  handling, benchmark de-identification, retention, and consent boundaries.
- Source/legal governance owns adapter admission and ongoing licence/terms
  compliance.
- Engineering owns faithful implementation, versioning, reliability,
  observability, and rollback mechanics but cannot invent unresolved clinical
  values.
- Every safety-affecting configuration is versioned, reviewed, auditable, and
  evaluated against the benchmark before promotion.
- The redesigned workflow remains behind non-production and then prospective
  shadow gates. Deployment or a healthy endpoint is not clinical-validation or
  release evidence.
- Production replacement requires approved offline thresholds, shadow results,
  subgroup checks, source monitoring, usability evidence, quality-incident and
  rollback procedures, and recorded human approvals.

## Testing Decisions

### Testing philosophy

- Tests assert externally observable clinical and product behavior, not
  private helper structure, prompt wording, numeric implementation details, or
  component internals.
- The design uses the two user-approved high-level seams. Lower-level unit
  tests are added only for pure clinical rules, parsers, normalization, and
  adapters whose failure cannot be isolated clearly through the higher seam.
- Automated tests prove software conformance to the specified contract. They do
  not prove clinical validity, production readiness, registry completeness, or
  public-release safety.
- Test fixtures are synthetic or properly de-identified, purpose-limited, and
  contain no production PHI or reusable secrets.

### Seam 1: job-to-assessment

- Given a fixed Patient Snapshot, explicit preferences, recorded registry
  responses, source capabilities, and pinned policy/model versions, execute the
  public matching-job workflow and assert the persisted Trial Candidate
  Assessment package.
- Assert the Coverage Manifest, immutable source snapshots, identifier-based
  clustering, terminology annotations, Criterion Findings, Verified Conflicts,
  Review Tiers, deterministic ordering, Review Portfolio, exclusions,
  unknowns, staleness, versions, and audit lineage as one external contract.
- Exercise complete, empty, partial-source, paginated, rate-limited, timed-out,
  stale, resumed, cancelled, malformed-model, and incompatible-cache runs.
- Ensure query-plan budgets cannot prevent the mandatory broad disease lanes,
  source failures remain visible, and no candidate disappears because an
  assessment or presentation limit was reached.
- Verify hard exclusions require governed structured evidence; ambiguous age,
  sex, disease, status, purpose, biomarker, location, or missing patient facts
  produce unknown/manual review rather than false exclusion or support.
- Verify basket trials, exact subtype and variant evidence, pediatric cases,
  combined phases, multilingual source strings, duplicate registry records,
  conflicting sources, and deterministic ties.
- Verify model outputs missing any required criterion or evidence reference
  fail closed and that unprocessed/truncated criteria are reported.
- Verify assessment reuse invalidates on every material Patient Snapshot,
  search/preference, source snapshot, freshness, terminology, schema,
  model/prompt, deterministic policy, and ranking-policy change.
- Prior art is the existing trial-matcher engine, worker orchestration,
  persistence, patient-context, version-scoping, queue, and trust-policy test
  suites. Extend their highest existing public service seams instead of
  duplicating the engine behind a new test-only API.

### Seam 2: assessment-to-presentation

- Given one canonical assessment fixture, render the authorized patient,
  managed-patient, support, detail, mobile, print, CSV/PDF, copy, and discussion
  packet experiences.
- Assert the same candidate identities, Review Tiers, ordering, Criterion
  Findings, Verified Conflicts, unknowns, source coverage, provenance,
  freshness, and Legacy Assessment state across every audience.
- Assert role-specific evidence visibility and actions without allowing a role
  to receive a different clinical result set.
- Assert filters run against the complete candidate set before pagination;
  candidates beyond the first page remain reachable, and no fixed top-30 limit
  remains.
- Assert detail views never lose evidence shown by cards and exports never lose
  safety warnings, unknowns, provenance, source links, freshness, or versions.
- Assert structured multi-value categories, combined phases, per-site status,
  approximate geography, remote-participation unknowns, and contact provenance
  are represented accurately.
- Assert patient copy never calls a Trial Candidate eligible, best, confirmed,
  available, or enrollment-ready and never presents an internal value as
  probability.
- Assert keyboard, screen-reader, focus, reduced-motion, responsive, locale,
  source-language, long-text, missing-data, error, and partial-coverage
  behavior.
- Prior art is the existing trial trust UI, route/service, view-utility,
  localization, accessibility, CSV safety, report workspace, and export tests.
  Consolidate them around the canonical fixture rather than adding separate
  clinical assertions to each surface.

### Clinician-adjudicated benchmark and shadow evaluation

- A de-identified benchmark is a separate external evidence artifact governed
  by an approved protocol. At minimum it covers discovery recall, false
  exclusion, false reassurance, criterion-state agreement, Review Tier/ranking
  quality, duplicate handling, site actionability, freshness, and subgroup
  performance.
- The benchmark includes representative oncology diseases, stages,
  biomarkers, treatment histories, pediatric/adult cases, basket trials,
  incomplete records, contradictions, source gaps, geographic contexts, and
  hard negative controls.
- Multiple qualified adjudicators review cases independently; disagreements,
  consensus rules, and unresolved labels remain recorded. The default protocol
  uses two blinded independent first passes plus a documented third reviewer or
  panel for disagreement unless governance approves an alternative. Operational
  Review Dispositions do not automatically become benchmark truth.
- The intended use, source universe, patient and registry snapshots, software
  and policy versions, adjudication manual, endpoints, subgroup plan, missing
  data rules, sample-size/precision rationale, and acceptance/stopping rules
  are frozen before the locked test set is opened. Development feedback cannot
  relabel or tune that set.
- Candidate-ranking evaluation uses appropriate ranking/portfolio measures in
  addition to recall and error counts. No aggregate metric can compensate for
  breaching an approved false-exclusion or false-reassurance gate.
- Subgroup reports use clinically and ethically approved cohorts and include
  data-source shift and missingness, not only demographics.
- Prospective shadow evaluation measures concordance, overrides, time and
  workflow burden, actionability, source freshness, partial-coverage behavior,
  safety incidents, and clinician usefulness without changing patient care.
- Shadow outputs remain hidden from clinical decision-makers and cannot change
  referral, screening, enrollment, or care. Shadow evidence cannot establish
  clinical benefit, clinician behavior under use, or safety under live
  influence; those claims require a separately authorized live evaluation.
- Exact cohorts, sample sizes, confidence intervals, thresholds, and release
  rules remain blocked on the clinical-governance and validation-standard
  tickets. An implementation agent must not invent them.

### Verification gates

- Focused tests for both seams and all affected pure modules must pass.
- Repository formatting, linting, strict typechecking, the full Vitest suite,
  build, environment validation where applicable, and the canonical CI gate
  must pass before code is proposed for integration.
- Schema migrations require forward/backward compatibility tests, Legacy
  Assessment fixtures, safe backfill behavior, and proof that historical
  records are not reinterpreted.
- Source adapters require contract fixtures pinned to documented source schema
  versions, rate-limit/error tests, terms/attribution checks, and detection of
  breaking source changes.
- Shadow, deployment, and health evidence is reported separately from
  automated test results and never described as clinical or public-launch
  proof.

## Out of Scope

- Generalizing the system beyond oncology.
- Confirming eligibility or replacing trial-site screening.
- Guaranteeing recruitment, site availability, contact reachability, or
  enrollment.
- Contacting a trial site or enrolling a patient on the patient's behalf unless
  a later separately governed effort explicitly authorizes it.
- Recommending treatment, estimating benefit or harm, predicting outcomes, or
  comparing the medical value of investigational interventions.
- Using patient preferences as clinical exclusion criteria.
- Treating a numeric internal feature as eligibility probability, confidence,
  or a universally best-trial score.
- Treating registry data, terminology mappings, model extraction, or a clean
  automated test suite as clinician verification.
- Automatically converting Review Dispositions or routine feedback into
  benchmark labels or model-training data.
- Silently rewriting, rescoring, or comparing Legacy Assessments under the new
  method.
- Assuming WHO ICTRP or any other publicly searchable registry is licensed for
  persistent commercial production use without source-admission approval.
- Choosing final clinical authority holders, benchmark cohorts and thresholds,
  Review Tier cutoffs, model abstention thresholds, source rollout order beyond
  admitted candidates, production staffing, deployment timing, or public
  activation before their Wayfinder tickets resolve.

## Further Notes

- `ready-for-agent` means this synthesized product/system contract is ready for
  engineering decomposition. It does not authorize an agent to invent the
  unresolved clinical policy values or to activate the feature for patients.
- The Wayfinder map and its named decision tickets remain the authority for
  unresolved governance, benchmark, algorithm-prototype, UI-prototype,
  lifecycle, and release questions. New decisions must be resolved there and
  reflected in this specification before activation.
- Global registry research is preserved on branch
  `research/global-registry-coverage` at commit
  `2e460221798122e45319083df25b056d90ba5f13`.
- Oncology terminology and structured-field research is preserved on branch
  `research/oncology-trial-terminologies` at commit
  `80d89bd7eefeb1da43c8bc85810063d12b68930d`.
- Validation and safety-standards research is preserved on branch
  `research/trial-validation-standards` at commit
  `526e227e73d1dab2219e5e58c79da11ad9c7a521`.
- The approved automated seams are job-to-assessment and
  assessment-to-presentation. Clinician-adjudicated benchmark and shadow work
  are external evidence gates.
- The current implementation provides useful prior art—versioned snapshot
  scoping, durable jobs, structured v2 criterion evidence, fail-closed prompt
  rules, and explicit eligibility disclaimers—but the new design must remove
  hidden recall/presentation caps, indefinite freshness reuse, score-first
  semantics, prose-derived exclusive therapy grouping, and cross-audience
  evidence divergence.
