import { createAlertDispatcher } from "@workers/shared/alerts";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { createLogger } from "~/lib/observability/logger";
import {
  type AnalyticsSmokeEnv,
  type AnalyticsSmokeSummary,
  runAnalyticsSmokeCheck,
} from "./smoke-check";
import type { FetchLike } from "./utils";

export async function runSmokeMonitor(
  env: AnalyticsSmokeEnv,
  options: {
    fetchImpl?: FetchLike;
  } = {},
): Promise<AnalyticsSmokeSummary> {
  const logger = createLogger("analytics-smoke");
  const metrics = createMetricsDispatcher({
    dataset: (env as unknown as { METRICS?: AnalyticsEngineDataset }).METRICS,
    scope: "analytics",
    logger,
  });
  const alerts = createAlertDispatcher(env, logger, "analytics-smoke");

  return runAnalyticsSmokeCheck(env, {
    worker: "analytics-smoke",
    fetchImpl: options.fetchImpl,
    metrics,
    alerts,
    logger,
  });
}

export default {
  async scheduled(
    event: ScheduledEvent,
    env: AnalyticsSmokeEnv,
    _execution: ExecutionContext,
  ) {
    event;
    await runSmokeMonitor(env);
  },
  async fetch(
    _request: Request,
    env: AnalyticsSmokeEnv,
    _execution: ExecutionContext,
  ) {
    const summary = await runSmokeMonitor(env);
    return new Response(JSON.stringify({ ok: true, summary }, null, 2), {
      headers: { "content-type": "application/json" },
    });
  },
};
