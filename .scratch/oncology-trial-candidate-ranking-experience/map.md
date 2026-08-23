# Wayfinder Map: Oncology Trial Candidate Ranking and Experience

Label: `wayfinder:map`

## Destination

Reach every decision needed for an implementation-ready specification and
clinical validation plan for an oncology Trial Candidate experience that
answers why a trial is relevant, how known medical evidence aligns with its
criteria, and where its nearest registry-listed recruiting site is.

## Notes

- This map plans the destination; implementation, deployment, site outreach,
  and clinical activation are later handoffs.
- This is the canonical replacement for the Oncology Trial Candidate
  Assessment and Clinical Trial Results Redesign maps. Their artifacts remain
  historical context, not authority for unresolved product decisions.
- Every session must consult `/grilling` and `/domain-modeling`; prototype
  tickets use `/prototype` with live human review.
- Scope is oncology and ClinicalTrials.gov is the initial operational registry.
  Preserve source identity so later registry adapters do not change the
  clinical meaning.
- Every Trial Candidate must answer three questions in order: Clinical
  Relevance Rationale, Screening Outlook, and Recruiting Site Proximity.
- Screening Outlook summarizes known inclusion and exclusion evidence. It is
  categorical, preserves material unknowns, and is not eligibility or
  enrollment probability.
- Only verified evidence may establish a Verified Conflict or the strongest
  Screening Outlook. Model-extracted evidence and model-generated Criterion
  Findings remain visibly unconfirmed until governed confirmation.
- Candidate Ranking is safety-constrained: Verified Conflicts and minimum
  clinical relevance dominate; Screening Outlook orders viable candidates;
  Recruiting Site Proximity, registry freshness, and stable identifiers follow.
- Lead with a diverse Review Portfolio and retain access to the complete
  candidate set. Do not collapse the policy into an unexplained global score.
- A recruiting site is only registry-listed recruiting, with source and
  freshness shown. Polaris does not confirm site capacity or an open slot.
- One canonical Trial Candidate Assessment serves patients, caregivers,
  clinicians, and support staff. Permissions may vary actions and explanation
  depth, never underlying evidence, Screening Outlook, or ordering.
- Preserve results from superseded policies as immutable, visibly
  non-comparable Legacy Assessments; never silently rescore them.
- Validation requires clinician-adjudicated oncology cases, subgroup and error
  analysis, and prospective shadow evaluation. Engagement metrics cannot
  establish clinical correctness.

## Decisions so far

## Not yet specified

- Exact benchmark cohort composition, size, material-criterion strata, and
  adjudicator mix depend on the evidence-authority, Screening Outlook, and
  clinical error-cost decisions.
- Exact information density, comparison interactions, responsive behavior,
  accessibility semantics, and safety wording depend on live review of the
  three-answer experience prototype.
- Exact compatibility and migration mechanics depend on the approved canonical
  result, versioning, and legacy-transition contracts.

## Out of scope

- Non-oncology clinical-trial discovery and assessment.
- Predicting actual enrollment, confirming eligibility, or performing
  Enrollment Verification.
- Confirming site capacity, contacting sites, or enrolling a patient.
- Recommending treatment or predicting benefit, safety, or clinical outcomes.
- Global registry federation in the initial specification.
- Implementing, deploying, or clinically activating the redesigned system.
