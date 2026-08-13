# 09 — Add evidence-linked NCIt disease annotations

**What to build:** Add versioned NCIt disease annotations that support discovery and filtering while preserving original registry disease strings as source evidence.

**Blocked by:** [Cluster explicit cross-registration identities without flattening sources](08-cluster-cross-registration-identities.md)

**Status:** ready-for-agent

- [ ] Store raw source disease terms alongside annotation code, label, terminology version, method, confidence state, and provenance.
- [ ] Support multiple annotations and explicit unmapped or ambiguous states.
- [ ] Expose annotations as optional discovery and filter facets without rewriting source criteria.
- [ ] Display human-readable terminology context and let reviewers inspect the original registry text.
- [ ] Add tests for exact, broader, narrower, ambiguous, unmapped, and terminology-version-change cases.

