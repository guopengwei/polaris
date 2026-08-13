# 14 — Implement recall-first, coverage-accounted candidate generation

**What to build:** Implement the approved recall-first Trial Candidate generation strategy with mandatory broad retrieval lanes, deterministic pagination, optional expansion lanes, and auditable stopping behavior.

**Blocked by:** [Publish a Coverage Manifest for ClinicalTrials.gov runs](06-publish-coverage-manifest.md); [Add evidence-linked NCIt disease annotations](09-add-ncit-disease-annotations.md); [Add the governed Patient Snapshot evidence manifest](12-add-patient-snapshot-evidence-manifest.md); Wayfinder decisions — [Define benchmark construction and clinical error costs](../../oncology-trial-candidate-assessment/issues/07-define-benchmark-error-costs.md) and [Define recall-first Trial Candidate generation](../../oncology-trial-candidate-assessment/issues/08-define-recall-first-candidate-generation.md)

**Status:** ready-for-agent

- [ ] Implement required retrieval lanes and optional expansions exactly as defined by the approved strategy.
- [ ] Deduplicate repeated registry records without collapsing distinct source identities or Registry Versions.
- [ ] Record lane inputs, pagination, counts, limits, stopping reasons, and failures in the Coverage Manifest.
- [ ] Retain candidates for later assessment without applying unapproved score-based truncation.
- [ ] Add deterministic tests for lane union, pagination, deduplication, partial failures, broad-recall cases, and stopping rules.

