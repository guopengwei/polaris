# Smart Merge Recovered Report Design

## Context

Polaris currently treats each uploaded file as one document. The documents page
allows multi-file upload, but each selected PDF/image is stored as a separate
`documents` row, gets its own `document_processing_jobs` row, and is analyzed
independently by the document ingestion worker.

Patients and caregivers often photograph multi-page medical reports one page at
a time. Today those page photos become separate records, which fragments the
clinical summary, timeline, biomarkers, and later report generation. This
feature adds an explicit multi-page upload mode that recovers those photos into
one user-facing report.

## Goals

- Add an explicit "Multi-page report" upload mode for photographed reports.
- Let users upload, review, reorder, and remove up to 15 image pages before
  submitting the report.
- Charge once per recovered report, not once per page.
- Show one recovered report in the normal documents UI.
- Keep raw page photos hidden from normal patient/caregiver document lists.
- Preserve raw pages for support, audit, debugging, and reprocessing.
- Reuse the existing document insights, structured extraction, timeline, and
  biomarker persistence paths where practical.
- Leave the current single-file upload and ingestion behavior intact.

## Non-Goals

- Do not silently merge normal multi-file uploads in the first release.
- Do not infer page order automatically in the first release.
- Do not show raw page photos as independent documents in normal document lists.
- Do not support mixed PDFs and images in one recovered report in the first
  release.
- Do not bill per page.
- Do not redesign the document detail page beyond showing recovered-report
  metadata and status where needed.

## Product Model

The upload panel gets a mode switch:

- `Single document`: the current PDF/JPEG/PNG upload behavior.
- `Multi-page report`: a new explicit recovery flow for image pages.

In multi-page mode, users add 2 to 15 image files. The UI preserves the order in
which photos are selected or captured, then shows a review step with thumbnails.
Users can reorder pages and remove mistakes before submitting.

After submission, the normal UI shows one document: the recovered report. The
raw photos are source artifacts attached to that recovered report. They are
available only through support/admin/debug surfaces and reprocessing tools.

The recovered report should carry metadata such as:

- page count
- recovery batch id
- source upload mode
- original file names
- page quality warnings
- recovery status
- recovery model/provider metadata

## Data Model

Add a `document_recovery_batches` table.

Fields:

- `id`: primary key UUID.
- `patient_id`: patient user id.
- `recovered_document_id`: visible `documents.id` created for the merged
  report.
- `uploaded_by`: actor user id.
- `source_type`: source surface, such as `upload` or `patient_upload_link`.
- `status`: `queued`, `processing`, `completed`, `failed`, or
  `needs_manual_review`.
- `page_count`: integer from 2 to 15.
- `language`: AI output language.
- `priority`: `standard` or `high`.
- `payment_record_id`: nullable payment record reference if available.
- `last_error`: nullable text.
- `recovery_metadata`: JSON text for model, provider, warning, and confidence
  data.
- `queued_at`, `started_at`, `completed_at`, `created_at`, `updated_at`.

Add a `document_recovery_pages` table.

Fields:

- `id`: primary key UUID.
- `batch_id`: recovery batch id.
- `patient_id`: patient user id.
- `page_number`: one-based ordered page number.
- `storage_key`: R2 key for the raw page image.
- `checksum`: SHA-256 hash of the page image.
- `content_type`: image MIME type.
- `size_bytes`: file size.
- `original_file_name`: original uploaded file name.
- `quality_metadata`: JSON text for warnings such as low resolution, blur, or
  unreadable page.
- `created_at`, `updated_at`.

Do not create normal `documents` rows for raw page images. Only the recovered
report gets a visible `documents` row, using a new `sourceType` such as
`recovered_report`.

## Upload Flow

Add a sibling authenticated route for recovered-report uploads:

`POST /api/documents/recovered-reports`

For public managed-patient upload links, add the matching public route:

`POST /api/managed-patient-upload-links/:token/recovered-reports`

The current `/api/documents` single-file action should keep its existing request
shape and behavior. Both recovered-report routes call a dedicated recovery
upload service instead of adding multipage branching to the current
single-document upload service.

Submission flow:

1. Validate the actor can upload for the target patient.
2. Parse ordered image pages from the form data.
3. Validate page count is between 2 and 15.
4. Validate each page MIME type, size, and file signature.
5. Reject duplicate pages within the same batch by checksum.
6. Resolve billing user, AI language, UI language, source type, and metadata.
7. Reserve one `document_ingestion` payment for the recovered report.
8. Store raw page images in R2 under recovery-specific keys.
9. Create one visible `documents` row for the recovered report with status
   `pending`.
10. Create `document_recovery_batches` and `document_recovery_pages` rows.
11. Create one `document_processing_jobs` row for the recovered document with
    `jobType = "recover_multipage_report"`.
12. Queue a recovery message.

Any validation failure must happen before payment reservation. Any failure after
payment reservation must refund the single reserved charge where the existing
payment service allows it.

## Recovery Worker

Reuse the existing `DOCUMENT_QUEUE` binding and add a second accepted queue
message shape for recovered reports. Existing ingestion messages remain valid.
New messages should include `type: "multipage_recovery"`, `batchId`,
`recoveredDocumentId`, `patientId`, `pageCount`, `language`, `priority`,
`traceId`, and `queuedAt`.

