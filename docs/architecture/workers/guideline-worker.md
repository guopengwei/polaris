# Guideline Worker

**Entry Point:** `workers/guideline/index.ts`

## Overview
Analyzes patient data against NCCN (National Comprehensive Cancer Network) guidelines to provide treatment path recommendations.

## Workflow
1.  **Snapshot Loading:** Loads the latest patient context (staging, biomarkers, history).
2.  **Guideline Retrieval:** Fetches relevant NCCN markdown structures.
3.  **Matching:** Uses Google Gemini (`gemini-3.1-pro-preview`) to evaluate patient criteria against guideline logic.
4.  **Scoring:** Assigns a match score and generates a "scorecard".
5.  **PDF Generation:** Enqueues a job to `polaris-report-pdf` to generate a professional PDF version of the guideline scorecard.
6.  **Lifecycle Management**: Uses the **Canonical LLM Job Runtime** (`llm_jobs`) for state tracking and is protected by the **Stuck-Job Sweeper**.

## Queues
- **Consumer:** `polaris-guideline`
- **AI Resilience:** Stuck guideline analysis tasks are automatically detected and re-queued via `guideline/sweeper.ts`.
- **Telemetry**: Records `queue.job` metrics for analysis runs.

## Key Bindings
- `DB**: Reads patient snapshots and persists analysis results.
- `GEMINI_API_KEY**: Required for Gemini API.
- `GUIDELINE_QUEUE**: For background analysis.
