import type { InferSelectModel } from "drizzle-orm";
import type { llmJobs } from "~/lib/database/schema";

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

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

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

    const logger = options.logger ?? console;
    logger.error("LLM job mirror hook failed", {
      hookName,
      jobId: payload.job.id,
      worker: payload.job.worker,
      error: getErrorMessage(error),
    });
  }
}
