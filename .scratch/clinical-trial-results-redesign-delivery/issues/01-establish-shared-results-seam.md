# 01 — Establish the shared Clinical Trial Results Experience seam

**What to build:** Add an additive normalized presentation boundary that can
represent canonical Trial Candidate Assessments and Legacy Assessments for one
shared results experience. Keep the currently released result presentation
working through this seam so later tickets can change the interface without
coupling components to persistence rows or worker payloads.

**Blocked by:** None — can start immediately

**Status:** resolved

- [x] The normalized presentation represents result identity, lifecycle,
      Patient Snapshot identity and date, execution state, candidate order,
      persisted Relevance Score availability, Criterion Findings, evidence
      visibility, secondary details, and audience capabilities.
- [x] A canonical adapter preserves canonical candidate order, Review Tier,
      Criterion Findings, Verified Conflicts, unknowns, sites, freshness, and
      source identity without synthesizing a numeric score.
- [x] A legacy adapter preserves the existing persisted Relevance Score,
      reasoning, criteria information, source identity, and historical method
      boundary without fabricating canonical fields.
- [x] The shared results boundary renders the existing usable presentation
      before later redesign tickets are applied.
- [x] Patient, caregiver, managed-patient, and support presentations can be
      expressed through capability differences without changing invariant
      clinical content.
- [x] Invalid or unsupported input fails closed with a safe result state rather
      than rendering raw payloads or technical errors.
- [x] Assessment meaning, queue, payment, scoring, and ranking policy remain
      unchanged. Any persistence change is limited to backward-compatible,
      per-job result publication needed to preserve completed results.
- [x] Behavioral tests cover canonical, legacy, score-present,
      score-unavailable, and restricted-evidence fixtures at the shared seam.