Create one `document_processing_jobs` row for the visible recovered document
with `jobType = "recover_multipage_report"`. The document worker branches on
the queue message type and routes recovery messages to the recovery worker path.

Worker flow:

1. Mark the recovery batch and visible document as `processing`.
2. Load page images from R2 in `page_number` order.
3. Send all page images to Gemini in one request with instructions to recover a
   single coherent medical report in the supplied page order.
4. Ask the model to return the same shape expected by document ingestion:
   assistant quick take, structured markdown, document type, and warnings.
5. Persist one `document_insights` row for the visible recovered document.
6. Run existing structured extraction against the merged markdown.
7. Persist timeline events, document entities, biomarkers, and related
   structured rows using the recovered document id.
8. Mark the visible document `ready` when recovery and structured persistence
   succeed.
9. Mark the visible document `manual_review` when recovery is partial,
   low-confidence, or has unreadable/missing pages.
10. Mark the batch and job `failed` only when no useful recovered report can be
    produced.

The recovery worker should reuse existing helpers for markdown parsing,
document type detection, structured extraction, persistence, metrics, and
payment finalization where practical. If reuse would make the current document
worker too broad, move shared post-ingestion logic into a focused service.

## Prompt Requirements

The recovery prompt must be explicit that:

- Pages are supplied in the user's reviewed order.
- The output is one recovered report, not separate page summaries.
- Page numbers may be referenced only for warnings or audit notes.
- Clinical facts must not be invented to bridge missing or unreadable pages.
- PHI redaction requirements match the existing document ingestion prompt.
- The response must preserve document section order when possible.
- The response must include page-level warnings for unreadable, cropped, blurry,
  duplicate, or likely unrelated pages.

## UX

The documents upload panel should use a segmented control for upload mode. In
multi-page mode:

- The file picker accepts image MIME types only.
- The drop/capture area supports multiple images.
- A stable ordered thumbnail grid appears after selection.
- Users can move pages earlier/later and remove pages.
- The submit action is disabled until at least 2 valid pages are present.
- The cap is 15 pages.
- The upload list shows one recovered-report row, not one row per page.

Progress labels should map to the batch lifecycle:

- `Uploading pages`
- `Recovering report`
- `Analyzing report`
- `Ready`
- `Needs review`
- `Failed`

Patient and caregiver document lists should show the recovered report with its
title, document type, status, page count, and upload date. They should not show
hidden source pages.

## Support And Audit

Support/admin views may expose recovery internals:

- recovery batch id
- raw page list
- ordered page numbers
- original file names
- source image previews/downloads
- recovery prompt/model metadata
- page warnings
- retry/reprocess controls

Audit entries should record that a recovered report was uploaded, how many pages
were included, who uploaded it, and whether recovery completed or required
manual review. Raw page storage keys should be available to authorized support
tools but not exposed in patient-facing responses.

## Error Handling

- Too few pages, too many pages, unsupported image type, oversized image, invalid
  file signature, and duplicate page errors fail before billing.
- If any page fails R2 storage after billing, delete any stored pages, refund the
  reserved charge, and return a normal upload error.
- If database persistence fails after page storage, delete stored pages, refund
  the reserved charge, and return a normal upload error.
- If queue enqueue fails, mark the recovered document and batch failed, clean up
  raw pages where appropriate, refund the charge, and return a retryable upload
  error.
- If AI recovery succeeds with warnings, keep the recovered report and mark it
  `manual_review` instead of hiding the upload.
- If AI recovery returns no useful content, mark the batch and visible document
  failed and expose a retry path to support.

## Billing

Billing is tied to the recovered report, not page count. One accepted recovery
batch consumes one document-ingestion charge while the page count remains within
the 15-page cap.

The payment reservation should use the recovered document's
`document_processing_jobs.id` so completion, failure, refund, and retry behavior
can reuse the existing job-payment path. The recovery batch should store the
returned payment record id when the payment service returns one. The first
implementation should avoid charging again when a support user retries recovery
for the same batch.

## Phase 2: Automatic Suggestions

After explicit mode ships, normal image uploads can detect possible merge
candidates. Examples:

- Several image uploads are selected together.
- Filenames or capture timestamps suggest page sequence.
- OCR/model signals detect repeated headers, patient/date/report identifiers, or
  explicit page numbers.

The UI may suggest: "These look like pages from one report. Merge them?" The
system should not silently merge records. Accepted suggestions should create the
same recovery batch and page model used by explicit mode.

## Testing

Focused tests should cover:

- Multi-page mode requires 2 to 15 pages.
- Only supported image types are accepted in multi-page mode.
- Duplicate pages within a batch are rejected before billing.
- One recovered report upload creates one visible `documents` row.
- Raw pages are stored in recovery tables and do not appear in normal document
  list queries.
- Billing is reserved once per recovered report, not once per page.
- Failures after billing refund the single reserved charge.
- Recovery queue payloads preserve reviewed page order.
- Successful recovery writes one `document_insights` row for the recovered
  document.
- Structured extraction runs against merged markdown and persists rows using the
  recovered document id.
- Low-confidence or partial recovery marks the visible document
  `manual_review`.
- Patient upload links can submit recovered reports without exposing raw source
  pages.
- Support/debug services can retrieve source pages for authorized users.
