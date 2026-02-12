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
  parseBoolean,
  parseNumber,
  toErrorMessage,
} from "./utils";

export type AnalyticsSmokeEnv = Env & {
  ENVIRONMENT?: string;
  ANALYTICS_ACCOUNT_ID?: string;
  ANALYTICS_API_TOKEN?: string;
  ANALYTICS_SMOKE_ENABLED?: string;
  ANALYTICS_SMOKE_WINDOW_HOURS?: string;
  ANALYTICS_SMOKE_ALERT_ON_EMPTY?: string;
};

export interface AnalyticsSmokeSummary {
  readonly skipped: boolean;
  readonly reason?: "production" | "disabled" | "missing_credentials";
  readonly environment: string;
  readonly windowHours: number;
  readonly eventCount: number;
  readonly latestSeenAt: string | null;
  readonly alertTriggered: boolean;
  readonly error?: string;
}

const SMOKE_SQL = `
SELECT
  COALESCE(SUM(_sample_interval), 0) AS event_count,
  MAX(timestamp) AS latest_seen_at
FROM polaris_metrics
WHERE endsWith(index1, ':analytics.synthetic_smoke')
  AND timestamp >= NOW() - INTERVAL '{{WINDOW_HOURS}}' HOUR;
`.trim();

function resolveEnvironment(env: AnalyticsSmokeEnv): string {
  const value = env.ENVIRONMENT?.trim().toLowerCase();
  if (!value) {
    return "unknown";
  }
  return value;
}

function isProductionEnvironment(environment: string): boolean {
  return environment === "production" || environment === "prod";
}

function resolveSmokeEnabled(
  env: AnalyticsSmokeEnv,
  environment: string,
): boolean {
  if (env.ANALYTICS_SMOKE_ENABLED != null) {
    return parseBoolean(env.ANALYTICS_SMOKE_ENABLED, true);
  }
  return !isProductionEnvironment(environment);
}

function resolveWindowHours(env: AnalyticsSmokeEnv): number {
  const configured = parseNumber(env.ANALYTICS_SMOKE_WINDOW_HOURS, 6);
  if (!Number.isFinite(configured) || configured <= 0) {
    return 6;
  }
  return Math.min(Math.max(Math.trunc(configured), 1), 168);
}

export function renderSmokeSql(windowHours: number): string {
  return SMOKE_SQL.replace(/{{WINDOW_HOURS}}/g, String(windowHours));
}

export async function runAnalyticsSmokeCheck(
  env: AnalyticsSmokeEnv,
  options: {
    fetchImpl?: FetchLike;
    metrics?: MetricsDispatcher;
    alerts?: ReturnType<typeof createAlertDispatcher>;
    logger?: ReturnType<typeof createLogger>;
    worker?: string;
    runId?: string;
  } = {},
): Promise<AnalyticsSmokeSummary> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const logger = options.logger ?? createLogger("analytics-smoke");
  const metrics =
    options.metrics ??
    createMetricsDispatcher({
      dataset: (env as unknown as { METRICS?: AnalyticsEngineDataset }).METRICS,
      scope: "analytics",
      logger,
    });
  const alerts =
    options.alerts ?? createAlertDispatcher(env, logger, "analytics-smoke");

  const environment = resolveEnvironment(env);
  const windowHours = resolveWindowHours(env);
  const worker = options.worker ?? "analytics-smoke";

  if (isProductionEnvironment(environment)) {
    return {
      skipped: true,
      reason: "production",
      environment,
      windowHours,
      eventCount: 0,
      latestSeenAt: null,
      alertTriggered: false,
    };
  }

  if (!resolveSmokeEnabled(env, environment)) {
    return {
      skipped: true,
      reason: "disabled",
      environment,
      windowHours,
      eventCount: 0,
      latestSeenAt: null,
      alertTriggered: false,
    };
  }

  if (!env.ANALYTICS_ACCOUNT_ID || !env.ANALYTICS_API_TOKEN) {
    logger.warn("Skipping analytics smoke check: missing SQL credentials", {
      worker,
      environment,
    });
    return {
      skipped: true,
      reason: "missing_credentials",
      environment,
      windowHours,
      eventCount: 0,
      latestSeenAt: null,
      alertTriggered: false,
    };
  }

  const runId = options.runId ?? crypto.randomUUID();
  metrics.record("analytics.synthetic_smoke", {
    dims: {
      status: "probe",
      environment,
      worker,
    },
    values: {
      count: 1,
    },
    traceId: runId,
    requestId: runId,
  });

  try {
    const rows = await executeAnalyticsQuery<{
      event_count: number;
      latest_seen_at?: string | null;
    }>(env, renderSmokeSql(windowHours), fetchImpl);
    const row = rows[0] ?? { event_count: 0, latest_seen_at: null };

    const eventCount = Number(row.event_count ?? 0);
    const latestSeenAt =
      row.latest_seen_at == null ? null : String(row.latest_seen_at);
    const healthy = eventCount > 0;

    const shouldAlertOnEmpty = parseBoolean(
      env.ANALYTICS_SMOKE_ALERT_ON_EMPTY,
      false,
    );

    let alertTriggered = false;
    if (!healthy && shouldAlertOnEmpty) {
      alertTriggered = true;
      await alerts.notify({
        worker: "analytics-smoke",
        severity: "warning",
        kind: "analytics.smoke.no_data",
        message: "Synthetic analytics smoke check found no queryable events.",
        context: {
          environment,
          windowHours,
          eventCount,
          worker,
        },
      });
    }

    logger.info("Analytics smoke check completed", {
      worker,
      environment,
      windowHours,
      eventCount,
      latestSeenAt,
      alertTriggered,
    });

    return {
      skipped: false,
      environment,
      windowHours,
      eventCount,
      latestSeenAt,
      alertTriggered,
    };
  } catch (error) {
    await notifyAnalyticsQueryFailure({
      alerts,
      logger,
      worker: "analytics-smoke",
      error,
      context: {
        environment,
        worker,
        windowHours,
      },
    });

    return {
      skipped: false,
      environment,
      windowHours,
      eventCount: 0,
      latestSeenAt: null,
      alertTriggered: true,
      error: toErrorMessage(error),
    };
  }
}
