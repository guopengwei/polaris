// Canonical llm_jobs worker IDs. Legacy names like "guideline-worker" and
// "second-opinion-worker" must be mapped to these identifiers before enqueue.
export const LLM_JOB_WORKERS = [
  "ai",
  "molecular-tumor-board",
  "guideline",
  "second-opinion",
  "trial-matcher",
  "pro-reports",
] as const;

export type LlmJobWorker = (typeof LLM_JOB_WORKERS)[number];

export const LLM_JOB_STATUSES = [
  "queued",
  "processing",
  "completed",
  "failed",
  "canceled",
] as const;

export type LlmJobStatus = (typeof LLM_JOB_STATUSES)[number];

export const LLM_JOB_PRIORITIES = ["background", "interactive"] as const;

export type LlmJobPriority = (typeof LLM_JOB_PRIORITIES)[number];

export type LlmJobMessage = {
  readonly version: 1;
  readonly jobId: string;
  readonly worker: LlmJobWorker;
  readonly jobType: string;
  readonly phase: string;
  readonly attempt: number;
  readonly traceId: string;
  readonly enqueuedAt: number;
};

export type LlmJobWriteGuard = {
  readonly jobId: string;
  readonly attempt: number;
  readonly traceId: string;
};
