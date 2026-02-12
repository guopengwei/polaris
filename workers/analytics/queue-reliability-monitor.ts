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

export type QueueReliabilityMonitorEnv = Env & {
  ANALYTICS_ACCOUNT_ID?: string;
  ANALYTICS_API_TOKEN?: string;
  QUEUE_FAILURE_ALERT_THRESHOLD?: string;
  QUEUE_FAILURE_ALERT_WINDOW_HOURS?: string;
  QUEUE_FAILURE_MIN_EVENTS?: string;
  QUEUE_RETRY_ATTEMPT_ALERT_THRESHOLD?: string;
  QUEUE_RELIABILITY_MAX_GROUPS?: string;
};

export interface QueueReliabilityGroup {
  readonly queueName: string;
  readonly jobType: string;
  readonly totalCount: number;
  readonly failureCount: number;
  readonly successCount: number;
  readonly failureRate: number;
  readonly avgAttempts: number;
  readonly maxAttempts: number;
}

export interface QueueReliabilitySummary {
  readonly windowHours: number;
  readonly threshold: number;
  readonly minEvents: number;
  readonly attemptThreshold: number;
  readonly totalCount: number;
  readonly failureCount: number;
  readonly successCount: number;
  readonly failureRate: number;
  readonly avgAttempts: number;
  readonly maxAttemptsSeen: number;
  readonly topFailureGroups: QueueReliabilityGroup[];
  readonly retryPressureGroups: QueueReliabilityGroup[];
  readonly alertTriggered: boolean;
}

const DEFAULT_THRESHOLD = 0.1;
const DEFAULT_WINDOW_HOURS = 6;
const DEFAULT_MIN_EVENTS = 25;
const DEFAULT_ATTEMPT_THRESHOLD = 4;
const DEFAULT_MAX_GROUPS = 200;

const QUEUE_RELIABILITY_SQL_TEMPLATE = `
SELECT
  COALESCE(blob7, 'unknown_queue') AS queue_name,
  COALESCE(blob8, 'unknown_job') AS job_type,
  COALESCE(SUM(_sample_interval), 0) AS total_count,
  COALESCE(
    SUM(_sample_interval * if(lower(blob6) = 'failed', 1, 0)),
    0
  ) AS failure_count,
  COALESCE(
    SUM(_sample_interval * if(lower(blob6) = 'succeeded', 1, 0)),
    0
  ) AS success_count,
  COALESCE(SUM(_sample_interval * double2), 0) AS total_attempts,
  COALESCE(MAX(double2), 0) AS max_attempts
FROM polaris_metrics
WHERE endsWith(index1, ':queue.job')
  AND timestamp >= NOW() - INTERVAL '{{WINDOW_HOURS}}' HOUR
GROUP BY blob7, blob8
ORDER BY failure_count DESC, total_count DESC
LIMIT {{MAX_GROUPS}};
`.trim();

function clampThreshold(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_THRESHOLD;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

function clampInteger(
  value: number,
  fallback: number,
  min: number,
  max: number,
) {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  const integer = Math.trunc(value);
  if (integer < min) return min;
  if (integer > max) return max;
  return integer;
}

function toFiniteNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return 0;
}

