import type { InferSelectModel } from "drizzle-orm";
import type { llmJobs } from "~/lib/database/schema";
import { isKnownLlmJobWorker } from "~/lib/llm-jobs/definitions";
import { createLogger } from "~/lib/observability/logger";
import {
  redactForLogging,
  safeErrorDescriptor,
} from "~/lib/observability/redaction";

const diagnostics = createLogger("llm-job-mirror");

export type LlmJobRow = InferSelectModel<typeof llmJobs>;

type LlmJobMirrorPayload = {
  readonly job: LlmJobRow;
};

export type LlmJobMirror = {
  readonly onCreated?: (payload: LlmJobMirrorPayload) => Promise<void> | void;
  readonly onClaimed?: (payload: LlmJobMirrorPayload) => Promise<void> | void;
  readonly onCompleted?: (payload: LlmJobMirrorPayload) => Promise<void> | void;
  readonly onFailed?: (payload: LlmJobMirrorPayload) => Promise<void> | void;
  readonly onRescheduled?: (
    payload: LlmJobMirrorPayload,
  ) => Promise<void> | void;
  readonly onCanceled?: (payload: LlmJobMirrorPayload) => Promise<void> | void;
};

export type LlmJobMirrorErrorMode = "log" | "throw";

export type LlmJobMirrorInvokeOptions = {
  readonly mode?: LlmJobMirrorErrorMode;
  readonly logger?: Pick<Console, "error">;
  readonly onError?: (input: {
    readonly hookName: keyof LlmJobMirror;
    readonly job: LlmJobRow;
    readonly error: unknown;
  }) => void;
};

export async function invokeLlmJobMirrorHook(
  mirror: LlmJobMirror | undefined,
  hookName: keyof LlmJobMirror,
  payload: LlmJobMirrorPayload,
  options: LlmJobMirrorInvokeOptions = {},
): Promise<void> {
  const hook = mirror?.[hookName];
  if (!hook) {
    return;
  }

  try {
    await hook(payload);
  } catch (error) {
    options.onError?.({
      hookName,
      job: payload.job,
      error,
    });

    if (options.mode === "throw") {
      throw error;
    }

    const logger = options.logger ?? diagnostics;
    logger.error("LLM job mirror hook failed", {
      ...redactForLogging({ jobId: payload.job.id }),
      hookName,
      worker: isKnownLlmJobWorker(payload.job.worker)
        ? payload.job.worker
        : "unknown",
      failureType: safeErrorDescriptor(error).name,
    });
  }
}
