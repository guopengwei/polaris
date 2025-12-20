import type { WorkerLogger } from "./logger";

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
  | "campaign-exports"
  | "molecular-tumor-board"
  | "analytics"
  | "unknown";

type Nullable<T> = T | null | undefined;

const MAX_INDEX_LENGTH = 80;
const MAX_BLOB_LENGTH = 512;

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

class NoopMetricsDispatcher implements MetricsDispatcher {
  httpRequest(): void {}
  queueJob(): void {}
  record(): void {}
}

class AnalyticsMetricsDispatcher implements MetricsDispatcher {
  constructor(
    private readonly dataset: AnalyticsEngineDataset,
    private readonly scope: MetricScope,
    private readonly logger?: WorkerLogger,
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
      const indexes = [
        "metric",
        sanitiseIndex(this.scope, "unknown"),
        sanitiseIndex(name, "unknown"),
      ].filter(Boolean);

      const doubles: number[] = [];
      if (options?.values) {
        for (const value of Object.values(options.values)) {
          if (typeof value === "number" && Number.isFinite(value)) {
            doubles.push(value);
          }
        }
      }

      const blobs = [
        sanitiseBlob(options?.traceId),
        sanitiseBlob(options?.requestId),
        sanitiseBlob(options?.error),
        sanitiseBlob(serialiseJson(options?.dims)),
        sanitiseBlob(serialiseJson(options?.values)),
      ];

      this.dataset.writeDataPoint({
        indexes,
        doubles,
        blobs,
      });
    } catch (error) {
      if (this.logger) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        this.logger.warn("Failed to write metric", {
          scope: this.scope,
          name,
          error: failure.message,
        });
      }
    }
  }
}

export function createMetricsDispatcher(options: {
  readonly dataset?: AnalyticsEngineDataset;
  readonly scope?: MetricScope;
  readonly logger?: WorkerLogger;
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
