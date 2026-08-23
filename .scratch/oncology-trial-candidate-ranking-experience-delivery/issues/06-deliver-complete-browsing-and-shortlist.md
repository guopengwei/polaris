# 06 — Deliver complete candidate browsing and shortlisting

**What to build:** Let users reach, filter, compare, and shortlist every
retained Trial Candidate while preserving the canonical order and the
three-answer clinical meaning.

**Blocked by:** 05 — Deliver explainable Candidate Ranking and Review Portfolio.

**Status:** completed

- [x] The initial page remains bounded while server-side browsing can reach the
      entire retained candidate set through stable cursor pagination.
- [x] Search and filters operate across the complete set before pagination and
      report filtered and total counts truthfully.
- [x] Supported filters include title or registry identifier, Screening
      Outlook, maximum site distance, site country, site recruitment state,
      phase, registry freshness, and Criterion Finding state.
- [x] Filtering never recalculates rank; returned candidates preserve canonical
      rank and deterministic cursor order.
- [x] Review Portfolio membership remains visible while browsing the complete
      set, and identical candidates are not duplicated between views.
- [x] Users can shortlist and remove candidates without losing selections during
      filtering, pagination, detail inspection, or responsive layout changes.
- [x] Shortlist identity is assessment-bound and cannot silently carry across a
      non-comparable reassessment.
- [x] Empty filters, no-results filters, exhausted cursors, partial coverage,
      and failed page loads have distinct, actionable states.
- [x] Browser and server validation reject unsupported filters, inaccessible
      candidates, malformed cursors, and cross-patient identifiers.
- [x] End-to-end tests prove filtering-before-pagination, canonical ordering,
      stable shortlist state, and access to candidates beyond the initial page.
