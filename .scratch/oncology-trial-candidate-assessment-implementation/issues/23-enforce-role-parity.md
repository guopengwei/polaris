# 23 — Enforce managed-patient and support-role parity

**What to build:** Deliver the new assessment experience to managed-patient and support workflows using the same canonical clinical content, ordering, explanations, and provenance, with differences limited to approved role actions and visibility.

**Blocked by:** [Contract duplicate legacy presentation paths](04-contract-duplicate-presentation-paths.md); [Deliver the patient evidence-first Review Portfolio](21-deliver-patient-review-portfolio.md); [Deliver clinician-expandable criteria and provenance details](22-deliver-clinician-criteria-details.md); Wayfinder decision — [Define the canonical result, explanation, and action contract](../../oncology-trial-candidate-assessment/issues/18-define-canonical-result-and-action-contract.md)

**Status:** ready-for-agent

- [ ] Use the canonical assessment and presentation contracts for patient, managed-patient, and support experiences.
- [ ] Encode authorized action and visibility differences explicitly rather than branching clinical transformations.
- [ ] Prevent cross-patient data leakage in managed and support navigation, caching, and deep links.
- [ ] Preserve equivalent tier, ordering, evidence, warning, coverage, and freshness content for the same assessment.
- [ ] Add role-matrix tests for allowed actions, denied actions, patient scoping, deep links, and clinical-content parity.

