import { createLogger } from "~/lib/observability/logger";
import { type CostMonitorEnv, runCostCheck } from "./cost-monitor";
import {
  type DocIngestionMonitorEnv,
  runDocIngestionCheck,
} from "./doc-ingestion-monitor";
import {
  type QueueReliabilityMonitorEnv,
  runQueueReliabilityCheck,
} from "./queue-reliability-monitor";
import type { AnalyticsSmokeEnv } from "./smoke-check";
import { runSmokeMonitor } from "./smoke-monitor";
import {
  runStreamingCheck,
  type StreamingMonitorEnv,
} from "./streaming-monitor";

const diagnostics = createLogger("analytics-worker");

type AnalyticsWorkerEnv = CostMonitorEnv &
  DocIngestionMonitorEnv &
  QueueReliabilityMonitorEnv &
  AnalyticsSmokeEnv &
  StreamingMonitorEnv;

async function runAllSettled(
  runners: Array<() => Promise<unknown>>,
): Promise<void> {
  const results = await Promise.allSettled(runners.map((run) => run()));
  const failures = results.filter(
    (result): result is PromiseRejectedResult => result.status === "rejected",
  );
  if (failures.length > 0) {
    throw new AggregateError(
      failures.map((failure) => failure.reason),
      "One or more analytics monitors failed",
    );
  }
}

export async function runAnalyticsCron(
  cron: string,
  env: AnalyticsWorkerEnv,
): Promise<void> {
  if (cron === "0 * * * *") {
    await runCostCheck(env);
    return;
  }

  if (cron === "*/30 * * * *") {
    await runAllSettled([
      () => runQueueReliabilityCheck(env),
      () => runSmokeMonitor(env),
      () => runStreamingCheck(env),
    ]);
    return;
  }

  if (cron === "*/15 * * * *") {
    await runDocIngestionCheck(env);
    return;
  }

  diagnostics.warn("Unknown analytics cron trigger");
}

export default {
  async scheduled(
    controller: ScheduledController,
    env: AnalyticsWorkerEnv,
    _ctx: ExecutionContext,
  ) {
    await runAnalyticsCron(controller.cron, env);
  },
  async fetch(
    _request: Request,
    _env: AnalyticsWorkerEnv,
    _ctx: ExecutionContext,
  ) {
    // Operational monitors run only from scheduled events.
    return Response.json({ error: "not_found" }, { status: 404 });
  },
};
