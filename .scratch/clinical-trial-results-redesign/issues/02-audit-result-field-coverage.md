# Audit canonical and legacy result-field coverage

Type: task
Status: resolved

## Question

Which canonical Trial Candidate Assessment and Legacy Assessment fields can
supply Relevance Score, patient-specific reasoning, Criterion Findings,
patient evidence, registry text, freshness, sites, contacts, and export data;
where are the semantic or availability gaps that the presentation contract
must handle explicitly?

## Answer

Canonical assessments provide stable order, Review Tier, Criterion Findings,
conflicts, evidence references, sites, freshness, and source identity, but a
numeric score may be absent. Legacy matches provide a persisted heuristic
score, reasoning, criteria assessments, registry identity, and limited
freshness, but not canonical policy provenance. The normalized presentation
keeps these lifecycles separate and represents unavailable values explicitly.
