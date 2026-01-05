# Molecular Tumor Board Worker

**Entry Point:** `workers/molecular-tumor-board/index.ts`

## Overview
Generates tumor board-style reports by combining pathology and genomics
documents via Gemini 3 Pro with Google Search grounding, with PHI anonymization
and credit gating.

## Workflow
1.  **Source detection:** Loads the latest ready pathology and genomics documents
    for the patient (document type inference uses inline `Document Type:` cues
    plus pathology/genomics heuristics).
2.  **Payment gating:** Charges `MOLECULAR_TUMOR_BOARD_CREDITS` (9) through the
    payment gate; the app surfaces 402 responses as `PaymentRequired` prompts.
3.  **Task enqueue:** Writes an `ai_tasks` row (`taskType: molecular_tumor_board`)
    and a `molecular_tumor_board_reports` record, then enqueues
    `polaris-molecular-tumor-board`.
4.  **Analysis Execution:** Invokes `gemini-3-pro-preview` with the `googleSearch` tool
    enabled. The prompt includes a dedicated **Pathway Analysis** section that maps
    reported alterations to oncogenic pathways (e.g., MAPK, PI3K) with functional
    effect tables and narrative explanations.
    - Anonymizes PHI before sending.
    - Waits for the full generation (high reasoning effort) and saves the result.
5.  **Finalization:** Marks the task/report as completed or failed, finalizes the
    payment record, emits metrics, and caches the run by input hash to avoid
    double billing on identical inputs.

## Queues
- **Consumer:** `polaris-molecular-tumor-board`

## Key Bindings
- `DB`: Reads document sources and persists `ai_tasks` /
  `molecular_tumor_board_reports`.
- `GEMINI_API_KEY`: Required for Gemini API (Pro model + Search tool).
- Metrics: Uses the shared metrics dispatcher for run timing and errors.

## Notes
- Reuses prior completed reports when the pathology/genomics text, agent,
  language, and prompt version hash match.
- Language selection flows through `resolveEffectiveAiLanguageResolution` on the
  app side; the worker also normalizes queue language and applies a language
  guardrail.
