import type { Logger } from "~/lib/observability/logger";
import { deepSearchFailureCode } from "./deep-search-errors";

export type MetricScope =
  | "app"
  | "api"
  | "doc"
  | "ai"
  | "deep-search"
  | "guideline"
  | "second-opinion"
  | "notifications"
  | "payments"
  | "cohorts"
  | "case-refresh"
  | "campaign-exports"
  | "molecular-tumor-board"
  | "trial-matcher"
  | "analytics"
  | "unknown";

type Nullable<T> = T | null | undefined;
type MetricDims = Record<string, string | number | boolean>;
type MetricValues = Record<string, number>;

const MAX_INDEX_LENGTH = 80;
const MAX_BLOB_LENGTH = 512;

const EMAIL_REDACTION_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const UUID_REDACTION_PATTERN =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi;
const LONG_NUMBER_REDACTION_PATTERN = /\b\d{9,}\b/g;
const LONG_MIXED_TOKEN_REDACTION_PATTERN =
  /\b(?=[A-Z0-9_-]*[A-Z])(?=[A-Z0-9_-]*\d)[A-Z0-9_-]{20,}\b/gi;

export interface HttpMetricInput {
  readonly method: string;
  readonly path: string;
  readonly status: number;
  readonly durationMs: number;
  readonly requestId?: Nullable<string>;
  readonly traceId?: Nullable<string>;
  readonly userId?: Nullable<string>;
  readonly error?: Nullable<string>;
}

export interface QueueMetricInput {
  readonly queue: string;
  readonly jobType: string;
  readonly status: "queued" | "processing" | "succeeded" | "failed";
  readonly durationMs?: number;
  readonly attempts?: number;
  readonly traceId?: Nullable<string>;
  readonly requestId?: Nullable<string>;
  readonly error?: Nullable<string>;
}

export interface MetricsDispatcher {
  httpRequest(metric: HttpMetricInput): void;
  queueJob(metric: QueueMetricInput): void;
  record(
    name: string,
    options: {
      readonly dims?: Record<string, string | number | boolean>;
      readonly values?: Record<string, number>;
      readonly traceId?: Nullable<string>;
      readonly requestId?: Nullable<string>;
      readonly error?: Nullable<string>;
    },
  ): void;
}

function sanitiseIndex(
  value: Nullable<string | number | boolean>,
  fallback: string,
): string {
  const text = value == null ? "" : String(value);
  if (!text.trim()) {
    return fallback;
  }
  if (text.length <= MAX_INDEX_LENGTH) {
    return text;
  }
  return `${text.slice(0, MAX_INDEX_LENGTH - 1)}…`;
}

function sanitiseBlob(
  value: Nullable<string | number | boolean>,
  fallback = "",
): string {
  const text = value == null ? fallback : String(value);
  if (text.length <= MAX_BLOB_LENGTH) {
    return text;
  }
  return `${text.slice(0, MAX_BLOB_LENGTH - 1)}…`;
}

function serialiseJson(payload: unknown): string {
  try {
    return JSON.stringify(payload ?? {});
  } catch {
    return "{}";
  }
}

function toFiniteNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return 0;
}

function valueFor(values: MetricValues | undefined, key: string): number {
  if (!values) {
    return 0;
  }
  return toFiniteNumber(values[key]);
}

function numberFromDims(dims: MetricDims | undefined, key: string): number {
  if (!dims) {
    return 0;
  }
  const value = dims[key];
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

function booleanFromDims(dims: MetricDims | undefined, key: string): number {
  if (!dims) {
    return 0;
  }

  const value = dims[key];
  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }
  if (typeof value === "number") {
    return value === 0 ? 0 : 1;
  }
  if (typeof value === "string") {
    const normalised = value.trim().toLowerCase();
    if (["1", "true", "yes", "on"].includes(normalised)) {
      return 1;
    }
    if (["0", "false", "no", "off"].includes(normalised)) {
      return 0;
    }
  }

  return 0;
}

function stringFromDims(
  dims: MetricDims | undefined,
  key: string,
  fallback = "",
): string {
  if (!dims) {
    return fallback;
  }
  const value = dims[key];
  if (value == null) {
    return fallback;
  }
  return sanitiseBlob(value, fallback);
}

