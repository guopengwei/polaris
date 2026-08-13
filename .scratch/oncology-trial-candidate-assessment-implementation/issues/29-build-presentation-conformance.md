# 29 — Build cross-surface assessment-to-presentation conformance

**What to build:** Build a high-level conformance seam that drives one canonical assessment fixture through patient, managed-patient, support, detail, mobile, print, and export presentations and verifies safety-critical equivalence.

**Blocked by:** [Enforce managed-patient and support-role parity](23-enforce-role-parity.md); [Generate complete discussion packets and safe exports](26-generate-discussion-packets.md); [Deliver accessible, mobile-complete, localized assessment workflows](27-deliver-accessible-mobile-localized-workflows.md)

**Status:** ready-for-agent

- [ ] Define the invariant clinical content, ordering, safety language, evidence, coverage, freshness, and lifecycle fields required across surfaces.
- [ ] Exercise real presentation boundaries with controlled authentication and output adapters.
- [ ] Verify that role differences affect only approved actions and sensitive-evidence visibility.
- [ ] Cover current, stale, legacy, partial-coverage, conflict-heavy, unknown-heavy, and failed assessments.
- [ ] Produce actionable diffs when a surface omits, changes, or reorders an invariant field.

