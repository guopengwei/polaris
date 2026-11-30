import { createAlertDispatcher } from "@workers/shared/alerts";
import {
  createMetricsDispatcher,
  type MetricsDispatcher,
} from "@workers/shared/metrics";
import { createLogger } from "~/lib/observability/logger";
import {
  executeAnalyticsQuery,
  type FetchLike,
  notifyAnalyticsQueryFailure,
  parseNumber,
} from "./utils";

export type StreamingMonitorEnv = Env & {
  ANALYTICS_ACCOUNT_ID?: string;
  ANALYTICS_API_TOKEN?: string;
  STREAMING_ALERT_MAX_BYTES?: string;
  STREAMING_ALERT_MAX_DURATION_MS?: string;
};

export interface StreamingSummary {
  readonly windowHours: number;
  readonly maxBytes: number;
  readonly maxDurationMs: number;
  readonly alertTriggered: boolean;
}

const STREAMING_SQL_TEMPLATE = `
SELECT
  MAX(double2) AS max_bytes,
  MAX(double1) AS max_duration_ms
FROM polaris_metrics
WHERE (
    endsWith(index1, ':streaming_operation')
    OR endsWith(index1, ':streaming.operation')
  )
  AND timestamp >= NOW() - INTERVAL '{{WINDOW_HOURS}}' HOUR;
`.trim();

function resolveWindowHours(): number {
  return 6;
}

export function renderStreamingSql(windowHours: number): string {
  return STREAMING_SQL_TEMPLATE.replace(
    /{{WINDOW_HOURS}}/g,
    String(windowHours),
  );
}

export async function runStreamingCheck(
  env: StreamingMonitorEnv,
  options: {
    fetchImpl?: FetchLike;
    metrics?: MetricsDispatcher;
    alerts?: ReturnType<typeof createAlertDispatcher>;
    logger?: ReturnType<typeof createLogger>;
  } = {},
): Promise<StreamingSummary> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const logger = options.logger ?? createLogger("analytics-streaming");
  const metrics =
    options.metrics ??
    createMetricsDispatcher({
      dataset: (env as unknown as { METRICS?: AnalyticsEngineDataset }).METRICS,
      scope: "analytics",
      logger,
    });
  const alerts =
    options.alerts ?? createAlertDispatcher(env, logger, "analytics-streaming");

  const windowHours = resolveWindowHours();

  let rows: Array<{
    max_bytes: number | null;
    max_duration_ms: number | null;
  }> = [];
  try {
    rows = await executeAnalyticsQuery<{
      max_bytes: number | null;
      max_duration_ms: number | null;
    }>(env, renderStreamingSql(windowHours), fetchImpl);
  } catch (error) {
    await notifyAnalyticsQueryFailure({
      alerts,
      logger,
      worker: "analytics-streaming",
      error,
      context: { windowHours },
    });
    throw error;
  }

  const row = rows[0] ?? { max_bytes: 0, max_duration_ms: 0 };
  const maxBytes = row.max_bytes ?? 0;
  const maxDurationMs = row.max_duration_ms ?? 0;

  const byteLimit = parseNumber(
    env.STREAMING_ALERT_MAX_BYTES,
    100 * 1024 * 1024,
  );
  const durationLimit = parseNumber(
    env.STREAMING_ALERT_MAX_DURATION_MS,
    10 * 60 * 1000,
  );

  const alertTriggered = maxBytes > byteLimit || maxDurationMs > durationLimit;

  metrics.record("analytics.streaming_window", {
    dims: { windowHours },
    values: {
      maxBytes,
      maxDurationMs,
      byteLimit,
      durationLimit,
    },
  });

  if (alertTriggered) {
    await alerts.notify({
      worker: "analytics-streaming",
      severity: "warning",
      message: "Streaming monitor detected ingestion threshold breach.",
      context: {
        maxBytes,
        maxDurationMs,
        byteLimit,
        durationLimit,
      },
    });
  }

  logger.info("Streaming monitor run completed", {
    windowHours,
    maxBytes,
    maxDurationMs,
    alertTriggered,
  });

  return {
    windowHours,
    maxBytes,
    maxDurationMs,
    alertTriggered,
  };
}

export default {
  async scheduled(
    event: ScheduledEvent,
    env: StreamingMonitorEnv,
    _execution: ExecutionContext,
  ) {
    event;
    await runStreamingCheck(env);
  },
  async fetch(
    _request: Request,
    env: StreamingMonitorEnv,
    _execution: ExecutionContext,
  ) {
    const summary = await runStreamingCheck(env);
    return new Response(JSON.stringify({ ok: true, summary }, null, 2), {
      headers: { "content-type": "application/json" },
    });
  },
};
