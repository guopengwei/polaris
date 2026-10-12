import type { Env } from "@workers/shared/bindings";
import type { WorkerContext } from "@workers/shared/context";
import { createMetricsDispatcher } from "@workers/shared/metrics";

export function recordTrialPerformance(
  context: WorkerContext<Env>,
  stage: string,
  values: Record<string, number>,
) {
  createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "trial-matcher",
    logger: context.logger,
  }).record("trial_performance", {
    dims: { stage },
    values,
    traceId: context.traceId,
    requestId: context.requestId,
  });
}
