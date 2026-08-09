import { createAlertDispatcher } from "@workers/shared/alerts";
import { createLogger } from "@workers/shared/logger";
import type { MetricsDispatcher } from "@workers/shared/metrics";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import {
  executeAnalyticsQuery,
  type FetchLike,
  notifyAnalyticsQueryFailure,
  parseNumber,
  toFiniteNumber,
} from "./utils";

export type CostMonitorEnv = Env & {
  ANALYTICS_ACCOUNT_ID?: string;
  ANALYTICS_API_TOKEN?: string;
  /**
   * Blended token-equivalent rate used for the cross-provider LLM estimate.
   * This is deliberately not presented as invoice-accurate provider pricing.
   */
  COST_RATE_LLM_BLENDED_PER_1K_TOKENS?: string;
  /** @deprecated Use COST_RATE_LLM_BLENDED_PER_1K_TOKENS. */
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
    total_tokens: number;
    call_count: number;
  };
  readonly workers: { request_count: number; total_duration_ms: number };
  readonly d1: { query_count: number };
  readonly r2: { operation_count: number };
}

export interface CostSummary {
  readonly windowHours: number;
  readonly usage: UsageSnapshot;
  readonly estimationMethod: "blended_token_equivalent";
  readonly estimatedLlmUsd: number;
  /** @deprecated Compatibility alias for estimatedLlmUsd. */
  readonly estimatedGeminiUsd: number;
  readonly estimatedWorkerUsd: number;
  readonly estimatedD1Usd: number;
  readonly estimatedR2Usd: number;
  readonly estimatedTotalUsd: number;
  readonly alertTriggered: boolean;
}

const GEMINI_SQL_TEMPLATE = `
SELECT
  SUM(_sample_interval * double1) AS request_tokens,
  SUM(_sample_interval * double2) AS response_tokens,
  SUM(_sample_interval * double3) AS total_tokens,
  SUM(_sample_interval) AS call_count
FROM polaris_metrics
WHERE endsWith(index1, ':llm.usage')
  AND timestamp >= NOW() - INTERVAL '{{WINDOW_HOURS}}' HOUR;
`.trim();

const WORKER_SQL_TEMPLATE = `
SELECT
  SUM(_sample_interval) AS request_count,
  SUM(_sample_interval * double1) AS total_duration_ms
FROM polaris_metrics
WHERE (
    endsWith(index1, ':http.request')
    OR endsWith(index1, ':http_request')
  )
  AND timestamp >= NOW() - INTERVAL '{{WINDOW_HOURS}}' HOUR;
`.trim();

const D1_SQL_TEMPLATE = `
SELECT
  SUM(_sample_interval * if(double1 > 0, double1, 1.0)) AS query_count
FROM polaris_metrics
WHERE (
    endsWith(index1, ':db_query')
    OR endsWith(index1, ':db.query')
  )
  AND timestamp >= NOW() - INTERVAL '{{WINDOW_HOURS}}' HOUR;
`.trim();

const R2_SQL_TEMPLATE = `
SELECT
  SUM(_sample_interval * if(double1 > 0, double1, 1.0)) AS operation_count
FROM polaris_metrics
WHERE (
    endsWith(index1, ':r2_operation')
    OR endsWith(index1, ':r2.operation')
  )
  AND timestamp >= NOW() - INTERVAL '{{WINDOW_HOURS}}' HOUR;
`.trim();

