import { createAlertDispatcher } from "@workers/shared/alerts";
import { createLogger } from "@workers/shared/logger";
import type { MetricsDispatcher } from "@workers/shared/metrics";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { executeAnalyticsQuery, type FetchLike, parseNumber } from "./utils";

export type CostMonitorEnv = Env & {
  ANALYTICS_ACCOUNT_ID?: string;
  ANALYTICS_API_TOKEN?: string;
  COST_RATE_GEMINI_PER_1K_TOKENS?: string;
  COST_RATE_WORKER_PER_MILLION_REQUESTS?: string;
  COST_RATE_D1_PER_MILLION_QUERIES?: string;
  COST_RATE_R2_PER_MILLION_OPERATIONS?: string;
  COST_ALERT_THRESHOLD_USD?: string;
  COST_WINDOW_HOURS?: string;
};

export interface UsageSnapshot {
  readonly gemini: {
    request_tokens: number;
    response_tokens: number;
    call_count: number;
  };
  readonly workers: { request_count: number; total_duration_ms: number };
  readonly d1: { query_count: number };
  readonly r2: { operation_count: number };
}

export interface CostSummary {
  readonly windowHours: number;
  readonly usage: UsageSnapshot;
  readonly estimatedGeminiUsd: number;
  readonly estimatedWorkerUsd: number;
  readonly estimatedD1Usd: number;
  readonly estimatedR2Usd: number;
  readonly estimatedTotalUsd: number;
  readonly alertTriggered: boolean;
}

const GEMINI_SQL = `
SELECT
  COALESCE(SUM(doubles[2]), 0) AS request_tokens,
  COALESCE(SUM(doubles[3]), 0) AS response_tokens,
  COUNT(*) AS call_count
FROM polaris_metrics
WHERE indexes[0] = 'gemini_call'
  AND timestamp >= TIMESTAMP_SUB(NOW(), INTERVAL {{WINDOW_HOURS}} HOUR);
`.trim();

const WORKER_SQL = `
SELECT
  COUNT(*) AS request_count,
  COALESCE(SUM(doubles[0]), 0) AS total_duration_ms
FROM polaris_metrics
WHERE indexes[0] = 'http_request'
  AND timestamp >= TIMESTAMP_SUB(NOW(), INTERVAL {{WINDOW_HOURS}} HOUR);
`.trim();

const D1_SQL = `
SELECT
  COUNT(*) AS query_count
FROM polaris_metrics
WHERE indexes[0] = 'db_query'
  AND timestamp >= TIMESTAMP_SUB(NOW(), INTERVAL {{WINDOW_HOURS}} HOUR);
`.trim();

const R2_SQL = `
SELECT
  COUNT(*) AS operation_count
FROM polaris_metrics
WHERE indexes[0] = 'r2_operation'
  AND timestamp >= TIMESTAMP_SUB(NOW(), INTERVAL {{WINDOW_HOURS}} HOUR);
`.trim();

