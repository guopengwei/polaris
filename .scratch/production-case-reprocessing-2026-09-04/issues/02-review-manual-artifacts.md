# 02 — Review manual document and trial artifacts

Status: wontfix

Thirty-two documents across three patients are intentionally in
`manual_review`, including fourteen records that the latest document worker
reclassified during recovery. One additional resolved case exhausted five
bounded current-version trial-assessment retries.

Use open attention events with these deterministic prefixes in the
authenticated workflow:

- `case-reprocess:20260904:documents:` for document review;
- `case-reprocess:20260904:trial:` for the trial-assessment exception.

Completion criteria:

- Each document is reviewed and either corrected/approved through the product
  workflow or retained with a documented reason; no database-only promotion.
- If approved document changes alter a patient snapshot, current analyses are
  regenerated and their prompt/schema versions, freshness, and PDFs verified.
- The trial exception is reviewed for unsupported or contradictory inputs; a
  new assessment is requested only after the input issue is corrected.
- Attention events are cleared only after the corresponding review is complete.

## Comments

- 2026-09-04: Created from the production reprocessing completion audit.
- 2026-09-04: Closed without clinical mutation after the operator instructed
  the maintenance run to ignore these cases.
