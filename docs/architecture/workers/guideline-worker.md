# Guideline Worker

**Entry Point:** `workers/guideline/index.ts`

## Overview
Analyzes patient data against NCCN (National Comprehensive Cancer Network) guidelines to provide treatment path recommendations.

## Workflow
1.  **Snapshot Loading:** Loads the latest patient context (staging, biomarkers, history).
2.  **Guideline Retrieval:** Fetches relevant NCCN JSON structures.
3.  **Matching:** Uses Gemini 2.5 Pro to evaluate patient criteria against guideline logic.
4.  **Scoring:** Assigns a match score and generates a "scorecard".

## Queues
- **Consumer:** `polaris-guideline`
