# 05 — Deliver complete-list filtering and shortlist workflows

**What to build:** Let users search and filter the complete retained Trial
Candidate list before pagination, retain canonical ordering inside the filtered
result, and build a stable shortlist without reintroducing therapy categories
or opaque recommendation labels.

**Blocked by:** 04 — Deliver evidence-first Trial Candidate cards and focused details

**Status:** resolved

- [x] Users can search by trial title or NCT identifier.
- [x] Users can filter by recruiting status, country or location, trial phase,
      and criterion state.
- [x] Criterion-state filters distinguish no known conflicts, unresolved
      criteria, and Verified Conflicts using evidence-backed fields.
- [x] Filters operate over the complete retained candidate set before
      pagination and report the correct filtered total.
- [x] Canonical order remains stable after filtering; legacy score-bearing
      results remain ordered by descending persisted Relevance Score.
- [x] No therapy category, inferred modality group, or model-generated decision
      filter is available.
- [x] Shortlist selection uses stable candidate identity and survives
      filtering, criterion expansion, and focused detail navigation during the
      page session.
- [x] Empty filtered results explain that no candidates match the active
      filters and offer a clear reset action.
- [x] Pagination and filter controls preserve accessible names, visible active
      state, deterministic cursors, and polite result-count announcements.
- [x] Behavioral tests cover filter-before-pagination, stable ordering,
      shortlist persistence, empty filters, and removal of the obsolete
      grouping utilities from the presentation path.
