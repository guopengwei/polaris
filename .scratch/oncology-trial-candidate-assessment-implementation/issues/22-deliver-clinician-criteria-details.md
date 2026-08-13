# 22 — Deliver clinician-expandable criteria and provenance details

**What to build:** Extend the canonical experience with clinician-authorized drill-down into full criteria, Criterion Findings, Patient Snapshot evidence, raw registry evidence, derivation versions, and source manifests.

**Blocked by:** [Produce deterministic Criterion Findings and Verified Conflicts](17-produce-criterion-findings-and-conflicts.md); [Add fail-closed model-assisted criterion assessment](18-add-fail-closed-model-assessment.md); [Deliver the patient evidence-first Review Portfolio](21-deliver-patient-review-portfolio.md); Wayfinder decisions — [Prototype the evidence-first multi-audience results experience](../../oncology-trial-candidate-assessment/issues/17-prototype-evidence-first-results-experience.md) and [Define the canonical result, explanation, and action contract](../../oncology-trial-candidate-assessment/issues/18-define-canonical-result-and-action-contract.md)

**Status:** ready-for-agent

- [ ] Present every criterion and finding, including unknown and not-assessed states, without hiding content behind summary counts.
- [ ] Link findings to exact patient and registry evidence with source, time, precision, and version context.
- [ ] Surface deterministic-rule and model-assistance provenance without exposing secrets or unsafe internal reasoning.
- [ ] Enforce clinician authorization on sensitive evidence while preserving the same canonical candidate order and conclusions.
- [ ] Add tests for complete criteria, missing evidence, contradictory evidence, model failures, authorization denial, and historical replay.

