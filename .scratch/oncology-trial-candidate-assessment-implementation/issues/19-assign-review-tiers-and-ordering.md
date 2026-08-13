# 19 — Assign Review Tiers and transparent within-tier ordering

**What to build:** Assign candidates to the approved Review Tiers and order them deterministically within each tier using visible, versioned factors. Do not expose an eligibility probability or a single opaque suitability score.

**Blocked by:** [Capture patient preferences and transparent feasibility](13-capture-preferences-and-feasibility.md); [Produce deterministic Criterion Findings and Verified Conflicts](17-produce-criterion-findings-and-conflicts.md); [Add fail-closed model-assisted criterion assessment](18-add-fail-closed-model-assessment.md); Wayfinder decision — [Define Review Tiers and within-tier ordering](../../oncology-trial-candidate-assessment/issues/12-define-review-tiers-and-ordering.md)

**Status:** ready-for-agent

- [ ] Implement Review first, Possible with questions, and Lower priority or conflicts using the approved tier rules.
- [ ] Apply safety-relevant tier assignment before preference and feasibility ordering.
- [ ] Record every ordering factor, direction, missing-value treatment, tie-breaker, and contract version.
- [ ] Expose concise explanations and expandable factor details without showing a misleading probability or eligibility claim.
- [ ] Add tests for tier boundaries, missing factors, ties, deterministic replay, preference effects, and hard-conflict precedence.