function toSafeString(value: unknown, fallback: string): string {
  if (typeof value !== "string") {
    return fallback;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function toGroup(row: {
  queue_name?: unknown;
  job_type?: unknown;
  total_count?: unknown;
  failure_count?: unknown;
  success_count?: unknown;
  total_attempts?: unknown;
  max_attempts?: unknown;
}): QueueReliabilityGroup {
  const totalCount = Math.max(toFiniteNumber(row.total_count), 0);
  const failureCount = Math.max(toFiniteNumber(row.failure_count), 0);
  const successCount = Math.max(toFiniteNumber(row.success_count), 0);
  const totalAttempts = Math.max(toFiniteNumber(row.total_attempts), 0);
  const maxAttempts = Math.max(toFiniteNumber(row.max_attempts), 0);
  const failureRate = totalCount > 0 ? failureCount / totalCount : 0;
  const avgAttempts = totalCount > 0 ? totalAttempts / totalCount : 0;

  return {
    queueName: toSafeString(row.queue_name, "unknown_queue"),
    jobType: toSafeString(row.job_type, "unknown_job"),
    totalCount,
    failureCount,
    successCount,
    failureRate,
    avgAttempts,
    maxAttempts,
  };
}

function sortByFailureRateDesc(
  left: QueueReliabilityGroup,
  right: QueueReliabilityGroup,
): number {
  if (left.failureRate !== right.failureRate) {
    return right.failureRate - left.failureRate;
  }
  if (left.failureCount !== right.failureCount) {
    return right.failureCount - left.failureCount;
  }
  return right.totalCount - left.totalCount;
}

function sortByRetryPressureDesc(
  left: QueueReliabilityGroup,
  right: QueueReliabilityGroup,
): number {
  if (left.maxAttempts !== right.maxAttempts) {
    return right.maxAttempts - left.maxAttempts;
  }
  if (left.avgAttempts !== right.avgAttempts) {
    return right.avgAttempts - left.avgAttempts;
  }
  return right.totalCount - left.totalCount;
}

export function renderQueueReliabilitySql(
  windowHours: number,
  maxGroups: number,
): string {
  return QUEUE_RELIABILITY_SQL_TEMPLATE.replace(
    /{{WINDOW_HOURS}}/g,
    String(windowHours),
  ).replace(/{{MAX_GROUPS}}/g, String(maxGroups));
}

export async function runQueueReliabilityCheck(
  env: QueueReliabilityMonitorEnv,
  options: {
    fetchImpl?: FetchLike;
    metrics?: MetricsDispatcher;
    alerts?: ReturnType<typeof createAlertDispatcher>;
    logger?: ReturnType<typeof createLogger>;
  } = {},
): Promise<QueueReliabilitySummary> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const logger = options.logger ?? createLogger("analytics-queue-reliability");
  const metrics =
    options.metrics ??
    createMetricsDispatcher({
      dataset: (env as unknown as { METRICS?: AnalyticsEngineDataset }).METRICS,
      scope: "analytics",
      logger,
    });
  const alerts =
    options.alerts ??
    createAlertDispatcher(env, logger, "analytics-queue-reliability");

  const windowHours = clampInteger(
    parseNumber(env.QUEUE_FAILURE_ALERT_WINDOW_HOURS, DEFAULT_WINDOW_HOURS),
    DEFAULT_WINDOW_HOURS,
    1,
    168,
  );
  const threshold = clampThreshold(
    parseNumber(env.QUEUE_FAILURE_ALERT_THRESHOLD, DEFAULT_THRESHOLD),
  );
  const minEvents = clampInteger(
    parseNumber(env.QUEUE_FAILURE_MIN_EVENTS, DEFAULT_MIN_EVENTS),
    DEFAULT_MIN_EVENTS,
    1,
    100_000,
  );
  const attemptThreshold = clampInteger(
    parseNumber(
      env.QUEUE_RETRY_ATTEMPT_ALERT_THRESHOLD,
      DEFAULT_ATTEMPT_THRESHOLD,
    ),
    DEFAULT_ATTEMPT_THRESHOLD,
    1,
    20,
  );
  const maxGroups = clampInteger(
    parseNumber(env.QUEUE_RELIABILITY_MAX_GROUPS, DEFAULT_MAX_GROUPS),
    DEFAULT_MAX_GROUPS,
    10,
    500,
  );

  let rows: Array<{
    queue_name: string;
    job_type: string;
    total_count: number;
    failure_count: number;
    success_count: number;
    total_attempts: number;
    max_attempts: number;
  }> = [];

  try {
    rows = await executeAnalyticsQuery<{
      queue_name: string;
      job_type: string;
      total_count: number;
      failure_count: number;
      success_count: number;
      total_attempts: number;
      max_attempts: number;
    }>(env, renderQueueReliabilitySql(windowHours, maxGroups), fetchImpl);
  } catch (error) {
    await notifyAnalyticsQueryFailure({
      alerts,
      logger,
      worker: "analytics-queue-reliability",
      error,
      context: { windowHours, threshold, minEvents, attemptThreshold },
    });
    throw error;
  }

  const groups = rows
    .map((row) => toGroup(row))
    .filter((group) => group.totalCount > 0);

  const totals = groups.reduce(
    (accumulator, group) => {
      return {
        totalCount: accumulator.totalCount + group.totalCount,
        failureCount: accumulator.failureCount + group.failureCount,
        successCount: accumulator.successCount + group.successCount,
        totalAttempts:
          accumulator.totalAttempts + group.avgAttempts * group.totalCount,
        maxAttemptsSeen: Math.max(
          accumulator.maxAttemptsSeen,
          group.maxAttempts,
        ),
      };
    },
    {
      totalCount: 0,
      failureCount: 0,
      successCount: 0,
      totalAttempts: 0,
      maxAttemptsSeen: 0,
    },
  );

  const failureRate =
    totals.totalCount > 0 ? totals.failureCount / totals.totalCount : 0;
  const avgAttempts =
    totals.totalCount > 0 ? totals.totalAttempts / totals.totalCount : 0;

  const topFailureGroups = groups
    .filter(
      (group) => group.totalCount >= minEvents && group.failureRate > threshold,
    )
    .sort(sortByFailureRateDesc)
    .slice(0, 5);

  const retryPressureGroups = groups
    .filter(
      (group) =>
        group.totalCount >= minEvents && group.maxAttempts >= attemptThreshold,
    )
    .sort(sortByRetryPressureDesc)
    .slice(0, 5);

  const overallFailureAlert =
    totals.totalCount >= minEvents && failureRate > threshold;
  const alertTriggered =
    overallFailureAlert ||
    topFailureGroups.length > 0 ||
    retryPressureGroups.length > 0;

  const summary: QueueReliabilitySummary = {
    windowHours,
    threshold,
    minEvents,
    attemptThreshold,
    totalCount: totals.totalCount,
    failureCount: totals.failureCount,
    successCount: totals.successCount,
    failureRate,
    avgAttempts,
    maxAttemptsSeen: totals.maxAttemptsSeen,
    topFailureGroups,
    retryPressureGroups,
    alertTriggered,
  };

  metrics.record("analytics.queue_reliability_window", {
    dims: {
      windowHours,
      threshold,
      minEvents,
    },
    values: {
      totalCount: summary.totalCount,
      failureCount: summary.failureCount,
      successCount: summary.successCount,
      failureRate: summary.failureRate,
      avgAttempts: summary.avgAttempts,
      maxAttemptsSeen: summary.maxAttemptsSeen,
    },
  });

  if (summary.alertTriggered) {
    await alerts.notify({
      worker: "analytics-queue-reliability",
      severity: "warning",
      kind: "queue.reliability.breach",
      message: "Queue reliability monitor detected failure/retry pressure.",
      context: {
        windowHours,
        threshold,
        minEvents,
        attemptThreshold,
        totalCount: summary.totalCount,
        failureCount: summary.failureCount,
        failureRate: summary.failureRate,
        avgAttempts: summary.avgAttempts,
        maxAttemptsSeen: summary.maxAttemptsSeen,
        topFailureGroups: summary.topFailureGroups,
        retryPressureGroups: summary.retryPressureGroups,
      },
    });
  }

  logger.info("Queue reliability monitor run completed", {
    windowHours,
    totalCount: summary.totalCount,
    failureRate: summary.failureRate,
    maxAttemptsSeen: summary.maxAttemptsSeen,
    alertTriggered: summary.alertTriggered,
  });

  return summary;
}

export default {
  async scheduled(
    event: ScheduledEvent,
    env: QueueReliabilityMonitorEnv,
    _execution: ExecutionContext,
  ) {
    event;
    await runQueueReliabilityCheck(env);
  },
  async fetch(
    _request: Request,
    env: QueueReliabilityMonitorEnv,
    _execution: ExecutionContext,
  ) {
    const summary = await runQueueReliabilityCheck(env);
    return new Response(JSON.stringify({ ok: true, summary }, null, 2), {
      headers: { "content-type": "application/json" },
    });
  },
};
