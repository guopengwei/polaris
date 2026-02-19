# Document Worker

**Entry Point:** `workers/doc/index.ts`

## Overview
The Document Worker is an asynchronous processor responsible for ingesting, analyzing, and extracting data from uploaded medical records. It runs primarily off the `polaris-documents` queue.

## Workflow
1.  **Trigger:** Receives a message from the queue containing a `documentId` and `fileKey`.
2.  **Download:** Fetches the binary file from R2.
3.  **Validation:** Verifies MD5/SHA-256 checksums.
4.  **OCR & Extraction:** Uses Google Gemini (`gemini-3-flash-preview`) to extract text and structured data (biomarkers, timeline events, clinical implications) and infers document type from inline `Document Type:` cues plus pathology/genomics/radiology heuristics. Explicitly preserves negative/normal biomarker results (e.g., wild-type, not detected) and germline findings. **Biomarker Unit Standardization** automatically converts lab values to SI units (mmol/L, µmol/L, g/L) based on the extracted unit.
5.  **Persistence:** Saves extracted markdown/summary (and derived structured insights like `clinicalImplications`) to D1.
6.  **Candidate Snapshot Refresh**: Triggers a global refresh of the candidate's health snapshot (demographics, clinical entities, timeline, biomarkers) via `refresh_candidate_snapshot` to ensure downstream AI features use the latest structured context. Snapshots use **smart truncation** (24k char budget) and include historical biomarker readings to surface trends.
7.  **Telemetry**: Records `queue.job` metrics (duration, attempts, status) to the Analytics Engine for pipeline reliability tracking.

## Queues
- **Consumer:** `polaris-documents`

## Key Bindings
- `R2`: Document storage.
- `DB`: Metadata and structured data storage.
- `GEMINI_MODEL`: `gemini-3-flash-preview` for extraction.

## Notes
- Document type predictions (value, source, model) are stored in
  `document_insights.insight_metadata` and reused by downstream pairing (e.g.,
  Molecular Tumor Board).