function resolveWindow(env: CostMonitorEnv): number {
  const parsed = Number.parseInt(env.COST_WINDOW_HOURS ?? "24", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 24;
}

export async function runCostCheck(
  env: CostMonitorEnv,
  options: {
    fetchImpl?: FetchLike;
    metrics?: MetricsDispatcher;
    logger?: ReturnType<typeof createLogger>;
    alerts?: ReturnType<typeof createAlertDispatcher>;
  } = {},
): Promise<CostSummary> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const logger = options.logger ?? createLogger("analytics-cost");
  const metrics =
    options.metrics ??
    createMetricsDispatcher({ dataset: undefined, scope: "analytics" });
  const alerts =
    options.alerts ?? createAlertDispatcher(env, logger, "analytics-cost");

  const windowHours = resolveWindow(env);
  const geminiRows = await executeAnalyticsQuery<{
    request_tokens: number;
    response_tokens: number;
    call_count: number;
  }>(
    env,
    GEMINI_SQL.replace(/{{WINDOW_HOURS}}/g, String(windowHours)),
    fetchImpl,
  );
  const workerRows = await executeAnalyticsQuery<{
    request_count: number;
    total_duration_ms: number;
  }>(
    env,
    WORKER_SQL.replace(/{{WINDOW_HOURS}}/g, String(windowHours)),
    fetchImpl,
  );
  const d1Rows = await executeAnalyticsQuery<{ query_count: number }>(
    env,
    D1_SQL.replace(/{{WINDOW_HOURS}}/g, String(windowHours)),
    fetchImpl,
  );
  const r2Rows = await executeAnalyticsQuery<{ operation_count: number }>(
    env,
    R2_SQL.replace(/{{WINDOW_HOURS}}/g, String(windowHours)),
    fetchImpl,
  );

  const usage: UsageSnapshot = {
    gemini: geminiRows[0] ?? {
      request_tokens: 0,
      response_tokens: 0,
      call_count: 0,
    },
    workers: workerRows[0] ?? { request_count: 0, total_duration_ms: 0 },
    d1: d1Rows[0] ?? { query_count: 0 },
    r2: r2Rows[0] ?? { operation_count: 0 },
  };

  const rates = {
    gemini: parseNumber(env.COST_RATE_GEMINI_PER_1K_TOKENS, 0.002),
    workers: parseNumber(env.COST_RATE_WORKER_PER_MILLION_REQUESTS, 0.15),
    d1: parseNumber(env.COST_RATE_D1_PER_MILLION_QUERIES, 1.0),
    r2: parseNumber(env.COST_RATE_R2_PER_MILLION_OPERATIONS, 0.36),
    threshold: parseNumber(env.COST_ALERT_THRESHOLD_USD, 250),
  };

  const totalTokens =
    (usage.gemini?.request_tokens ?? 0) + (usage.gemini?.response_tokens ?? 0);
  const geminiUsd = ((totalTokens / 1000) * rates.gemini).toFixed(4);
  const workerUsd = (
    ((usage.workers?.request_count ?? 0) / 1_000_000) *
    rates.workers
  ).toFixed(4);
  const d1Usd = (((usage.d1?.query_count ?? 0) / 1_000_000) * rates.d1).toFixed(
    4,
  );
  const r2Usd = (
    ((usage.r2?.operation_count ?? 0) / 1_000_000) *
    rates.r2
  ).toFixed(4);

  const estimatedGeminiUsd = Number.parseFloat(geminiUsd);
  const estimatedWorkerUsd = Number.parseFloat(workerUsd);
  const estimatedD1Usd = Number.parseFloat(d1Usd);
  const estimatedR2Usd = Number.parseFloat(r2Usd);
  const estimatedTotalUsd =
    estimatedGeminiUsd + estimatedWorkerUsd + estimatedD1Usd + estimatedR2Usd;

  const summary: CostSummary = {
    windowHours,
    usage,
    estimatedGeminiUsd,
    estimatedWorkerUsd,
    estimatedD1Usd,
    estimatedR2Usd,
    estimatedTotalUsd,
    alertTriggered: estimatedTotalUsd >= rates.threshold,
  };

  metrics.record("analytics.cost_window", {
    dims: { windowHours },
    values: {
      totalUsd: estimatedTotalUsd,
      geminiUsd: estimatedGeminiUsd,
      workerUsd: estimatedWorkerUsd,
      d1Usd: estimatedD1Usd,
      r2Usd: estimatedR2Usd,
    },
  });

  if (summary.alertTriggered) {
    await alerts.notify({
      worker: "analytics-cost",
      severity: "warning",
      message: `Estimated spend past ${windowHours}h is $${estimatedTotalUsd.toFixed(2)}`,
      context: {
        estimatedGeminiUsd,
        estimatedWorkerUsd,
        estimatedD1Usd,
        estimatedR2Usd,
        thresholdUsd: rates.threshold,
      },
    });
  }

  logger.info("Cost monitor run completed", {
    windowHours,
    estimatedTotalUsd,
    alertTriggered: summary.alertTriggered,
  });

  return summary;
}

export default {
  async scheduled(
    event: ScheduledEvent,
    env: CostMonitorEnv,
    _execution: ExecutionContext,
  ) {
    event;
    const logger = createLogger("analytics-cost");
    const metrics = createMetricsDispatcher({
      dataset: (env as unknown as { METRICS?: AnalyticsEngineDataset }).METRICS,
      scope: "analytics",
      logger,
    });
    const alerts = createAlertDispatcher(env, logger, "analytics-cost");
    await runCostCheck(env, { metrics, alerts });
  },
  async fetch(
    _request: Request,
    env: CostMonitorEnv,
    _execution: ExecutionContext,
  ) {
    const logger = createLogger("analytics-cost");
    const metrics = createMetricsDispatcher({
      dataset: (env as unknown as { METRICS?: AnalyticsEngineDataset }).METRICS,
      scope: "analytics",
      logger,
    });
    const summary = await runCostCheck(env, {
      metrics,
      alerts: createAlertDispatcher(env, logger, "analytics-cost"),
    });
    return new Response(JSON.stringify({ ok: true, summary }, null, 2), {
      headers: { "content-type": "application/json" },
    });
  },
};
