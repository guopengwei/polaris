# 02 — Migrate patient and managed-patient views to the canonical read model

**What to build:** Introduce one canonical assessment read model for patient and managed-patient experiences, including a compatibility adapter for immutable legacy assessments. Both audiences must receive identical clinical content and ordering for the same assessment.

**Blocked by:** [Introduce the versioned Trial Candidate Assessment boundary](01-introduce-versioned-assessment-boundary.md)

**Status:** ready-for-agent

- [ ] Define the audience-neutral read model and explicit legacy compatibility mapping.
- [ ] Serve versioned and legacy assessments through the same typed read contract.
- [ ] Migrate patient and managed-patient views without changing their authorized navigation or actions.
- [ ] Demonstrate identical candidate order, evidence, warnings, and provenance for both audiences.
- [ ] Add contract and presentation tests covering versioned, legacy, empty, and unavailable assessments.

