import { LLM_JOB_WORKERS, type LlmJobWorker } from "~/lib/llm-jobs/definitions";
import { LLM_JOB_STATUSES } from "~/lib/llm-jobs/fsm";

// Canonical llm_jobs worker IDs. Legacy names like "guideline-worker" and
// "second-opinion-worker" must be mapped to these identifiers before enqueue.
export { LLM_JOB_STATUSES, LLM_JOB_WORKERS, type LlmJobWorker };

export type LlmJobStatus = (typeof LLM_JOB_STATUSES)[number];

export const LLM_JOB_PRIORITIES = ["background", "interactive"] as const;

export type LlmJobPriority = (typeof LLM_JOB_PRIORITIES)[number];

export type { LlmJobQueueMessage as LlmJobMessage } from "../queues";

export type LlmJobWriteGuard = {
  readonly requireLiveLease?: boolean;
  readonly jobId: string;
  readonly attempt: number;
  readonly traceId: string;
};

// Family work returns its decision while its execution fence is still active.
// Post-commit work (for example, dispatching a PDF) runs only after a winning write.
export type LlmJobDeliveryOutcome = (
  | { status: "completed"; resultRef?: string }
  | { status: "continued" }
  | { status: "failed"; code: string }
  | {
      status: "retry";
      code: string;
      delaySeconds?: number;
      incrementAttempt?: boolean;
    }
) & { afterCommit?: () => Promise<void> };
