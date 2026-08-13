# 04 — Contract duplicate legacy presentation paths

**What to build:** Remove presentation and transformation paths made redundant by the canonical read model. Retain a deliberately bounded Legacy Assessment renderer rather than rewriting historical results.

**Blocked by:** [Migrate patient and managed-patient views to the canonical read model](02-migrate-patient-managed-read-model.md); [Migrate support, detail, and export surfaces to the canonical read model](03-migrate-support-detail-export-read-model.md)

**Status:** ready-for-agent

- [ ] Inventory duplicate transformations and prove their consumers have moved to the canonical read contract.
- [ ] Delete or isolate obsolete paths without changing stored historical artifacts.
- [ ] Keep one explicit Legacy Assessment renderer with clear version boundaries.
- [ ] Ensure unsupported or corrupt historical formats fail safely instead of falling through to current rendering.
- [ ] Add regression coverage for every retired consumer and run the repository's canonical verification gate.

