# 25 — Enforce reassessment, staleness, and Legacy Assessment rules

**What to build:** Implement the approved lifecycle for material Patient Snapshot changes, registry refreshes, assessment-version changes, clinician corrections, reassessment, staleness, supersession, and immutable Legacy Assessments.

**Blocked by:** [Bind ClinicalTrials.gov results to immutable Registry Versions](07-bind-registry-versions.md); [Add fail-closed model-assisted criterion assessment](18-add-fail-closed-model-assessment.md); [Append audited clinician Review Dispositions](24-append-review-dispositions.md); Wayfinder decision — [Define reassessment, versioning, staleness, and legacy behavior](../../oncology-trial-candidate-assessment/issues/16-define-lifecycle-versioning-and-legacy.md)

**Status:** ready-for-agent

- [ ] Implement explicit lifecycle states and permitted transitions for current, stale, reassessing, superseded, failed, and legacy assessments.
- [ ] Detect approved material changes without treating every source refresh or preference edit as clinically equivalent.
- [ ] Create new immutable assessment versions rather than rewriting prior results.
- [ ] Label Legacy Assessments as historical and non-comparable while keeping their renderer and audit access.
- [ ] Add transition, concurrency, retry, historical-replay, clock-boundary, and legacy-isolation tests.

