# 06 — Publish a Coverage Manifest for ClinicalTrials.gov runs

**What to build:** Record and present a Coverage Manifest for each ClinicalTrials.gov discovery run, including the query plan, pages fetched, record counts, source failures, declared limits, and completion state.

**Blocked by:** [Introduce the versioned Trial Candidate Assessment boundary](01-introduce-versioned-assessment-boundary.md)

**Status:** ready-for-agent

- [ ] Define a versioned Coverage Manifest that binds a discovery run to its assessment and source.
- [ ] Capture normalized query inputs, pagination progress, counts, failures, retries, and declared coverage limits.
- [ ] Persist partial manifests when discovery fails or stops early.
- [ ] Expose coverage state through the assessment read contract and a clear user-visible summary.
- [ ] Add tests for complete, partial, failed, retried, and zero-result runs without logging patient-sensitive query content.

