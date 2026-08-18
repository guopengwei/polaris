# 08 — Align export and sharing with the redesigned results

**What to build:** Make PDF, print, email, copied shortlist, and CSV outputs
carry the redesigned ranked result's clinical meaning, source identity, and
safety boundaries without application navigation or interactive controls.

**Blocked by:** 04 — Deliver evidence-first Trial Candidate cards and focused details; 05 — Deliver complete-list filtering and shortlist workflows

**Status:** resolved

- [x] PDF and print preserve trial rank, persisted Relevance Score availability,
      patient-specific reasoning, inclusion and exclusion findings, Verified
      Conflicts, unknowns, Patient Snapshot date, registry freshness, NCT
      identifier, and source link.
- [x] Email and copied shortlist preserve the same eligibility boundary and do
      not reduce unknown or conflict information to a favorable summary.
- [x] Exported numeric scores are labeled as heuristic Relevance Scores and
      never as percentages or eligibility probabilities.
- [x] Score-unavailable canonical assessments remain score-unavailable in every
      export format.
- [x] Legacy Assessment exports retain their historical and non-comparable
      warning.
- [x] Exports never merge canonical and legacy content or combine different
      Patient Snapshots.
- [x] Interactive navigation, filters, disclosure controls, application chrome,
      and internal technical metadata are omitted.
- [x] CSV and copied tabular content retain spreadsheet formula protection and
      correct escaping.
- [x] Print layout keeps a candidate heading with its reasoning and criterion
      summary and avoids unusable page breaks.
- [x] Presentation-to-export tests use the same canonical, legacy,
      score-present, score-unavailable, restricted-evidence, and shortlisted
      fixtures as the shared experience tests.
