import { getRuntimeEnv } from "@workers/shared/bindings";
import { createMetricsDispatcher } from "@workers/shared/metrics";

import { redactForLogging } from "~/lib/utils/redaction.server";

export interface ErrorContext {
  userId?: string;
  email?: string;
  operation?: string;
  [key: string]: unknown;
}

function formatErrorForMetrics(error: unknown): string {
  if (error instanceof Error) {
    return error.stack ?? `${error.name}: ${error.message}`;
  }

  if (typeof error === "string") {
    return error;
  }

  if (typeof error === "object" && error !== null) {
    try {
      return JSON.stringify(error);
    } catch {
      return String(error);
    }
  }

  return String(error);
}

function resolveTelemetryEnvironment(): string {
  if (
    typeof process !== "undefined" &&
    process.env &&
    typeof process.env.NODE_ENV === "string" &&
    process.env.NODE_ENV.trim()
  ) {
    return process.env.NODE_ENV;
  }

  try {
    const baseUrl = getRuntimeEnv().APP_BASE_URL;
    if (!baseUrl) {
      return "unknown";
    }
    const hostname = new URL(baseUrl).hostname.toLowerCase();
    if (hostname === "localhost" || hostname.endsWith(".localhost")) {
      return "development";
    }
    if (
      hostname.includes("staging") ||
      hostname.includes("preview") ||
      hostname.includes("dev")
    ) {
      return "staging";
    }
    return "production";
  } catch {
    return "unknown";
  }
}

function recordTelemetry(options: {
  level: "error" | "warning";
  severity: "critical" | "warning";
  event: string;
  error?: unknown;
  context?: ErrorContext;
}): void {
  try {
    const env = getRuntimeEnv();
    const metrics = createMetricsDispatcher({
      dataset: env.METRICS,
      scope: "app",
    });
    const operation =
      typeof options.context?.operation === "string" &&
      options.context.operation.trim()
        ? options.context.operation
        : "unknown";
    const traceId =
      typeof options.context?.traceId === "string"
        ? options.context.traceId
        : undefined;
    const requestId =
      typeof options.context?.requestId === "string"
        ? options.context.requestId
        : undefined;

    metrics.record(`${options.level}.reported`, {
      dims: {
        severity: options.severity,
        event: options.event,
        operation,
        environment: resolveTelemetryEnvironment(),
        hasUserId: typeof options.context?.userId === "string",
      },
      values: {
        count: 1,
      },
      traceId,
      requestId,
      error:
        options.error === undefined
          ? undefined
          : formatErrorForMetrics(options.error),
    });
  } catch {
    // Logging remains the fallback when runtime bindings are unavailable.
  }
}

export function reportError(
  message: string,
  error: unknown,
  context?: ErrorContext,
): void {
  const errorDetails = {
    message,
    error:
      error instanceof Error
        ? {
            name: error.name,
            message: error.message,
            stack: error.stack,
          }
        : String(error),
    context: context ? redactForLogging(context) : undefined,
    timestamp: new Date().toISOString(),
  };

  recordTelemetry({
    level: "error",
    severity: "critical",
    event: message,
    error,
    context,
  });

  console.error("[CRITICAL ERROR]", JSON.stringify(errorDetails, null, 2));
}

/**
 * Reports a warning that should be monitored but isn't critical
 */
export function reportWarning(message: string, details?: ErrorContext): void {
  const warningDetails = {
    message,
    details: details ? redactForLogging(details) : undefined,
    timestamp: new Date().toISOString(),
  };

  recordTelemetry({
    level: "warning",
    severity: "warning",
    event: message,
    context: details,
  });

  console.warn("[WARNING]", JSON.stringify(warningDetails, null, 2));
}
