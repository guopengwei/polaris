# Wayfinder Map: Oncology Trial Candidate Assessment

Label: `wayfinder:map`

Status: superseded by
[Oncology Trial Candidate Ranking and Experience](../oncology-trial-candidate-ranking-experience/map.md).

## Destination

Produce a decision-complete, implementation-ready specification and validation
plan for oncology Trial Candidate Assessment in Polaris, covering global trial
discovery, evidence assessment, Review Tiers and Candidate Ranking, lifecycle,
and consistent evidence-first presentation across authorized audiences.

## Notes

- This map plans the destination; implementation, deployment, and clinical
  activation are later handoffs.
- Every session must consult `/grilling` and `/domain-modeling`; research
  tickets use `/research`, and prototype tickets use `/prototype` with live
  human review.
- Scope is oncology. Trial Candidates are review-worthy screening results, not
  confirmed eligibility, enrollment availability, or treatment
  recommendations.
- Use a safety-constrained, multi-objective process: Verified Conflicts can
  exclude; missing or ambiguous evidence remains unknown and never becomes a
  positive signal.
- Use clinically governed Review Tiers, then transparent within-tier ordering.
  Do not present an internal numeric value as eligibility probability or a
  universally best trial.
- Ranking must consider clinical relevance, criterion evidence, recruitment
  actionability, explicit patient preferences and burden, geographic/site
  feasibility, and a clinically safe Review Portfolio of meaningful
  alternatives.
- Target global registry discovery with source identity, lineage,
  deduplication, protocol/recruitment freshness, and search-coverage reporting.
- One canonical Trial Candidate Assessment serves patients, caregivers,
  clinicians, and support staff. Permissions may change explanation depth and
  actions, never the underlying evidence or tier.
- Present an evidence-first Review Portfolio plus paginated access to all
  retained candidates. Never silently truncate before filters or hide source
  failures, exclusions, or unresolved candidates.
- Use structured, multi-valued intervention and mechanism classifications;
  preserve exact registry criteria alongside localized explanations and
  patient-evidence provenance.
- Authorized clinicians append Review Dispositions without overwriting the
  immutable machine assessment. Operational feedback, benchmark labels, and
  model-training consent remain distinct.
- Every assessment is bound to a Patient Snapshot, Registry Version, schema,
  prompt, and ranking policy. Legacy Assessments remain immutable and visibly
  non-comparable across materially different methods.
- Validation requires de-identified clinician adjudication and prospective
  shadow evaluation, including recall, false exclusion, false reassurance,
  ranking quality, subgroup performance, freshness, and usefulness.

## Decisions so far

- [Establish authoritative global registry coverage](issues/01-research-global-registry-coverage.md) — Use a legally admitted federation of immutable registry snapshots, with ClinicalTrials.gov as the operational base and ICTRP as a coverage authority rather than an assumed production feed.
- [Establish validation and safety evidence standards](issues/02-research-validation-standards.md) — Validate discovery, assessment, ranking, and presentation separately against a frozen intended-use contract, locked clinician-adjudicated evidence, uncertainty-aware subgroup reports, and no-influence shadow gates.
- [Establish oncology terminology and structured registry fields](issues/03-research-terminologies-and-registry-fields.md) — Use NCIt-backed, evidence-linked annotations without overwriting raw registry facts; preserve tri-state unknowns, per-site data, and independent freshness clocks.

## Not yet specified

- Exact oncology cohort composition, sample size, and adjudicator mix cannot be
  specified until source coverage, governance authority, and benchmark error
  costs are known.
- Exact Review Tier thresholds, ordering features, deterministic tie-breakers,
  and abstention thresholds depend on the approved benchmark and assessment
  contracts.
- Exact source-specific operating constraints, refresh intervals, and conflict
  precedence depend on the registry and terminology research.
- Exact interaction layout, responsive behavior, accessibility details, and
  localized wording depend on the evidence-first UI prototype.
- Storage migrations, queue topology, latency/cost budgets, implementation
  sequencing, and compatibility mechanics depend on the target contracts.
- Production staffing, deployment timing, real-world clinical validation, and
  public activation depend on external human and operational gates.

## Out of scope

- General-disease trial matching beyond oncology.
- Confirming eligibility, guaranteeing availability, contacting sites or
  enrolling patients on their behalf.
- Selecting treatment or predicting trial benefit, safety, or outcomes.
- Automatically treating clinician feedback as benchmark truth or
  model-training consent.
- Implementing, deploying, or clinically activating the redesigned system in
  this Wayfinder effort.
