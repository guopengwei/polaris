# Document Worker

**Entry Point:** `workers/doc/index.ts`

## Overview
The Document Worker is an asynchronous processor responsible for ingesting, analyzing, and extracting data from uploaded medical records. It runs primarily off the `polaris-documents` queue.

## Workflow
1.  **Trigger:** Receives a message from the queue containing a `documentId` and `fileKey`.
2.  **Download:** Fetches the binary file from R2.
3.  **Validation:** Verifies MD5/SHA-256 checksums.
4.  **OCR & Extraction:** Uses Google Gemini (`gemini-3-flash-preview`) to extract text and structured data (biomarkers, timeline events, clinical implications, and report dates). It infers document type from inline `Document Type:` cues plus pathology/genomics/radiology heuristics.
5.  **Intelligent De-duplication:** The extraction process is aware of the patient's existing context (previous biomarkers and timeline events) and is instructed to avoid re-extracting findings that are already recorded or merely referenced for comparison.
6.  **PHI Redaction:** The Gemini prompt includes explicit instructions to redact Protected Health Information (PHI) from its output while preserving clinical accuracy and terminology.
7.  **Standardization & Flagging:** Lab values are automatically converted to SI units via **Biomarker Unit Standardization**. The system flags values that fall outside *either* the minimum or maximum reference bounds.
8.  **Persistence:** Saves extracted markdown/summary and derived structured insights to D1. This includes backfilling the `documentDate` if not already set. Performs a final cross-document de-duplication check before saving to ensure data integrity. Findings (biomarkers, timeline events) are automatically aligned with the document date to ensure chronological consistency. For **Proxy Patients**, credit consumption is redirected to the owning caregiver via `resolveBillingUserId`.
9.  **Candidate Snapshot Refresh**: Triggers a global refresh of the candidate's health snapshot (demographics, clinical entities, timeline, biomarkers) via `refresh_candidate_snapshot` to ensure downstream AI features use the latest structured context. Snapshots use **smart truncation** (24k char budget) and include historical biomarker readings to surface trends.
10. **Telemetry**: Records `queue.job` metrics (duration, attempts, status) to the Analytics Engine for pipeline reliability tracking.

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
