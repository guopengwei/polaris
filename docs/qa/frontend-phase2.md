# Frontend Phase 2 · QA & Acceptance Criteria

_Last updated: 2025-02-19_

## Scope
Phase 2 introduces heavier document-management tooling: manual ingestion controls, priority management, audit exports, and richer detail views. This guide tracks validation criteria ahead of release.

## Acceptance Criteria

### 1. Manual Retry & Priority Controls
- [x] “Retry ingestion” button is visible for all documents and disabled while a request is in flight.
- [x] Successful retry enqueues a new job, resets status to `pending`, and surfaces a success chip in the UI.
- [x] Priority toggle flips between `standard` and `high`, persists in D1, and refreshes the badge without requiring a full page reload.
- [ ] Failed requests (queue missing / network error) display inline error copy without clearing previous state.

### 2. Audit Log Export
- [ ] CSV download is available via the “Export audit (CSV)” control within the revision panel.
- [ ] Export respects access control (only the document owner can download).
- [ ] Generated CSV includes header row and all audit entries ordered chronologically.
- [ ] Audit export handles characters requiring CSV escaping (commas, quotes, newlines).

- [ ] Failed requests (queue missing / network error) display inline error copy without clearing previous state.

### 3. Detail View Enhancements
- [x] Entity chips render for all extracted entities and mirror the table contents below.
- [x] Summary/full-text toggle switches between assistant quick take and OCR text without layout shifts.
- [x] Assistant quick take displays when an insight summary exists; hides otherwise.
- [x] Revision timeline shows newest entries first and gracefully empties when no audit data is available.
- [ ] Annotation composer supports optimistic add + error recovery without refreshing the page.

## Test Matrix

| Scenario | Environment | Steps | Expected |
| --- | --- | --- | --- |
| Retry success | Local worker with queue binding | Click “Retry ingestion” on a failed doc; monitor queue message | Success message, document status `pending`, new job row appended |
| Retry failure | Simulate missing queue binding | Remove `DOCUMENT_QUEUE`, click “Retry ingestion” | Inline error stating queue is misconfigured |
| Priority escalation | Document with `standard` priority | Toggle to high priority | Priority badge updates, job table reflects elevated priority |
| Priority downgrade | Document already high priority | Toggle back to standard | Priority badge shows standard; audit trail captures change |
| Audit export | Any document with audit entries | Click export button; open CSV | File downloads with correct filename; entries match UI |
| CSV escaping | Audit note containing comma/quote | Export file | Cell quoted correctly; no malformed rows |
| Annotation optimistic add | Ready document, summary mode | Add note with/without selection, disable network | Note appears immediately; on failure error banner shows and note remains editable |

## Automation & Coverage
- [x] Add Vitest service test for `enqueueDocumentRetry` handling missing queue and success path (mock queue).
- [ ] Extend integration test in `tests/documents.binary-ingest.test.ts` to assert priority requeues enqueue high-priority messages.
- [ ] Add React component test to verify error messaging for priority toggle (optional pending testing strategy).
- [x] Add service test for document annotations to validate validation/audit behaviour.

## Open Questions
- Should we surface queue retry count or next scheduled execution in the UI once the worker exposes that metadata?
- Do we need a PDF export alongside CSV for audit consumers? (Product decision)

## Sign-off Checklist
- [ ] Manual verification across Chrome/Safari/Firefox.
- [ ] Queue workers observed processing manual retries in staging.
- [ ] CSV sample attached to release notes.