// Only static labels may leave this boundary. A route we have not classified
// is one bucket, never a truncated path or a guess based on ID shape.
const HTTP_ROUTE_LABELS: readonly [RegExp, string][] = [
  [/^\/$/, "/"],
  [/^\/dashboard$/, "/dashboard"],
  [
    /^\/dashboard\/support\/patients\/[^/]+(?:\/.*)?$/,
    "/dashboard/support/patients/:id/*",
  ],
  [
    /^\/dashboard\/managed-patients\/[^/]+(?:\/.*)?$/,
    "/dashboard/managed-patients/:id/*",
  ],
  [/^\/dashboard\/reports\/[^/]+\/[^/]+$/, "/dashboard/reports/:type/:id"],
  [/^\/dashboard\//, "/dashboard/*"],
  [/^\/upload\/managed-patient\/[^/]+$/, "/upload/managed-patient/:token"],
  [
    /^\/api\/managed-patient-upload-links\/[^/]+\/documents$/,
    "/api/managed-patient-upload-links/:token/documents",
  ],
  [
    /^\/api\/managed-patient-upload-links\/[^/]+\/recovered-reports$/,
    "/api/managed-patient-upload-links/:token/recovered-reports",
  ],
  [
    /^\/api\/patients\/[^/]+\/encounters\/[^/]+\/events\/[^/]+$/,
    "/api/patients/:id/encounters/:id/events/:id",
  ],
  [/^\/api\/patients\/[^/]+\/documents$/, "/api/patients/:id/documents"],
  [/^\/api\/patients\/[^/]+\/todos$/, "/api/patients/:id/todos"],
  [/^\/api\/patients\/[^/]+(?:\/.*)?$/, "/api/patients/:id/*"],
  [/^\/api\/reports\/[^/]+\/[^/]+\/email$/, "/api/reports/:type/:id/email"],
  [/^\/api\/reports\/[^/]+\/[^/]+\/pdf$/, "/api/reports/:type/:id/pdf"],
  [/^\/api\//, "/api/*"],
  [/^\/auth\//, "/auth/*"],
  [/^\/admin\//, "/admin/*"],
];

function normaliseRoutePath(path: unknown): string {
  if (typeof path !== "string") return "/unknown";
  return (
    HTTP_ROUTE_LABELS.find(([pattern]) => pattern.test(path))?.[1] ?? "/unknown"
  );
}

function httpDimensions(input: MetricDims | undefined): MetricDims {
  const method = input?.method;
  return {
    method:
      typeof method === "string" &&
      /^(GET|POST|PATCH|PUT|DELETE|HEAD|OPTIONS)$/u.test(method)
        ? method
        : "OTHER",
    path: normaliseRoutePath(input?.path),
    status: typeof input?.status === "number" ? input.status : 0,
  };
}

function sanitiseMetricError(error: Nullable<string>): string {
  const text = sanitiseBlob(error, "");
  if (!text) {
    return "";
  }

  return text
    .replace(EMAIL_REDACTION_PATTERN, "[redacted-email]")
    .replace(UUID_REDACTION_PATTERN, "[redacted-id]")
    .replace(LONG_MIXED_TOKEN_REDACTION_PATTERN, "[redacted-token]")
    .replace(LONG_NUMBER_REDACTION_PATTERN, "[redacted-number]");
}

function serialiseLegacyDoubles(values: MetricValues | undefined): number[] {
  if (!values) {
    return [];
  }
  return Object.entries(values)
    .filter(([, value]) => typeof value === "number" && Number.isFinite(value))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, value]) => value);
}

function serialiseStructured(options: {
  readonly name: string;
  readonly dims?: MetricDims;
  readonly values?: MetricValues;
}): {
  readonly status: string;
  readonly primary: string;
  readonly secondary: string;
  readonly doubles: number[];
} {
  const status = stringFromDims(options.dims, "status");

  switch (options.name) {
    case "http.request":
      return {
        status,
        primary: stringFromDims(options.dims, "path"),
        secondary: stringFromDims(options.dims, "method"),
        doubles: [
          valueFor(options.values, "durationMs"),
          numberFromDims(options.dims, "status"),
        ],
      };
    case "queue.job":
      return {
        status,
        primary: stringFromDims(options.dims, "queue"),
        secondary: stringFromDims(options.dims, "jobType"),
        doubles: [
          valueFor(options.values, "durationMs"),
          valueFor(options.values, "attempts"),
        ],
      };
    case "db.query":
      return {
        status,
        primary: stringFromDims(options.dims, "operation"),
        secondary: "",
        doubles: [
          valueFor(options.values, "count"),
          valueFor(options.values, "durationMs"),
        ],
      };
    case "r2.operation":
      return {
        status,
        primary: stringFromDims(options.dims, "operation"),
        secondary: "",
        doubles: [
          valueFor(options.values, "count"),
          valueFor(options.values, "durationMs"),
        ],
      };
    case "gemini.call":
      return {
        status,
        primary: stringFromDims(options.dims, "feature"),
        secondary: stringFromDims(options.dims, "model"),
        doubles: [
          valueFor(options.values, "requestTokens"),
          valueFor(options.values, "responseTokens"),
        ],
      };
    case "streaming.operation":
      return {
        status,
        primary: stringFromDims(options.dims, "feature"),
        secondary: stringFromDims(options.dims, "provider"),
        doubles: [
          valueFor(options.values, "durationMs"),
          valueFor(options.values, "sizeBytes"),
        ],
      };
    case "doc.gemini_extraction":
      return {
        status,
        primary: stringFromDims(options.dims, "strategy"),
        secondary: stringFromDims(options.dims, "extractionMethod"),
        doubles: [
          valueFor(options.values, "latencyMs"),
          valueFor(options.values, "sizeBytes"),
        ],
      };
    case "analytics.doc_ingestion_window":
      return {
        status,
        primary: stringFromDims(options.dims, "windowHours"),
        secondary: stringFromDims(options.dims, "threshold"),
        doubles: [
          valueFor(options.values, "totalCount"),
          valueFor(options.values, "failureCount"),
          valueFor(options.values, "manualReviewCount"),
          valueFor(options.values, "failureRate"),
        ],
      };
    case "analytics.cost_window":
      return {
        status,
        primary: stringFromDims(options.dims, "windowHours"),
        secondary: "",
        doubles: [
          valueFor(options.values, "totalUsd"),
          valueFor(options.values, "geminiUsd"),
          valueFor(options.values, "workerUsd"),
          valueFor(options.values, "d1Usd"),
          valueFor(options.values, "r2Usd"),
        ],
      };
    case "analytics.streaming_window":
      return {
        status,
        primary: stringFromDims(options.dims, "windowHours"),
        secondary: "",
        doubles: [
          valueFor(options.values, "maxDurationMs"),
          valueFor(options.values, "maxBytes"),
          valueFor(options.values, "byteLimit"),
          valueFor(options.values, "durationLimit"),
        ],
      };
    case "analytics.queue_reliability_window":
      return {
        status,
        primary: stringFromDims(options.dims, "windowHours"),
        secondary: stringFromDims(options.dims, "threshold"),
        doubles: [
          valueFor(options.values, "totalCount"),
          valueFor(options.values, "failureCount"),
          valueFor(options.values, "successCount"),
          valueFor(options.values, "failureRate"),
          valueFor(options.values, "avgAttempts"),
          valueFor(options.values, "maxAttemptsSeen"),
        ],
      };
    case "analytics.synthetic_smoke":
      return {
        status,
        primary: stringFromDims(options.dims, "worker"),
        secondary: stringFromDims(options.dims, "environment"),
        doubles: [valueFor(options.values, "count")],
      };
    case "language.ai.resolution":
      return {
        status: stringFromDims(options.dims, "effectiveSource"),
        primary: stringFromDims(options.dims, "feature"),
        secondary: stringFromDims(options.dims, "effectiveLanguage"),
        doubles: [booleanFromDims(options.dims, "hasStoredPreference")],
      };
    case "language.guardrail.triggered":
      return {
        status: "triggered",
        primary: stringFromDims(options.dims, "worker"),
        secondary: stringFromDims(options.dims, "expectedLanguage"),
        doubles: [1],
      };
    case "language.guardrail.corrected":
      return {
        status: "corrected",
        primary: stringFromDims(options.dims, "worker"),
        secondary: stringFromDims(options.dims, "expectedLanguage"),
        doubles: [valueFor(options.values, "durationMs")],
      };
    case "language.guardrail.failed":
      return {
        status: "failed",
        primary: stringFromDims(options.dims, "worker"),
        secondary: stringFromDims(options.dims, "expectedLanguage"),
        doubles: [1],
      };
    case "run_all.outcome":
      return {
        status: stringFromDims(options.dims, "parentOutcome"),
        primary: stringFromDims(options.dims, "childTool"),
        secondary: stringFromDims(options.dims, "outcomeCode"),
        doubles: [
          valueFor(options.values, "count"),
          valueFor(options.values, "durationMs"),
        ],
      };
    case "report.quality":
      return {
        status: stringFromDims(options.dims, "stage"),
        primary: stringFromDims(options.dims, "worker"),
        secondary: stringFromDims(options.dims, "valid"),
        doubles: [
          valueFor(options.values, "wordCount"),
          valueFor(options.values, "inlineCitationCount"),
          valueFor(options.values, "referenceCount"),
          valueFor(options.values, "sectionCoverage"),
          valueFor(options.values, "requiredSections"),
          valueFor(options.values, "missingSections"),
          valueFor(options.values, "underDepthSections"),
          booleanFromDims(options.dims, "retryUsed"),
        ],
      };
    case "report.quality.retry_failed":
      return {
        status: "retry_failed",
        primary: stringFromDims(options.dims, "worker"),
        secondary: "",
        doubles: [1],
      };
    case "llm_job.created":
    case "llm_job.claimed":
    case "llm_job.completed":
    case "llm_job.failed":
    case "llm_job.canceled":
    case "llm_job.requeued":
    case "llm_job.stale_write_skipped":
    case "llm_job.swept":
    case "llm_job.legacy_mirror_failed":
      return {
        status,
        primary: stringFromDims(options.dims, "worker"),
        secondary: [
          stringFromDims(options.dims, "jobType"),
          stringFromDims(options.dims, "phase"),
          stringFromDims(options.dims, "hook"),
        ]
          .filter((value) => value.length > 0)
          .join(":"),
        doubles: [
          valueFor(options.values, "count"),
          valueFor(options.values, "attempt"),
          valueFor(options.values, "sweepAttempts"),
          valueFor(options.values, "scanned"),
          valueFor(options.values, "requeued"),
          valueFor(options.values, "markedFailed"),
        ],
      };
    case "notifications.reminder_scheduling":
      return {
        status,
        primary: "reminder_scheduling",
        secondary: "",
        doubles: [
          valueFor(options.values, "processedSchedules"),
          valueFor(options.values, "queuedDeliveries"),
          valueFor(options.values, "disabledSchedules"),
        ],
      };
    case "notifications.todo_reminders":
      return {
        status,
        primary: "todo_reminders",
        secondary: "",
        doubles: [valueFor(options.values, "durationMs")],
      };
    case "notifications.email_notifications":
      return {
        status,
        primary: "email_notifications",
        secondary: "",
        doubles: [valueFor(options.values, "durationMs")],
      };
    case "notifications.scheduled_run":
      return {
        status: stringFromDims(options.dims, "status", "completed"),
        primary: "scheduled_run",
        secondary: "",
        doubles: [valueFor(options.values, "durationMs")],
      };
    case "payments.batch_created":
      return {
        status: "created",
        primary: stringFromDims(options.dims, "processor"),
        secondary: stringFromDims(options.dims, "source", "manual"),
        doubles: [valueFor(options.values, "itemCount")],
      };
    case "payments.batch_processed":
      return {
        status,
        primary: stringFromDims(options.dims, "processor"),
        secondary: "",
        doubles: [valueFor(options.values, "itemCount")],
      };
    case "campaign_export.completed":
      return {
        status: "completed",
        primary: stringFromDims(options.dims, "campaignId"),
        secondary: "",
        doubles: [valueFor(options.values, "recordCount")],
      };
    case "campaign_export.canceled":
      return {
        status: "canceled",
        primary: stringFromDims(options.dims, "campaignId"),
        secondary: "",
        doubles: [valueFor(options.values, "count")],
      };
    case "cohort.matches.refresh":
      return {
        status: "refresh",
        primary: stringFromDims(options.dims, "worker"),
        secondary: "",
        doubles: [
          valueFor(options.values, "campaigns"),
          valueFor(options.values, "matches"),
          valueFor(options.values, "inserted"),
          valueFor(options.values, "removed"),
        ],
      };
    default:
      return {
        status,
        primary: "",
        secondary: "",
        doubles: serialiseLegacyDoubles(options.values),
      };
  }
}

class NoopMetricsDispatcher implements MetricsDispatcher {
  httpRequest(): void {}
  queueJob(): void {}
  record(): void {}
}

class AnalyticsMetricsDispatcher implements MetricsDispatcher {
  constructor(
    private readonly dataset: AnalyticsEngineDataset,
    private readonly scope: MetricScope,
    private readonly logger?: Logger,
  ) {}

  httpRequest(metric: HttpMetricInput): void {
    this.recordEvent("http.request", {
      dims: {
        method: metric.method,
        path: metric.path,
        status: metric.status,
      },
      values: {
        durationMs: metric.durationMs,
      },
      traceId: metric.traceId,
      requestId: metric.requestId,
      error: metric.error,
    });
  }

  queueJob(metric: QueueMetricInput): void {
    this.recordEvent("queue.job", {
      dims: {
        queue: metric.queue,
        jobType: metric.jobType,
        status: metric.status,
      },
      values: {
        durationMs: metric.durationMs ?? 0,
        attempts: metric.attempts ?? 0,
      },
      traceId: metric.traceId,
      requestId: metric.requestId,
      error: metric.error,
    });
  }

  record(
    name: string,
    options: {
      readonly dims?: Record<string, string | number | boolean>;
      readonly values?: Record<string, number>;
      readonly traceId?: Nullable<string>;
      readonly requestId?: Nullable<string>;
      readonly error?: Nullable<string>;
    },
  ): void {
    this.recordEvent(name, options);
  }

  private recordEvent(
    name: string,
    options: {
      readonly dims?: Record<string, string | number | boolean>;
      readonly values?: Record<string, number>;
      readonly traceId?: Nullable<string>;
      readonly requestId?: Nullable<string>;
      readonly error?: Nullable<string>;
    },
  ): void {
    try {
      // Analytics Engine currently accepts a single index value.
      const indexes = [
        sanitiseIndex(`${this.scope}:${name}`, "unknown:unknown"),
      ];

      const dims =
        name === "http.request" ? httpDimensions(options?.dims) : options?.dims;
      const structured = serialiseStructured({
        name,
        dims,
        values: options?.values,
      });

      const restricted =
        this.scope === "deep-search" && Boolean(options?.error);
      const blobs = [
        restricted ? "" : sanitiseBlob(options?.traceId),
        restricted ? "" : sanitiseBlob(options?.requestId),
        restricted
          ? deepSearchFailureCode(options?.error)
          : sanitiseBlob(sanitiseMetricError(options?.error)),
        sanitiseBlob(serialiseJson(dims)),
        sanitiseBlob(serialiseJson(options?.values)),
        sanitiseBlob(structured.status),
        sanitiseBlob(structured.primary),
        sanitiseBlob(structured.secondary),
      ];

      this.dataset.writeDataPoint({
        indexes,
        doubles: structured.doubles,
        blobs,
      });
    } catch (error) {
      if (this.logger) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        this.logger.warn("Failed to write metric", {
          scope: this.scope,
          name,
          error:
            this.scope === "deep-search"
              ? "metric_write_failed"
              : failure.message,
        });
      }
    }
  }
}

export function createMetricsDispatcher(options: {
  readonly dataset?: AnalyticsEngineDataset;
  readonly scope?: MetricScope;
  readonly logger?: Logger;
}): MetricsDispatcher {
  if (!options.dataset) {
    return new NoopMetricsDispatcher();
  }
  return new AnalyticsMetricsDispatcher(
    options.dataset,
    options.scope ?? "unknown",
    options.logger,
  );
}
