# 05 — Deliver explainable Candidate Ranking and Review Portfolio

**What to build:** Order Trial Candidates through the approved
safety-constrained policy and lead the results experience with up to six
meaningfully different viable options without exposing an opaque global score.

**Blocked by:** 02 — Deliver evidence-linked Clinical Relevance; 03 — Deliver
governed Screening Outlook; 04 — Deliver Recruiting Site Proximity.

**Status:** completed

- [x] Ranking is deterministic and lexicographic: clinical-relevance gate and
      strength, Screening Outlook, nearest usable site distance, travel
      preference, registry freshness, and stable identities.
- [x] No site, preference, or freshness factor can overcome weaker clinical
      relevance or a less favorable Screening Outlook.
- [x] Known-conflict candidates are segregated below viable candidates, excluded
      from the Review Portfolio, and retained in the complete set for audit.
- [x] Missing site distance sorts after a known feasible distance within the
      same clinical state without changing Screening Outlook.
- [x] Every candidate persists canonical rank, portfolio state, and
      plain-language ordering reasons that reproduce the policy outcome.
- [x] The Review Portfolio contains at most six candidates and deterministically
      preserves alternatives across phase, modality, mechanism, and feasible
      country.
- [x] Diversity never overrides a Verified Conflict or the clinical-relevance
      gate, and deferred similar candidates retain an explanation.
- [x] Patient-facing presentations omit internal discovery values and do not
      derive or display a numeric Relevance Score.
- [x] Identical Patient Snapshot, Registry Version, and policy inputs replay to
      identical ranks, portfolio membership, reasons, and digests.
- [x] The shared page displays the Review Portfolio first and clearly links to
      the complete retained candidate set.
