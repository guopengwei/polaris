# 28 — Build the locked job-to-assessment benchmark harness

**What to build:** Build a reproducible high-level benchmark seam from a version-frozen Patient Snapshot and registry corpus through candidate generation, Criterion Findings, Review Tiers, and Review Portfolio output.

**Blocked by:** [Implement recall-first, coverage-accounted candidate generation](14-implement-recall-first-generation.md); [Produce deterministic Criterion Findings and Verified Conflicts](17-produce-criterion-findings-and-conflicts.md); [Assign Review Tiers and transparent within-tier ordering](19-assign-review-tiers-and-ordering.md); [Build the Review Portfolio and complete audit view](20-build-review-portfolio.md); Wayfinder decisions — [Define benchmark construction and clinical error costs](../../oncology-trial-candidate-assessment/issues/07-define-benchmark-error-costs.md) and [Prototype Trial Candidate generation trade-offs](../../oncology-trial-candidate-assessment/issues/09-prototype-candidate-generation-tradeoffs.md)

**Status:** ready-for-agent

- [ ] Freeze benchmark inputs, expected evidence references, source versions, terminology versions, and assessment contract versions.
- [ ] Exercise the real high-level orchestration seam with controlled external source and model doubles.
- [ ] Report candidate-retrieval, conflict, unknown, tier, ordering, portfolio, subgroup, and abstention behavior by stage.
- [ ] Make benchmark output reproducible and machine-readable without presenting it as clinical validation or public-launch proof.
- [ ] Add self-tests for fixture integrity, version drift, deterministic replay, incomplete output, and intentional baseline updates.

