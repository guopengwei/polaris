# 32 — Contract the score-first legacy implementation

**What to build:** Remove current-assessment dependencies on score-first ranking, prose therapy grouping, hidden candidate limits, and obsolete presentation paths after the governed replacement is releasable. Preserve historical Legacy Assessments and their bounded renderer.

**Blocked by:** [Enforce managed-patient and support-role parity](23-enforce-role-parity.md); [Enforce reassessment, staleness, and Legacy Assessment rules](25-enforce-lifecycle-and-legacy-rules.md); [Generate complete discussion packets and safe exports](26-generate-discussion-packets.md); [Deliver accessible, mobile-complete, localized assessment workflows](27-deliver-accessible-mobile-localized-workflows.md); [Enforce release approval and rollback gates](31-enforce-release-and-rollback-gates.md)

**Status:** ready-for-agent

- [ ] Prove all current-assessment consumers use Review Tiers, transparent ordering, and the canonical read contract.
- [ ] Remove obsolete score calculation, prose grouping, truncation, and parallel presentation behavior from the current path.
- [ ] Preserve immutable legacy data, labels, access controls, and historical rendering without converting old scores to new tiers.
- [ ] Remove unused configuration and background behavior without weakening the release rollback path.
- [ ] Add regression tests for current, legacy, rollback, export, and multi-audience behavior and run the canonical verification gate.

