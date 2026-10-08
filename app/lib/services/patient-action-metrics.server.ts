import { getRuntimeEnv } from "@workers/shared/bindings";
import { createMetricsDispatcher } from "@workers/shared/metrics";
export function recordPatientActionMetric(
  name: string,
  dimensions: Record<string, string | boolean>,
  values: Record<string, number>,
) {
  createMetricsDispatcher({
    dataset: getRuntimeEnv().METRICS,
    scope: "app",
  }).record(name, { dims: dimensions, values });
}
