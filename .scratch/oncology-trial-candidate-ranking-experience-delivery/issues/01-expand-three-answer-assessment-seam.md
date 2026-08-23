# 01 — Expand the canonical assessment seam for three answers

**What to build:** Introduce a feature-gated next-version Trial Candidate
Assessment that can carry Clinical Relevance Rationale, Screening Outlook, and
Recruiting Site Proximity through generation, immutable storage, reading, and
the shared results experience while all existing assessment versions continue
to work unchanged.

**Blocked by:** None — can start immediately.

**Status:** completed

- [x] The next contract represents all three answers, their evidence references,
      policy versions, uncertainty, rank reasons, and portfolio status without
      requiring a public numeric score.
- [x] One representative next-version assessment travels through the existing
      job-to-assessment and assessment-to-presentation seams and renders a
      three-answer card behind the new feature boundary.
- [x] Immutable package storage, normalized browse indexes, and canonical reads
      round-trip the new fields without losing source identity or precision.
- [x] Publication remains atomic and retry-safe; users cannot read a package
      whose normalized browse representation is incomplete.
- [x] Earlier canonical contracts and Legacy Assessments remain readable and
      byte-compatible, with no synthetic values added.
- [x] The new feature boundary is version-specific, fail-closed, and disabled
      unless the exact intended environment and flag state are present.
- [x] Disabling the boundary preserves the current generation and presentation
      behavior without rewriting stored assessments.
- [x] Schema, cleanup, deletion, bindings, generated types, and configuration
      changes remain backward compatible and are covered by focused tests.
- [x] The confirmed Patient Snapshot → published assessment → shared experience
      seam proves the expansion before policy behavior is added.
