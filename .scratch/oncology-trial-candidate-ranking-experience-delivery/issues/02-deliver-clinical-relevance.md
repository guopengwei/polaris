# 02 — Deliver evidence-linked Clinical Relevance

**What to build:** Generate oncology Trial Candidates through the governed
clinical-relevance gate and show each user an evidence-linked explanation of
why a retained study relates to the Patient Snapshot.

**Blocked by:** 01 — Expand the canonical assessment seam for three answers.

**Status:** completed

- [x] Interventional cancer-directed treatment studies may enter the candidate
      set; observational, supportive, procedural, diagnostic, and unclear
      studies remain accounted for outside the ranked set.
- [x] Exact disease or subtype evidence qualifies directly, while broad oncology
      terminology alone is insufficient.
- [x] Basket trials qualify below the normal gate only through verified
      biomarker, mutation, or exact-variant overlap.
- [x] Disease, subtype, stage, biomarker, mutation, exact variant,
      treatment-history, and intervention-scope factors retain patient and
      registry evidence references.
- [x] Every retained candidate carries a plain-language Clinical Relevance
      Rationale that distinguishes exact, broader, narrower, ambiguous, and
      unmapped relationships.
- [x] Unverified, contradicted, prohibited, stale, or insufficiently precise
      Patient Snapshot evidence cannot establish the relevance gate.
- [x] Source lanes, exclusions, deferrals, overrides, limits, failures, and
      coverage totals remain visible and reproducible.
- [x] The first section of every next-version candidate card explains why the
      trial may fit without calling it eligible, recommended, or best.
- [x] Deterministic fixtures cover exact phenotype, broad false positives,
      molecular basket trials, treatment history, and identical replay.