export function renderCostSql(windowHours: number): {
  gemini: string;
  workers: string;
  d1: string;
  r2: string;
} {
  const token = String(windowHours);
  return {
    gemini: GEMINI_SQL_TEMPLATE.replace(/{{WINDOW_HOURS}}/g, token),
    workers: WORKER_SQL_TEMPLATE.replace(/{{WINDOW_HOURS}}/g, token),
    d1: D1_SQL_TEMPLATE.replace(/{{WINDOW_HOURS}}/g, token),
    r2: R2_SQL_TEMPLATE.replace(/{{WINDOW_HOURS}}/g, token),
  };
}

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
  const sql = renderCostSql(windowHours);

  let geminiRows: Array<{
    request_tokens: number | string | null;
    response_tokens: number | string | null;
    total_tokens: number | string | null;
    call_count: number | string | null;
  }> = [];
  let workerRows: Array<{
    request_count: number | string | null;
    total_duration_ms: number | string | null;
  }> = [];
  let d1Rows: Array<{ query_count: number | string | null }> = [];
  let r2Rows: Array<{ operation_count: number | string | null }> = [];

  try {
    geminiRows = await executeAnalyticsQuery<{
      request_tokens: number | string | null;
      response_tokens: number | string | null;
      total_tokens: number | string | null;
      call_count: number | string | null;
    }>(env, sql.gemini, fetchImpl);
    workerRows = await executeAnalyticsQuery<{
      request_count: number | string | null;
      total_duration_ms: number | string | null;
    }>(env, sql.workers, fetchImpl);
    d1Rows = await executeAnalyticsQuery<{
      query_count: number | string | null;
    }>(env, sql.d1, fetchImpl);
    r2Rows = await executeAnalyticsQuery<{
      operation_count: number | string | null;
    }>(env, sql.r2, fetchImpl);
  } catch (error) {
    await notifyAnalyticsQueryFailure({
      alerts,
      logger,
      worker: "analytics-cost",
      error,
      context: { windowHours },
    });
    throw error;
  }

  const usage: UsageSnapshot = {
    gemini: {
      request_tokens: toFiniteNumber(geminiRows[0]?.request_tokens),
      response_tokens: toFiniteNumber(geminiRows[0]?.response_tokens),
      total_tokens: toFiniteNumber(geminiRows[0]?.total_tokens),
      call_count: toFiniteNumber(geminiRows[0]?.call_count),
    },
    workers: {
      request_count: toFiniteNumber(workerRows[0]?.request_count),
      total_duration_ms: toFiniteNumber(workerRows[0]?.total_duration_ms),
    },
    d1: {
      query_count: toFiniteNumber(d1Rows[0]?.query_count),
    },
    r2: {
      operation_count: toFiniteNumber(r2Rows[0]?.operation_count),
    },
  };

  const rates = {
    llmBlended: parseNumber(
      env.COST_RATE_LLM_BLENDED_PER_1K_TOKENS ??
        env.COST_RATE_GEMINI_PER_1K_TOKENS,
      0.002,
    ),
    workers: parseNumber(env.COST_RATE_WORKER_PER_MILLION_REQUESTS, 0.15),
    d1: parseNumber(env.COST_RATE_D1_PER_MILLION_QUERIES, 1.0),
    r2: parseNumber(env.COST_RATE_R2_PER_MILLION_OPERATIONS, 0.36),
    threshold: parseNumber(env.COST_ALERT_THRESHOLD_USD, 250),
  };

  const totalTokens = usage.gemini.total_tokens;
  const llmUsd = ((totalTokens / 1000) * rates.llmBlended).toFixed(4);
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

  const estimatedLlmUsd = Number.parseFloat(llmUsd);
  // Retained for API consumers while callers migrate to the accurate label.
  const estimatedGeminiUsd = estimatedLlmUsd;
  const estimatedWorkerUsd = Number.parseFloat(workerUsd);
  const estimatedD1Usd = Number.parseFloat(d1Usd);
  const estimatedR2Usd = Number.parseFloat(r2Usd);
  const estimatedTotalUsd =
    estimatedLlmUsd + estimatedWorkerUsd + estimatedD1Usd + estimatedR2Usd;

  const summary: CostSummary = {
    windowHours,
    usage,
    estimationMethod: "blended_token_equivalent",
    estimatedLlmUsd,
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
      llmUsd: estimatedLlmUsd,
      // Compatibility with existing analytics.cost_window dashboards.
      geminiUsd: estimatedLlmUsd,
      workerUsd: estimatedWorkerUsd,
      d1Usd: estimatedD1Usd,
      r2Usd: estimatedR2Usd,
    },
  });

  if (summary.alertTriggered) {
    await alerts.notify({
      worker: "analytics-cost",
      severity: "warning",
      message: `Blended token-equivalent spend estimate for the past ${windowHours}h is USD ${estimatedTotalUsd.toFixed(2)}`,
      context: {
        estimationMethod: "blended_token_equivalent",
        estimatedLlmUsd,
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
    estimatedLlmUsd,
    estimationMethod: summary.estimationMethod,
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
    await runCostCheck(env, { metrics, alerts, logger });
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
    const alerts = createAlertDispatcher(env, logger, "analytics-cost");
    const summary = await runCostCheck(env, {
      metrics,
      alerts,
      logger,
    });
    return new Response(JSON.stringify({ ok: true, summary }, null, 2), {
      headers: { "content-type": "application/json" },
    });
  },
};
