# 02 — Replace the generic trial report shell with one ranked list

**What to build:** Replace the generic analysis-report presentation on clinical
trial pages with a compact, trial-specific shell and one vertically stacked
ranked list, while retaining the currently available result content and
actions through the shared results seam.

**Blocked by:** 01 — Establish the shared Clinical Trial Results Experience seam

**Status:** resolved

- [x] Clinical trial results no longer show the generic Simple or Clinical
      view toggle.
- [x] Clinical trial results no longer show Overview, Questions and actions,
      or Evidence and sources navigation or sections.
- [x] Results render as one canonical ranked list with no inferred therapy
      category headings.
- [x] The model-generated decision filter is removed from the result controls.
- [x] The separate “Open latest assessment” action card is not rendered in the
      trial-specific shell.
- [x] The page uses a compact condition-aware heading, one truthful execution
      status, one rerun action when permitted, and a restrained eligibility
      notice.
- [x] Existing selection, detail, and export actions remain usable until their
      dedicated redesign tickets replace them.
- [x] Patient, managed-patient, and support trial pages use the same shell while
      preserving their existing authorization boundaries.
- [x] Other report families retain their generic analysis-report workspace
      unchanged.
- [x] Route-level behavioral tests prove one visible results experience and
      the absence of the removed navigation and therapy categories.
