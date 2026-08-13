# 17 — Produce deterministic Criterion Findings and Verified Conflicts

**What to build:** Parse and evaluate trial criteria into evidence-linked Criterion Findings, and produce a Verified Conflict only when the approved deterministic definition is satisfied.

**Blocked by:** [Add evidence-linked NCIt disease annotations](09-add-ncit-disease-annotations.md); [Add the governed Patient Snapshot evidence manifest](12-add-patient-snapshot-evidence-manifest.md); Wayfinder decisions — [Define benchmark construction and clinical error costs](../../oncology-trial-candidate-assessment/issues/07-define-benchmark-error-costs.md) and [Define Verified Conflicts and Criterion Findings](../../oncology-trial-candidate-assessment/issues/10-define-verified-conflicts-and-criterion-findings.md)

**Status:** ready-for-agent

- [ ] Implement the approved Criterion Finding structure for met, not met, and unknown outcomes.
- [ ] Link every finding to exact registry criterion evidence and supporting or missing Patient Snapshot evidence.
- [ ] Produce Verified Conflicts only through approved deterministic rules and record the rule version.
- [ ] Preserve contradictory, missing, ambiguous, and temporally mismatched evidence as unknown or review-required states.
- [ ] Add tests for every governed conflict rule, negation, compound criteria, missing evidence, contradictions, and version replay.

