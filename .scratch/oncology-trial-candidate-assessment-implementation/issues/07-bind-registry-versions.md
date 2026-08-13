# 07 — Bind ClinicalTrials.gov results to immutable Registry Versions

**What to build:** Bind every ClinicalTrials.gov record used by an assessment to an immutable Registry Version with a payload digest, retrieval time, source update time when available, and explicit freshness state.

**Blocked by:** [Publish a Coverage Manifest for ClinicalTrials.gov runs](06-publish-coverage-manifest.md)

**Status:** ready-for-agent

- [ ] Store immutable source payload versions and provenance without overwriting versions used by prior assessments.
- [ ] Calculate stable content digests and distinguish retrieval time from source-reported update time.
- [ ] Bind candidates and assessments to exact Registry Version identifiers.
- [ ] Expose current, aging, stale, unavailable, and superseded states without silently substituting newer data.
- [ ] Add tests for unchanged refreshes, changed records, clock boundaries, cache invalidation, and historical replay.

