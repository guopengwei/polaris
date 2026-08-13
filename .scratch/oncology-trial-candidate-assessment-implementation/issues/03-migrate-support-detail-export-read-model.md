# 03 — Migrate support, detail, and export surfaces to the canonical read model

**What to build:** Move support, candidate-detail, print, and export entry points onto the canonical assessment read model while retaining role-specific permissions and immutable legacy rendering.

**Blocked by:** [Introduce the versioned Trial Candidate Assessment boundary](01-introduce-versioned-assessment-boundary.md)

**Status:** ready-for-agent

- [ ] Supply support, detail, print, and export consumers from the canonical read contract.
- [ ] Keep authorization decisions outside the clinical-content transformation so evidence cannot diverge by audience.
- [ ] Preserve legacy assessment labels and historical output semantics.
- [ ] Fail closed when a requested assessment version or audience authorization is invalid.
- [ ] Add tests proving content parity and permission enforcement across all migrated entry points.

