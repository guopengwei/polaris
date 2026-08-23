# 08 — Preserve reassessment and Legacy Assessment meaning

**What to build:** Keep every published assessment immutable and useful across
reruns, failures, policy changes, and rollback while preventing historical
scores or ranks from being compared with the new policy.

**Blocked by:** 01 — Expand the canonical assessment seam for three answers.

**Status:** completed

- [x] A reassessment publishes an immutable successor linked to the exact prior
      assessment, Patient Snapshot, Registry Version, and policy lineage.
- [x] The last completed assessment remains visible during waiting, running,
      retrying, partial, and failed successor generation.
- [x] A successor replaces the prior visible result only after atomic package
      and browse-index publication succeeds.
- [x] Material patient evidence, registry protocol, site status, terminology,
      criterion, ranking, portfolio, model, prompt, or schema changes create a
      new version or mark the current assessment stale.
- [x] Legacy score-first and earlier canonical results remain immutable and
      visibly non-comparable; the new three answers are never synthesized for
      them.
- [x] Users with permission receive one clear reassessment action, while support
      and unauthorized caregivers cannot trigger generation.
- [x] Disabling the new feature boundary restores the prior presentation path
      without deleting or rewriting new or historical assessments.
- [x] Cleanup and account deletion cover new packages, indexes, review events,
      lineage, and temporary failures without deleting valid history early.
- [x] Tests cover concurrent retries, publication failure, stale snapshots,
      source drift, failed reassessment, rollback, and prohibited cross-version
      comparisons.
