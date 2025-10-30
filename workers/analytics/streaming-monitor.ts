import { createAlertDispatcher } from "@workers/shared/alerts";
import { createLogger } from "@workers/shared/logger";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { executeAnalyticsQuery, type FetchLike, parseNumber } from "./utils";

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

const STREAMING_SQL = `
SELECT
  COALESCE(MAX(doubles[1]), 0) AS max_bytes,
  COALESCE(MAX(doubles[0]), 0) AS max_duration_ms
FROM polaris_metrics
WHERE indexes[0] = 'streaming_operation'
  AND timestamp >= TIMESTAMP_SUB(NOW(), INTERVAL {{WINDOW_HOURS}} HOUR);
`.trim();

function resolveWindowHours(): number {
  return 6;
}

export async function runStreamingCheck(
  env: StreamingMonitorEnv,
  options: {
    fetchImpl?: FetchLike;
  } = {},
): Promise<StreamingSummary> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const logger = createLogger("analytics-streaming");
  const metrics = createMetricsDispatcher({
    dataset: (env as unknown as { METRICS?: AnalyticsEngineDataset }).METRICS,
    scope: "analytics",
    logger,
  });
  const alerts = createAlertDispatcher(env, logger, "analytics-streaming");

  const windowHours = resolveWindowHours();
  const rows = await executeAnalyticsQuery<{
    max_bytes: number;
    max_duration_ms: number;
  }>(
    env,
    STREAMING_SQL.replace(/{{WINDOW_HOURS}}/g, String(windowHours)),
    fetchImpl,
  );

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
