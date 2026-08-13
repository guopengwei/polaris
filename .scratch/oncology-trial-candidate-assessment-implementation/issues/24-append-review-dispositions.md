# 24 — Append audited clinician Review Dispositions

**What to build:** Let authorized clinicians append Review Dispositions and evidence corrections to an assessment without mutating its machine-produced findings, ordering, or historical provenance.

**Blocked by:** [Add the governed Patient Snapshot evidence manifest](12-add-patient-snapshot-evidence-manifest.md); [Deliver clinician-expandable criteria and provenance details](22-deliver-clinician-criteria-details.md); Wayfinder decision — [Define Review Disposition, correction, and feedback handling](../../oncology-trial-candidate-assessment/issues/15-define-review-disposition-and-feedback.md)

**Status:** ready-for-agent

- [ ] Implement the approved append-only Review Disposition and correction event contracts.
- [ ] Bind each event to actor, role, patient, assessment, candidate when applicable, timestamp, reason, and prior event lineage.
- [ ] Keep human disposition visibly distinct from the original machine assessment and prevent in-place edits.
- [ ] Enforce authorization, idempotency, concurrency, and patient scoping on creation and retrieval.
- [ ] Add tests for append history, competing updates, correction chains, denied actors, retries, and immutable assessment content.

