# Deep Search Worker

**Entry Point:** `workers/deep-search/index.ts`

## Overview
Performs comprehensive medical research based on patient queries. It implements a multi-step "agentic" workflow.

## Process
1.  **Query Refinement:** Clarifies the user's research question.
2.  **Literature Search:** Uses external APIs (or internal embeddings) to find relevant medical literature.
3.  **Synthesis:** Aggregates findings into a coherent report.
4.  **Citations:** Links claims back to source documents.
5.  **PDF Generation:** Enqueues a job to `polaris-report-pdf` to generate a professional PDF version of the literature synthesis.

## Queues
- **Consumer:** `polaris-deep-search-tasks`

## Scaling
Long-running tasks are split into sub-steps to avoid Worker CPU time limits.
