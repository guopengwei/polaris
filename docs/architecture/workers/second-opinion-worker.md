# Second Opinion Worker

**Entry Point:** `workers/second-opinion/index.ts`

## Overview
Provides an AI-generated "second opinion" by synthesizing the entire patient record and looking for overlooked diagnoses or alternative treatment options.

## Features
- **Standalone Execution**: Can now run independently based on the latest patient context snapshot, without requiring a baseline guideline analysis.
- **Hero UI**: Generates status updates for the frontend.
- **Focus Questions**: Allows users to ask specific questions (e.g., "Is this eligible for immunotherapy?").
- **Latest Context**: Always runs on the freshest patient data snapshot (`patient_context_snapshots`).

## Workflow
1.  **Trigger**: Receives a `patientId`, `guidelineId`, `contextHash`, and `questionHash`.
2.  **Snapshot Loading**: Fetches the patient snapshot by `contextHash`.
3.  **Guideline Content**: Resolves the NCCN guideline context for the requested `guidelineId`.
4.  **Analysis Context**: (Optional) Loads a baseline guideline analysis run if available; otherwise uses the snapshot summary as the clinical baseline.
5.  **Generation**: Invokes `gemini-3.1-pro-preview` to perform a comprehensive diagnostic review and answer focus questions.
6.  **Persistence**: Saves the resulting `SecondOpinionPayload` to `second_opinion_reports`.
7.  **PDF Generation**: Enqueues a job to `polaris-report-pdf` to generate a professional PDF version of the second opinion report.
8.  **Lifecycle Management**: Uses the **Canonical LLM Job Runtime** (`llm_jobs`) for state tracking and is protected by the **Stuck-Job Sweeper**.

## Queues
- **Consumer:** `polaris-second-opinion`
- **AI Resilience:** Stuck second opinion tasks are automatically detected and re-queued via `second-opinion/sweeper.ts`.

## Key Bindings
- `DB`: Reads patient context and persists reports.
- `GEMINI_API_KEY`: Required for Gemini API.
- `AI_QUEUE`: Used for enqueuing generation tasks.
