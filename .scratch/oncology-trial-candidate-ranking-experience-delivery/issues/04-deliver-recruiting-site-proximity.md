# 04 — Deliver Recruiting Site Proximity

**What to build:** Identify and present the nearest trustworthy
registry-listed recruiting site for each Trial Candidate, or explain why a
reliable proximity answer cannot be made.

**Blocked by:** 01 — Expand the canonical assessment seam for three answers.

**Status:** completed

- [x] Only normalized site-level recruiting records qualify; trial-level status
      cannot substitute for a site's recruitment state.
- [x] Straight-line distance uses the Patient Snapshot's coarse travel origin
      and source coordinates, preserving kilometers, input precision, source
      evidence, and calculation-policy version.
- [x] The nearest usable site is selected deterministically, with stable identity
      tie-breakers for equal distances.
- [x] Current, aging, stale, and unavailable freshness follow the approved
      7-day and 30-day source-age boundaries.
- [x] Stale, unavailable, contradictory, non-recruiting, or coordinate-free
      records cannot produce a definitive nearest recruiting-site claim.
- [x] Remote participation is represented separately and only when registry
      evidence supports it.
- [x] Maximum travel distance is shown as a patient preference and feasibility
      signal, never as a clinical exclusion.
- [x] The candidate card presents proximity third, including site name,
      location, distance or abstention, precision, source date, and the warning
      that registry status does not confirm an open slot.
- [x] Audience and export transformations do not expose the patient's raw travel
      origin or increase its stored precision.
- [x] Fixtures cover multiple and equidistant sites, missing coordinates,
      approximate origins, stale and conflicting states, remote participation,
      non-US locations, and localized display units.
