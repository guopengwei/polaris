# 07 — Adopt capability-safe presentation across every audience

**What to build:** Use the shared Clinical Trial Results Experience for
patients, caregivers, managed-patient users, and support staff so every
authorized audience sees identical ranking and clinical evidence while only
permitted actions and sensitive evidence differ.

**Blocked by:** 05 — Deliver complete-list filtering and shortlist workflows; 06 — Preserve valid results through reruns and failures

**Status:** resolved

- [x] Patient, managed-patient, caregiver, support, and assessment deep-link
      routes render the same shared result structure.
- [x] Candidate order, persisted score availability, reasoning, Criterion
      Findings, Verified Conflicts, unknowns, source identity, and freshness
      remain invariant across authorized audiences.
- [x] Rerun, reassessment, shortlist, export, sensitive-evidence, and review
      actions are driven by explicit capabilities rather than duplicated route
      conditionals.
- [x] Support users without mutation permission cannot start or alter a run.
- [x] Caregivers can act only within the existing managed-patient permission
      boundary.
- [x] Restricted patient evidence is withheld without removing or changing the
      corresponding Criterion Finding.
- [x] Patient, Patient Snapshot, and assessment identity remain visible and
      cannot leak across patient scope.
- [x] Unauthorized or mismatched deep links fail closed using the established
      access response rather than revealing result existence.
- [x] Route-specific duplicate presentation code is removed after every caller
      has migrated and the shared path is green.
- [x] Behavioral tests compare invariant clinical content and permitted actions
      across all audience fixtures and prove no cross-patient leakage.
