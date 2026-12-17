import type { WorkflowStep } from "cloudflare:workers";
import { runDocumentStep } from "@workers/shared/staging-maintenance";
import { failWorkflowExecution, workflowInstanceId } from "./dispatch";
import type { DocumentWorkerEnv } from "./index";
import {
  ReservedAttemptFailure,
  releaseForRetry,
  reserveExecution,
  runReservedDocument,
} from "./workflow-run";

export async function executeDocumentWorkflow(
  env: DocumentWorkerEnv,
  event: { payload: { jobId: string; generation: number }; instanceId: string },
  step: Pick<WorkflowStep, "do" | "sleep">,
) {
  const { jobId, generation } = event.payload;
  if (event.instanceId !== workflowInstanceId(jobId, generation))
    throw new Error("document_instance_mismatch");
  let repeats = 0;
  let capacityWaits = 0;
  let failedAttempt: number | undefined;
  for (let turn = 0; ; turn++) {
    const state = await runDocumentStep(env, step, `capacity-${turn}`, () =>
      reserveExecution(env, jobId, generation, capacityWaits),
    );
    if (state === "done") return;
    if (state === "expired") break;
    if (state === "waiting" || typeof state === "object") {
      capacityWaits++;
      // A Workflow started on the previous release can replay its saved string.
      await step.sleep(
        `wait-${turn}`,
        state === "waiting" ? "5 seconds" : state.waitMs,
      );
      continue;
    }
    const outcome = await runDocumentStep(
      env,
      step,
      `extract-and-publish-v1-${repeats}`,
      async () => {
        try {
          await runReservedDocument(env, jobId, generation);
          return { state: "complete" as const, delay: 0 };
        } catch (error) {
          if (!(error instanceof ReservedAttemptFailure)) throw error;
          const delay =
            repeats === 0
              ? await releaseForRetry(
                  env,
                  jobId,
                  generation,
                  error.attempt,
                  error.failure,
                )
              : null;
          return delay === null
            ? { state: "failed" as const, delay: 0, attempt: error.attempt }
            : { state: "retry" as const, delay };
        }
      },
      { retries: { limit: 1, delay: "5 seconds" }, timeout: "12 minutes" },
    );
    if (outcome.state === "failed") {
      failedAttempt = outcome.attempt;
      break;
    }
    if (outcome.state === "retry") {
      repeats++;
      await step.sleep("provider-backoff", outcome.delay);
      continue;
    }
    return;
  }
  await runDocumentStep(env, step, "settle-failure", () =>
    failWorkflowExecution(env, jobId, generation, failedAttempt),
  );
}
