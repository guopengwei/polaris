# 20 — Build the Review Portfolio and complete audit view

**What to build:** Build the approved Review Portfolio after safety tiering, using explainable diversity and near-duplicate controls while preserving access to every retained, excluded, unresolved, or deferred candidate.

**Blocked by:** [Implement recall-first, coverage-accounted candidate generation](14-implement-recall-first-generation.md); [Assign Review Tiers and transparent within-tier ordering](19-assign-review-tiers-and-ordering.md); Wayfinder decision — [Define Review Portfolio diversity and completeness](../../oncology-trial-candidate-assessment/issues/14-define-review-portfolio-policy.md)

**Status:** ready-for-agent

- [ ] Apply portfolio selection only after Review Tier assignment and record the policy version.
- [ ] Implement approved diversity dimensions and near-duplicate handling without promoting a lower-safety candidate.
- [ ] Record why each candidate is featured, retained outside the portfolio, deferred, unresolved, or excluded.
- [ ] Provide a complete audit view with filtering and pagination for all candidate states.
- [ ] Add tests for duplicate-heavy sets, sparse sets, diversity ties, safety precedence, deterministic replay, and complete accounting.

