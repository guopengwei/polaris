# Trial Matcher Worker

**Entry Point:** `workers/trial-matcher/index.ts`

## Overview
Matches patients to ClinicalTrials.gov records.

## Logic
- **Batch Processing:** Screens trials in batches to optimize token usage.
- **Chain-of-Thought:** Uses reasoning steps to determine eligibility (Inclusion/Exclusion criteria).
- **Ranking:** Sorts matches by relevance and geographical proximity.

## Queues
- **Consumer:** `polaris-trial-matching`
- **Telemetry:** Records `queue.job` metrics for assessments and matching runs.
