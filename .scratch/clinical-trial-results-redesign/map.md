# Wayfinder Map: Clinical Trial Results Redesign

Label: `wayfinder:map`

Status: superseded for future product decisions by
[Oncology Trial Candidate Ranking and Experience](../oncology-trial-candidate-ranking-experience/map.md).

## Destination

Produce a decision-complete, implementation-ready specification for a focused
redesign of Polaris clinical trial results. The result will restore the clear
production-era ranking, reasoning, and criterion presentation within the
current design system, without changing the assessment engine or its clinical
meaning.

## Notes

- This map plans the destination; implementation, deployment, and production
  activation are later handoffs.
- Every session must consult `/grilling` and `/domain-modeling`; prototype
  tickets use `/prototype` with live human review.
- Use one full-width ranked list. Do not group Trial Candidates into therapy
  categories.
- Present a prominent Relevance Score out of 100 as a heuristic ordering
  signal, never as an eligibility probability or Enrollment Verification.
- Every Trial Candidate card must lead with its title, Relevance Score, and
  patient-specific explanation of why it may be relevant.
- Show inclusion, exclusion, and unknown counts at a glance. Keep the most
  important findings visible and make the complete criterion assessment
  expandable inline without requiring a modal.
- Use Met, Not met, and Unknown for Criterion Findings. Unknown evidence is
  never positive evidence.
- Place patient-record evidence beside the finding it supports and pair exact
  registry criteria with plain-language explanations. Do not create a generic
  evidence or provenance section.
- Keep an optional focused detail surface for study description, sponsor,
  interventions, sites, contacts, travel, and registry metadata. Essential
  ranking and criterion information remains on the card.
- Default to highest Relevance Score first. Retain search, recruiting status,
  location, phase, criterion-state filters, shortlist, and export. Remove the
  therapy-category grouping and model-generated decision filter.
- Do not use binary Recommended or Eligible labels. Use why the trial may be
  relevant, important verified concerns, and what still needs confirmation.
- One shared result structure serves patients, caregivers, and support staff.
  Permissions may alter actions, never ranking, evidence, or explanations.
- Render the latest canonical Trial Candidate Assessment as the main result.
  Remove the separate assessment action card; use visibly labeled Legacy
  Assessments only when no canonical assessment exists.
- Keep the last completed result visible during a rerun, label its earlier
  Patient Snapshot, and replace it atomically when the new assessment is ready.
- PDF, print, email, copied shortlist, and export must preserve the redesigned
  information hierarchy without application chrome or internal metadata.
- Use the current Guideline page's compact, content-first visual language with
  restrained clinical color, minimal nesting, and responsive support down to
  320 px.
- Historically, this focused map complemented the broader Oncology Trial
  Candidate Assessment effort; both are now superseded by the map linked above.

## Decisions so far

- Production-era clarity came from one ranked list with score, reasoning, and
  criteria together; generic report-workspace sections caused the regression.
- Canonical results are primary and preserve canonical order; historical
  persisted matches are a visibly non-comparable Legacy Assessment fallback.
- One responsive, capability-driven results component serves patient,
  managed-patient, support, and assessment deep-link contexts.
- Filters operate on the complete retained set, shortlist identity remains
  stable, and exports preserve the same clinical boundary.
- Per-job immutable result publication is required for truthful rerun
  preservation; it is a narrow persistence boundary, not an assessment-engine
  change.
- Staging is enabled behind `CLINICAL_TRIAL_RESULTS_EXPERIENCE`; production
  remains disabled pending explicit approval.

## Not yet specified

- Exact card density, responsive breakpoints, expansion behavior, and focused
  detail-surface composition depend on the approved prototype.
- Exact field normalization and missing-data degradation depend on the audit
  of canonical Trial Candidate Assessments and Legacy Assessments.
- Exact accessibility semantics, localized wording, RTL behavior, and
  print/export transformations depend on the approved presentation contract.
- Exact component seams, route migration sequence, regression coverage, and
  staging acceptance checks depend on the final cross-surface contracts.

## Out of scope

- Changing candidate discovery, matching, assessment, scoring, or ranking
  algorithms.
- Adding or preserving therapy-category classification in the result UI.
- Confirming trial eligibility, recommending treatment, or performing
  Enrollment Verification.
- Redesigning guideline, second-opinion, molecular tumor board, deep-search,
  or other analysis-report pages.
- Resolving the broader oncology clinical-governance and validation decisions
  tracked by the `oncology-trial-candidate-assessment` Wayfinder map.
- Implementing, deploying, or activating the redesign in production.
