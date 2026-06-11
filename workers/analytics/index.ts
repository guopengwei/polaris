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

type AnalyticsWorkerEnv = CostMonitorEnv &
  DocIngestionMonitorEnv &
  QueueReliabilityMonitorEnv &
  AnalyticsSmokeEnv &
  StreamingMonitorEnv;

type MonitorName = "cost" | "doc-ingestion" | "queue" | "smoke" | "stream";
type MonitorRunner = (env: AnalyticsWorkerEnv) => Promise<unknown>;

const FETCH_ROUTES: Record<
  string,
  { monitor: MonitorName; run: MonitorRunner }
> = {
  "/cost": { monitor: "cost", run: runCostCheck },
  "/doc-ingestion": {
    monitor: "doc-ingestion",
    run: runDocIngestionCheck,
  },
  "/queue": { monitor: "queue", run: runQueueReliabilityCheck },
  "/smoke": { monitor: "smoke", run: runSmokeMonitor },
  "/stream": { monitor: "stream", run: runStreamingCheck },
};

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

  console.warn("Unknown analytics cron trigger", { cron });
}

function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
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
    request: Request,
    env: AnalyticsWorkerEnv,
    _ctx: ExecutionContext,
  ) {
    const route = FETCH_ROUTES[normalizePath(new URL(request.url).pathname)];
    if (!route) {
      return new Response(JSON.stringify({ ok: false, error: "not_found" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      });
    }

    const summary = await route.run(env);
    return new Response(
      JSON.stringify({ ok: true, monitor: route.monitor, summary }, null, 2),
      {
        headers: { "content-type": "application/json" },
      },
    );
  },
};
