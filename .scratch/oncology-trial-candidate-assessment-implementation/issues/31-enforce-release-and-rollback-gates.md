# 31 — Enforce release approval and rollback gates

**What to build:** Enforce the approved release state machine so activation cannot occur without required human approvals, validation evidence, monitoring readiness, and rollback capability. Clinical and public-launch gates remain external approvals, not inferred from local tests.

**Blocked by:** [Add no-influence prospective shadow execution and monitoring](30-add-shadow-execution-and-monitoring.md); Wayfinder decision — [Define shadow evaluation, release, monitoring, and rollback gates](../../oncology-trial-candidate-assessment/issues/19-define-shadow-release-and-monitoring-gates.md)

**Status:** ready-for-agent

- [ ] Implement explicit disabled, shadow, limited, active, suspended, and rolled-back states with approved transitions.
- [ ] Require attributable human approvals and version-bound evidence artifacts before any activation transition.
- [ ] Refuse activation when source health, assessment versions, monitoring, external validation, or rollback prerequisites are missing or stale.
- [ ] Provide a tested rollback path that preserves audit history and restores the prior released behavior.
- [ ] Add transition, authorization, stale-approval, partial-activation, rollback, and audit-log tests.

