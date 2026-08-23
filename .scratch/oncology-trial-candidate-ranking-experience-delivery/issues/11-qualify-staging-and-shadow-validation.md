# 11 — Qualify the staged implementation and shadow-validation boundary

**What to build:** Produce reproducible engineering and clinical-validation
evidence for the complete next-version assessment in staging and shadow mode,
without enabling production influence or representing local tests as clinical
approval.

**Blocked by:** 05 — Deliver explainable Candidate Ranking and Review Portfolio;
08 — Preserve reassessment and Legacy Assessment meaning; 09 — Align exports
and discussion packets; 10 — Harden the responsive, accessible, and localized
experience.

**Status:** completed

- [x] The confirmed Patient Snapshot → published Trial Candidate Assessment →
      shared results experience seam exercises generation, persistence,
      browsing, presentation, actions, and exports with fixed fixtures.
- [x] Deterministic qualification reports discovery recall, false exclusion,
      false reassurance, Screening Outlook agreement, ranking and portfolio
      measures, site-distance correctness, abstention, and freshness separately.
- [x] Benchmark reports preserve locked cases, intended use, adjudicator labels,
      subgroup results with uncertainty, policy versions, and reproducible
      digests without inventing approval thresholds.
- [x] Shadow generation cannot change user-visible assessments, rankings,
      actions, queues, payments, or canonical read selection.
- [x] Shadow telemetry records source health, drift, latency, failures,
      abstention, subgroup behavior, and workflow burden without protected
      health information.
- [x] Staging acceptance covers patients, managed patients, clinicians, support,
      complete browsing, shortlists, reassessment, Legacy Assessments, exports,
      responsive behavior, localization, and accessibility.
- [x] Feature configuration enables exactly one intended assessment version,
      fails closed on conflicting flags or stale authorization, and leaves
      production disabled.
- [x] Rollback is rehearsed by disabling the presentation and generation
      boundaries without rewriting stored assessments or losing the last valid
      result.
- [x] Build, type, lint, migration, focused seam, and complete regression suites
      pass with results captured in the qualification record.
- [x] The handoff explicitly lists clinical, governance, legal, accessibility,
      operations, monitoring, incident-response, and production-activation
      approvals that remain human-owned and incomplete.
