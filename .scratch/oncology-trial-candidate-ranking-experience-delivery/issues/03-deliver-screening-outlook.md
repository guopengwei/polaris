# 03 — Deliver governed Screening Outlook

**What to build:** Assess material inclusion and exclusion criteria against
governed Patient Snapshot evidence and present Strong apparent fit, Possible
fit—confirmation needed, or Known conflict without implying eligibility or
actual enrollment probability.

**Blocked by:** 01 — Expand the canonical assessment seam for three answers.

**Status:** completed

- [x] Screening Outlook uses exactly the three states defined by the canonical
      specification and persists its policy version, reasons, coverage, and
      evidence references.
- [x] Known conflict requires a governed Verified Conflict: a verified unmet
      material inclusion criterion or verified met material exclusion
      criterion.
- [x] Strong apparent fit requires complete material-criterion parsing,
      favorable verified findings, and no material unknown, contradiction,
      unconfirmed finding, or Verified Conflict.
- [x] Every other clinically relevant candidate without a Verified Conflict is
      Possible fit—confirmation needed and names the material evidence to
      confirm.
- [x] Unsupported compound logic, missing criteria, and incomplete model output
      become unknown rather than being simplified or inferred.
- [x] Automatic-unconfirmed findings can explain review questions but cannot
      alter Screening Outlook, Candidate Ranking, the Review Portfolio, or
      Verified Conflicts.
- [x] Clinician-confirmed, rejected, or corrected findings remain append-only and
      affect only a digest-matching successor assessment.
- [x] The candidate card presents Screening Outlook second, with conflicts and
      material unknowns visible before progressive disclosure.
- [x] Exact source criteria remain paired with plain-language explanations and
      patient evidence while preserving inclusion and exclusion meaning.
- [x] Tests cover all states, abstention, stale and contradictory evidence,
      compound criteria, model no-influence, and correction lineage.
