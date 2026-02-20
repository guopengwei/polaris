# TDD: Trial Matcher Overhaul (Multi-Phase Architecture)

| Status        | Implemented |
| :---          | :--- |
| **Author(s)** | Codex |
| **Created**   | 2026-02-20 |
| **Updated**   | 2026-02-20 |

## 1. Introduction
The clinical trial matching process is a complex, multi-step workflow involving search term extraction, searching external APIs (ClinicalTrials.gov), pre-assessment filtering, and detailed LLM-based eligibility assessment. For large trial sets, this process can exceed Cloudflare Worker CPU limits and HTTP timeouts.

This overhaul refactors the trial matcher into a resilient, multi-phase asynchronous pipeline.

### 1.1 Goals
* **Reliability**: Break down the process into smaller, manageable phases to avoid timeouts.
* **Resiliency**: Use Cloudflare Queues for automatic retries and KV for checkpointing state.
* **Transparency**: Provide granular progress tracking (percent and phase) to the user.
* **Efficiency**: Implement a caching layer to avoid redundant matching runs for the same patient context.
* **Cost Optimization**: Use faster/cheaper models (`gemini-3-flash-preview`) for the search and filtering phase.

### 1.2 Non-Goals
* Real-time synchronous matching (the process remains asynchronous via queues).
* Changing the core eligibility assessment logic (the engine's assessment logic remains similar but is now batched).

## 2. Proposed Solution
1. **Multi-Phase Pipeline**: Split the matching into three distinct phases:
    - `search`: Extract terms, search CT.gov, and store provisional matches.
    - `assess`: Batch assess trials using the LLM in one or more queue steps.
    - `finalize`: Build final records and update the job status.
2. **State Management**: Use Cloudflare KV to store a `TrialMatchCheckpoint` between phases.
3. **Queue Continuations**: Use "continuation messages" in the trial matching queue to trigger the next phase or batch.
4. **Progress Computation**: Derivce a 0-100% progress score based on the current phase and the number of trials assessed.
5. **Caching**: Check for existing "completed" jobs with the same `contextHash` before triggering a new run.

## 3. Detailed Design

### 3.1 Phase Orchestration
The `TrialMatcherWorker` consumes the `polaris-trial-matching` queue.

- **Search Phase**: 
  - Extracted from `engine.runSearchPhase`.
  - Generates `TrialSearchTerms`.
  - Fetches trials from ClinicalTrials.gov.
  - Writes "provisional" heuristic matches to D1 immediately (so the user sees *something*).
  - Saves a checkpoint to KV.
  - Enqueues the first `assess` batch.
- **Assess Phase**:
  - Loaded via `engine.runAssessBatch`.
  - Takes a batch of trials (e.g., 5-10) and assesses them against the patient context.
  - Updates the KV checkpoint with new results.
  - Increments `job.matchCount` in D1 for live progress.
  - Enqueues the next `assess` batch or the `finalize` phase.
- **Finalize Phase**:
  - Extracted from `engine.runFinalizePhase`.
  - Combines all assessments (LLM + deferred).
  - Replaces the provisional matches in D1 with finalized, enriched records.
  - Cleans up the KV checkpoint and marks the job as `completed`.

### 3.2 Data Model
**KV Checkpoint Structure (`TrialMatchCheckpoint`)**:
```typescript
{
  searchTerms: TrialSearchTerms;
  trials: ClinicalTrial[];
  pendingAssessments: { index: number; trialKey: string }[];
  assessmentBatches: TrialAssessmentRequest[][];
  assessedResults: Record<string, TrialAssessment>;
  currentBatchIndex: number;
  contextSummary: string;
  contextHash: string;
  language: string;
  patientId: string;
  // ... search overrides and limits
}
```

**Job Progress Mapping**:
- `pending`: 3% (waiting)
- `queued`: 5% (waiting)
- `processing` (search): 10-40% (searching)
- `processing` (assess): 40-95% (analyzing) - based on `liveMatchCount / assessmentLimit`
- `processing` (finalize): 95-99% (saving)
- `completed`: 100% (done)

### 3.3 Database Optimization
The `replaceTrialMatches` function was updated to use a `DELETE` + `INSERT` pattern instead of a large `NOT IN` clause, avoiding D1 parameter limits (max 100) when updating large sets of trials.

## 4. Considerations

### 4.1 Security
- KV checkpoints are stored with a 1-hour TTL.
- Checkpoints contain patient summaries (PHI); ensure the KV namespace is restricted and the worker handles data securely.
- Job payments are finalized only in terminal states (`completed` or `failed`).

### 4.2 Performance
- Breaking the job into phases adds queue overhead but significantly improves reliability for large matching requests (up to 100 trials).
- Caching avoids expensive API and LLM calls for repeated requests.

### 4.3 Cost
- Switching to `gemini-3-flash-preview` for the search phase reduces cost while maintaining performance for keyword/term extraction.

## 5. Migration Strategy
- The `TrialMatcherWorker` includes a legacy fallback if phase metadata is missing from the queue message, ensuring compatibility during rollout.
- No database schema changes were required as existing columns (`status`, `matchCount`, `metadata`) are reused.

## 6. Alternatives Considered
- **Single-Phase with larger timeout**: Rejected because 30s is often not enough for 50+ LLM assessments.
- **Durable Objects**: Considered for state management, but KV + Queues is simpler to implement and scales well for this batch-oriented workflow.
