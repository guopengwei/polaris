import { createAlertDispatcher } from "@workers/shared/alerts";
import { createLogger } from "@workers/shared/logger";
import {
  createMetricsDispatcher,
  type MetricsDispatcher,
} from "@workers/shared/metrics";
import {
  executeAnalyticsQuery,
  type FetchLike,
  notifyAnalyticsQueryFailure,
  parseNumber,
} from "./utils";

export type DocIngestionMonitorEnv = Env & {
  ANALYTICS_ACCOUNT_ID?: string;
  ANALYTICS_API_TOKEN?: string;
  DOC_FAILURE_ALERT_THRESHOLD?: string;
  DOC_FAILURE_ALERT_WINDOW_HOURS?: string;
};

export interface DocIngestionSummary {
  readonly windowHours: number;
  readonly totalCount: number;
  readonly failureCount: number;
  readonly manualReviewCount: number;
  readonly failureRate: number;
  readonly threshold: number;
  readonly alertTriggered: boolean;
}

const DEFAULT_THRESHOLD = 0.05;
const DEFAULT_WINDOW_HOURS = 1;

const DOC_FAILURE_SQL_TEMPLATE = `
SELECT
  COALESCE(SUM(_sample_interval), 0) AS total_count,
  COALESCE(
    SUM(
      _sample_interval * if(
        lower(blob6) = 'failed'
        OR position('"status":"failed"' IN lower(blob4)) > 0,
        1,
        0
      )
    ),
    0
  ) AS failure_count,
  COALESCE(
    SUM(
      _sample_interval * if(
        lower(blob6) = 'manual_review'
        OR position('"status":"manual_review"' IN lower(blob4)) > 0,
        1,
        0
      )
    ),
    0
  ) AS manual_review_count
FROM polaris_metrics
WHERE endsWith(index1, ':doc.gemini_extraction')
  AND timestamp >= NOW() - INTERVAL '{{WINDOW_HOURS}}' HOUR;
`.trim();

function clampThreshold(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_THRESHOLD;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

export function renderDocIngestionSql(windowHours: number): string {
  return DOC_FAILURE_SQL_TEMPLATE.replace(
    /{{WINDOW_HOURS}}/g,
    String(windowHours),
  );
}

export async function runDocIngestionCheck(
  env: DocIngestionMonitorEnv,
  options: {
    fetchImpl?: FetchLike;
    metrics?: MetricsDispatcher;
    alerts?: ReturnType<typeof createAlertDispatcher>;
    logger?: ReturnType<typeof createLogger>;
  } = {},
): Promise<DocIngestionSummary> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const logger = options.logger ?? createLogger("analytics-doc-ingestion");
  const metrics =
    options.metrics ??
    createMetricsDispatcher({
      dataset: (env as unknown as { METRICS?: AnalyticsEngineDataset }).METRICS,
      scope: "analytics",
      logger,
    });
  const alerts =
    options.alerts ??
    createAlertDispatcher(env, logger, "analytics-doc-ingestion");

  const windowHours = parseNumber(
    env.DOC_FAILURE_ALERT_WINDOW_HOURS,
    DEFAULT_WINDOW_HOURS,
  );

  let rows: Array<{
    total_count: number;
    failure_count: number;
    manual_review_count: number;
  }> = [];

  try {
    rows = await executeAnalyticsQuery<{
      total_count: number;
      failure_count: number;
      manual_review_count: number;
    }>(env, renderDocIngestionSql(windowHours), fetchImpl);
  } catch (error) {
    await notifyAnalyticsQueryFailure({
      alerts,
      logger,
      worker: "analytics-doc-ingestion",
      error,
      context: { windowHours },
    });
    throw error;
  }

  const row = rows[0] ?? {
    total_count: 0,
    failure_count: 0,
    manual_review_count: 0,
  };
  const totalCount = row.total_count ?? 0;
  const failureCount = row.failure_count ?? 0;
  const manualReviewCount = row.manual_review_count ?? 0;
  const problematicCount = failureCount + manualReviewCount;
  const failureRate = totalCount > 0 ? problematicCount / totalCount : 0;

  const threshold = clampThreshold(
    parseNumber(env.DOC_FAILURE_ALERT_THRESHOLD, DEFAULT_THRESHOLD),
  );
  const alertTriggered = totalCount > 0 && failureRate > threshold;

  metrics.record("analytics.doc_ingestion_window", {
    dims: { windowHours, threshold },
    values: {
      totalCount,
      failureRate,
      failureCount,
      manualReviewCount,
    },
  });

  if (alertTriggered) {
    await alerts.notify({
      worker: "analytics-doc-ingestion",
      severity: "warning",
      message: "Gemini document extraction failure rate exceeded threshold.",
      context: {
        failureRate,
        threshold,
        totalCount,
        failureCount,
        manualReviewCount,
      },
    });
  }

  logger.info("Doc ingestion monitor run completed", {
    windowHours,
    totalCount,
    failureRate,
    threshold,
    alertTriggered,
  });

  return {
    windowHours,
    totalCount,
    failureCount,
    manualReviewCount,
    failureRate,
    threshold,
    alertTriggered,
  };
}

export default {
  async scheduled(
    event: ScheduledEvent,
    env: DocIngestionMonitorEnv,
    _execution: ExecutionContext,
  ) {
    event;
    await runDocIngestionCheck(env);
  },
  async fetch(
    _request: Request,
    env: DocIngestionMonitorEnv,
    _execution: ExecutionContext,
  ) {
    const summary = await runDocIngestionCheck(env);
    return new Response(JSON.stringify({ ok: true, summary }, null, 2), {
      headers: { "content-type": "application/json" },
    });
  },
};
