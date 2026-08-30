import { LLM_JOB_WORKERS, type LlmJobWorker } from "~/lib/llm-jobs/definitions";
import { LLM_JOB_STATUSES } from "~/lib/llm-jobs/fsm";

// Canonical llm_jobs worker IDs. Legacy names like "guideline-worker" and
// "second-opinion-worker" must be mapped to these identifiers before enqueue.
export { LLM_JOB_STATUSES, LLM_JOB_WORKERS, type LlmJobWorker };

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
  readonly dispatchGeneration: number;
  readonly traceId: string;
  readonly enqueuedAt: number;
};

export type LlmJobWriteGuard = {
  readonly jobId: string;
  readonly attempt: number;
  readonly traceId: string;
};
