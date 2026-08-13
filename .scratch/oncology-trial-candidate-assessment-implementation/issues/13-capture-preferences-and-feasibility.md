# 13 — Capture patient preferences and transparent feasibility

**What to build:** Capture governed patient preferences and compute transparent site and participation feasibility without converting convenience or burden preferences into hidden clinical eligibility claims.

**Blocked by:** [Present structured sites, contacts, remote participation, and freshness](11-present-sites-contacts-and-remote.md); [Add the governed Patient Snapshot evidence manifest](12-add-patient-snapshot-evidence-manifest.md); Wayfinder decision — [Define site feasibility and patient-preference effects](../../oncology-trial-candidate-assessment/issues/13-define-site-feasibility-and-preferences.md)

**Status:** ready-for-agent

- [ ] Implement the approved preference fields with source, effective time, mutability, and unknown states.
- [ ] Compute explainable travel, location, phase, modality, remote, and burden feasibility factors only from supported evidence.
- [ ] Keep clinical conflict and preference or feasibility effects separate in storage, APIs, ordering, and UI language.
- [ ] Let authorized users update preferences and see when reassessment or reordering is required.
- [ ] Add tests for absent preferences, conflicting preferences, low-precision geography, remote unknowns, and preference changes.

