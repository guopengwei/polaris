# Trial Matcher Worker

**Entry Point:** `workers/trial-matcher/index.ts`

## Overview
Matches patients to ClinicalTrials.gov records.

## Logic
- **Multi-Phase Pipeline:** Matches are processed in three phases (`search`, `assess`, `finalize`) to avoid Worker timeouts. Upon completion, a professional PDF report is enqueued for generation.
- **Batch Processing:** Screens trials in batches to optimize token usage.
- **Chain-of-Thought:** Uses reasoning steps to determine eligibility (Inclusion/Exclusion criteria).
- **Ranking:** Sorts matches by relevance and geographical proximity using tiered location matching (city/region/country).
- **Hardened Concurrency:** Enforces a single active matching job per patient to prevent race conditions and duplicate assessments.
- **KV Checkpointing:** Stores intermediate state (search terms, trial batches, results) in KV between queue steps.
- **Robust Retry Logic:** Implements exponential backoff for failed queue jobs (up to 5 attempts) to handle transient API failures.
- **Caching:** Avoids re-running matches if the patient context and parameters match a recent completed run.
- **De-duplication:** Uses unique constraints in the database to prevent duplicate matches for the same patient/NCT ID.
- **Deep Research Integration:** Supports retrieving trial details from both standard matches and deep research trials.
- **Lifecycle Management**: Uses the **Canonical LLM Job Runtime** (`llm_jobs`) for state tracking and is protected by the **Stuck-Job Sweeper**.

## Queues
- **Consumer:** `polaris-trial-matching`
- **AI Resilience:** Stuck trial matching tasks are automatically detected and re-queued via `trial-matcher/sweeper.ts`.
- **Telemetry:** Records `queue.job` metrics for assessments and matching runs.

## Key Bindings
- `DB`: Reads patient context and persists job status and matches.
- `APP_KV`: Stores `TrialMatchCheckpoint` data for multi-phase continuation.
- `TRIAL_MATCHING_QUEUE`: Used for enqueuing continuation messages.
