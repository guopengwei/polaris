# 15 — Add the first admitted non-ClinicalTrials.gov registry end to end

**What to build:** Add one registry selected through documented source-admission and legal review, carrying its records through versioning, identity clustering, candidate generation, coverage reporting, and user-visible attribution.

**Blocked by:** [Cluster explicit cross-registration identities without flattening sources](08-cluster-cross-registration-identities.md); [Implement recall-first, coverage-accounted candidate generation](14-implement-recall-first-generation.md); documented source-admission and legal approval

**Status:** ready-for-agent

- [ ] Record the admitted source, permitted use, operational constraints, refresh expectations, and accountable owner.
- [ ] Normalize source data without discarding its identifiers, raw values, provenance, or source-specific precision.
- [ ] Create immutable Registry Versions and safe cross-registration links under the canonical identity rules.
- [ ] Include the source in candidate generation and Coverage Manifests with independent failure handling.
- [ ] Add fixture-based tests for ingestion, refresh, identity links, conflicts, partial outages, and visible attribution.

