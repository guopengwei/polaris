# 12 — Add the governed Patient Snapshot evidence manifest

**What to build:** Attach an approved evidence manifest to every Patient Snapshot so assessment inputs retain their source, verification state, effective time, precision, contradictions, and governance context.

**Blocked by:** [Introduce the versioned Trial Candidate Assessment boundary](01-introduce-versioned-assessment-boundary.md); Wayfinder decisions — [Define clinical governance and decision authority](../../oncology-trial-candidate-assessment/issues/04-define-clinical-governance-authority.md) and [Define the Patient Snapshot evidence and preference contract](../../oncology-trial-candidate-assessment/issues/05-define-patient-snapshot-evidence-contract.md)

**Status:** ready-for-agent

- [ ] Implement the approved Patient Snapshot and evidence-reference contract with immutable version identity.
- [ ] Represent verification status, observation or assertion time, precision, provenance, contradiction state, and permitted use for each fact.
- [ ] Reject assessment creation when required governance or provenance fields are missing or unauthorized.
- [ ] Expose a safe evidence summary to reviewers without leaking data outside the authorized patient context.
- [ ] Add tests for complete, missing, stale, contradictory, low-precision, superseded, and unauthorized evidence.

