# Queue And AI Operations Runbook

Use this runbook for stuck jobs, AI workflow failures, document processing
issues, or report-generation incidents.

## Scope

This runbook covers:

- document ingestion
- shared AI jobs
- guideline jobs
- second opinion jobs
- deep search
- trial matching
- molecular tumor board
- pro reports
- report PDF generation

## Core Operational Pattern

Every async workflow has four things you should identify before acting:

1. the status row or report row in D1
2. the queue used to start or continue work
3. the worker that owns execution
4. the user-facing polling endpoint or workspace view

## Key Queues And Owners

| Queue | Owner |
| --- | --- |
| `polaris-documents` | document worker |
| `polaris-ai-tasks` | shared AI worker |
| `polaris-guideline` | guideline worker |
| `polaris-second-opinion` | second opinion worker |
| `polaris-deep-search-tasks` | deep search worker |
| `polaris-trial-matching` | trial matcher |
| `polaris-molecular-tumor-board` | MTB worker |
| `polaris-pro-reports-queue` | pro reports worker |
| `polaris-report-pdf` | PDF worker |

## First Response Checklist

1. Identify the affected patient, report, or job id.
2. Determine whether the failure is isolated or systemic.
3. Inspect the owning worker and queue path.
4. Check whether a sweeper exists before doing manual intervention.
5. Avoid replaying work until you understand billing implications.

## Document Pipeline Issues

Symptoms:

- uploaded document never leaves processing state
- missing extraction text or markdown
- downstream AI features say there is insufficient context

Relevant code:

- `app/lib/services/document-storage.server.ts`
- `workers/doc/index.ts`
- `app/lib/database/schema.ts` tables for documents and document jobs

Recovery steps:

1. confirm the document row exists and binary landed in R2
2. inspect document job state in D1
3. use the local recovery/test harness if reproducing locally:

   ```bash
   pnpm queue:process
   pnpm queue:process-stuck
   ```

4. if a document needs reprocessing, use the relevant app/API reprocess flow
5. verify whether follow-on AI jobs were supposed to enqueue

## Guideline / Second Opinion / LLM Job Issues

Symptoms:

- job stuck in `queued` or `processing`
- UI polling never resolves
- analysis report exists but PDF never appears

Relevant code:

- `workers/shared/llm-jobs/runtime.ts`
- `workers/shared/llm-jobs/sweeper.ts`
- `workers/guideline/**`
- `workers/second-opinion/**`
- `app/lib/services/llm-jobs.server.ts`

Recovery steps:

1. inspect whether runtime-v2 flags are enabled for the affected worker
2. inspect the relevant D1 job row
3. wait for the worker's scheduled sweeper if the staleness window has not yet
   elapsed
4. if dead-letter replay is needed for guideline jobs:

   ```bash
   pnpm queue:replay:guideline-dead-letters
   ```

5. confirm whether payment/credit state needs refund or completion adjustment

## Deep Search Issues

Symptoms:

- report created but rounds do not advance
- final report missing despite completed rounds
- citation rendering is incomplete

Relevant code:

- `app/lib/services/deep-search-worker.server.ts`
- `workers/deep-search/**`
- deep search report/round/citation tables

Recovery steps:

1. inspect the report row and current round count
2. confirm the deep search queue is bound
3. verify whether the patient snapshot is valid and current
4. inspect whether the PDF queue follow-up was enqueued

## Trial Matching Issues

Symptoms:

- no trial results after trigger
- single-trial assessment does not update
- trial PDF missing

Relevant code:

- `app/lib/services/trial-matching.worker.server.ts`
- `workers/trial-matcher/**`

Recovery steps:

1. inspect the trial job row
2. confirm runtime flags and queue bindings
3. check checkpoint state if partial progress occurred
4. verify PDF follow-up if matching completed

## Molecular Tumor Board Issues

Symptoms:

- task remains queued or processing for too long
- report markdown is present but cleanup/rendering is poor
- source document identification failed

Relevant code:

- `app/lib/services/molecular-tumor-board.server.ts`
- `workers/molecular-tumor-board/**`

Recovery steps:

1. verify pathology and genomics source documents exist
2. inspect the task summary row
3. wait for or inspect the MTB sweeper
4. confirm the PDF queue follow-up

## Pro Reports And PDF Issues

Relevant code:

- `workers/pro-reports/**`
- `workers/pdf/**`
- `app/lib/services/report-pdf.server.ts`

If report generation completed but no PDF exists:

1. inspect the report row for `pdfKey`
2. confirm the PDF queue is bound and consumed
3. inspect the PDF worker logs and template path
4. verify R2 write success

## Billing Precautions During Recovery

Before manually replaying or re-triggering a paid flow, inspect:

- `job_payment_records`
- credit balance / transaction state
- whether the original attempt was already charged or reserved

Relevant services:

- `app/lib/services/payment-gate.server.ts`
- `app/lib/services/credits.server.ts`
- `workers/shared/payment.ts`

## Verification After Recovery

After intervention:

1. confirm the user-facing status updates
2. confirm no duplicate rows or duplicate PDFs were created
3. confirm credit/payment state is correct
4. confirm notification or email follow-up behavior if applicable
5. record the incident in your operational notes
