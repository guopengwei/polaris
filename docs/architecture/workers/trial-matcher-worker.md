# Trial Matcher Worker

**Entry Point:** `workers/trial-matcher/index.ts`

## Overview
Matches patients to ClinicalTrials.gov records.

## Logic
- **Batch Processing:** Screens trials in batches to optimize token usage.
- **Chain-of-Thought:** Uses reasoning steps to determine eligibility (Inclusion/Exclusion criteria).
- **Ranking:** Sorts matches by relevance and geographical proximity using tiered location matching (city/region/country).
- **Hardened Concurrency**: Enforces a single active matching job per patient to prevent race conditions and duplicate assessments.
- **Robust Retry Logic**: Implements exponential backoff for failed queue jobs (up to 5 attempts) to handle transient API failures.
- **De-duplication**: Uses unique constraints in the database to prevent duplicate matches for the same patient/NCT ID.
- **Deep Research Integration**: Supports retrieving trial details from both standard matches and deep research trials.

## Queues
- **Consumer:** `polaris-trial-matching`
- **Telemetry:** Records `queue.job` metrics for assessments and matching runs.
