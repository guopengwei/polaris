# 03 — Make the canonical assessment primary with safe legacy fallback

**What to build:** Present the latest accessible canonical Trial Candidate
Assessment directly in the shared results experience, preserve assessment deep
links, and show a Legacy Assessment only as an explicitly historical fallback
when no canonical result is available.

**Blocked by:** 02 — Replace the generic trial report shell with one ranked list

**Status:** resolved

- [x] The latest accessible canonical Trial Candidate Assessment is the primary
      completed result for its Patient Snapshot.
- [x] A current canonical result appears directly in the ranked list without a
      separate assessment callout or a second presentation implementation.
- [x] Existing assessment deep links render the same shared results experience
      for the requested authorized assessment.
- [x] Canonical candidate order is preserved exactly and is not recalculated in
      the browser.
- [x] A canonical candidate without a persisted Relevance Score shows “Not
      available in this assessment format” and never receives a synthetic
      number.
- [x] A Legacy Assessment appears only when no canonical result is available
      for the selected result context.
- [x] Legacy output is labeled historical and non-comparable and offers a
      current reassessment when the audience is permitted to request one.
- [x] Canonical and Legacy Assessment scores, criteria, evidence, and Patient
      Snapshots are never merged.
- [x] Shadow or otherwise inaccessible canonical assessments remain blocked by
      the existing activation and authorization boundary.
- [x] Behavioral tests cover canonical preference, legacy fallback, direct
      deep links, score-unavailable output, and no cross-patient access.
