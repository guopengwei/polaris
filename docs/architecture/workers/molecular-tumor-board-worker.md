# Molecular Tumor Board Worker

**Entry Point:** `workers/molecular-tumor-board/index.ts`

## Overview
Generates tumor board-style reports by combining pathology and genomics
documents via Gemini 3.1 Pro with Google Search grounding, with PHI anonymization
and credit gating.

## Workflow
1.  **Source detection:** Loads the latest ready pathology and genomics documents
    for the patient (document type inference uses inline `Document Type:` cues
    plus pathology/genomics heuristics).
2.  **Payment gating:** Charges `MOLECULAR_TUMOR_BOARD_CREDITS` (9) through the
    payment gate; the app surfaces 402 responses as `PaymentRequired` prompts.
3.  **Task enqueue:** Writes an `llm_jobs` row (`taskType: molecular_tumor_board`)
    and a `molecular_tumor_board_reports` record, then enqueues
    `polaris-molecular-tumor-board`.
4.  **Two-Pass Analysis Execution:**
    - **Extraction Pass**: Invokes Gemini to extract structured facts (JSON) from OCR text (tumor context, specimen, assay, biomarkers, alterations).
    - **Narrative Pass**: Invokes `gemini-3.1-pro-preview` with the `googleSearch` tool enabled, using the structured JSON as a guide. The prompt includes a dedicated **Pathway Analysis** section and a **Patient-Friendly Bottom Line**.
    - **PHI Anonymization**: All patient identifiers are scrubbed before sending to Gemini.
5.  **Quality Enforcement**:
    - Assesses report quality (word count, inline citations, reference counts). The `countReferences` helper supports multiple formats (e.g., `1.`, `1)`, `1-`).
    - If checks fail, performs a one-time automated regeneration with specific feedback.
    - Selects the best attempt based on a weighted quality score.
6.  **Finalization:** Marks the task/report as completed or failed, finalizes the
    payment record, emits metrics (`report.quality`), and caches the run by input hash.
    Enqueues a job to the `polaris-report-pdf` queue to generate a professional PDF.
    For **Proxy Patients**, credit charges are redirected to the owning caregiver via `resolveBillingUserId`.

## Viewer V2
The frontend features an upgraded report viewer (`MTB_VIEWER_V2`) that:
- Uses URL parameters (`section`) for state management and deep linking.
- Refined state management: avoids syncing the `section` parameter while in "simple" view mode to ensure a cleaner URL for patients.
- Provides a "simple" view mode with a high-level patient overview.
- Provides a "clinical" view mode with a **horizontal sticky navigation bar** for manual section switching.
- **Full Height Expansion**: Report cards expand to show the complete content without internal scrolling for improved readability.
- **Latest Only View**: Simplified the interface to always show the most recent report, removing the explicit history selection card.
- Supports printing with a dedicated layout and medical disclaimer.

## Queues
- **Consumer:** `polaris-molecular-tumor-board`
- **AI Resilience:** Integrated with the shared **Stuck-Job Sweeper**; stuck MTB tasks are automatically detected and re-queued via `molecular-tumor-board/sweeper.ts`.

## Key Bindings
- `DB`: Reads document sources and persists `llm_jobs` /
  `molecular_tumor_board_reports`.
- `GEMINI_API_KEY`: Required for Gemini API (Pro model + Search tool).
- Metrics: Uses the shared metrics dispatcher for run timing and errors.

## Notes
- Reuses prior completed reports when the pathology/genomics text, agent,
  language, and prompt version hash match.
- Language selection flows through `resolveEffectiveAiLanguageResolution` on the
  app side; the worker also normalizes queue language and applies a language
  guardrail.
