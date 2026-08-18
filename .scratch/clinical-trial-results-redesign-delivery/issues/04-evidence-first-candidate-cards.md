# 04 — Deliver evidence-first Trial Candidate cards and focused details

**What to build:** Redesign each Trial Candidate as a clear, full-width card
that foregrounds persisted Relevance Score availability, patient-specific
reasoning, inclusion and exclusion findings, Verified Conflicts, unknowns, and
claim-level evidence, with longer registry and logistics information in a
focused secondary surface.

**Blocked by:** 03 — Make the canonical assessment primary with safe legacy fallback

**Status:** resolved

- [x] Every card prominently shows the trial title, NCT identifier and source
      link, recruiting state, phase, and location summary.
- [x] A persisted Relevance Score renders as “Relevance Score N/100” and is
      described as a heuristic rather than an eligibility probability.
- [x] Score-unavailable candidates retain the same card hierarchy without a
      fabricated numeric value.
- [x] Binary Recommended and Eligible labels are replaced by “Why this trial
      may be relevant,” “Important concern,” and “What still needs
      confirmation” content where applicable.
- [x] Reasoning is patient-specific and does not use generic clinical filler.
- [x] Inclusion and exclusion Criterion Findings have separate labeled
      sections and visible Met, Not met, and Unknown counts.
- [x] Verified Conflicts and safety-relevant findings are visible without
      expanding the full criterion list.
- [x] A Met exclusion criterion and a Not met inclusion criterion receive
      explicit safety interpretation rather than relying on status color.
- [x] Complete criteria expand inline with exact registry text,
      plain-language explanation, missing information, and permitted patient
      evidence attached to the correct finding.
- [x] Restricted evidence is identified truthfully without exposing private
      patient content or raw internal evidence identifiers.
- [x] Patient Snapshot and registry freshness appear in compact card or page
      context rather than a generic provenance panel.
- [x] Longer study description, sponsor, interventions, sites, contacts,
      travel information, and registry metadata open in a side panel on
      desktop and a full-screen detail surface on mobile.
- [x] Essential ranking, reasoning, conflict, and criterion information remains
      on the primary card and never requires the secondary detail surface.
- [x] Behavioral tests cover score wording, score absence, reasoning,
      inclusion and exclusion semantics, unknowns, conflicts, evidence
      permissions, and focused details.
