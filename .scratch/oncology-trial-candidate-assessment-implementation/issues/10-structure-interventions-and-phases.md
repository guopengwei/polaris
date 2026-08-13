# 10 — Replace prose therapy buckets with structured intervention and phase exploration

**What to build:** Model interventions, modalities, mechanisms, and trial phases as structured multi-valued data from registry ingestion through filtering and presentation.

**Blocked by:** [Cluster explicit cross-registration identities without flattening sources](08-cluster-cross-registration-identities.md)

**Status:** ready-for-agent

- [ ] Preserve source intervention names while adding structured type, modality, mechanism, combination, and provenance fields when supported.
- [ ] Represent combined and non-applicable phases without collapsing them to a single prose bucket.
- [ ] Carry the structure through candidate records, read contracts, filters, and display.
- [ ] Show unknown and unclassified values explicitly rather than inferring unsupported categories.
- [ ] Add tests for multi-intervention, combination, multi-phase, observational, unknown, and conflicting-source records.

