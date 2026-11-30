import { getRuntimeEnv } from "@workers/shared/bindings";
import { createMetricsDispatcher } from "@workers/shared/metrics";

import {
  redactForLogging,
  redactLogText,
  safeErrorDescriptor,
} from "~/lib/observability/redaction";

export interface ErrorContext {
  userId?: string;
  email?: string;
  operation?: string;
  [key: string]: unknown;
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
  error?: string;
  context?: Record<string, unknown>;
  hasUserId: boolean;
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
        hasUserId: options.hasUserId,
      },
      values: {
        count: 1,
      },
      traceId,
      requestId,
      error: options.error,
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
  const safeContext = context && redactForLogging(context);
  const descriptor = safeErrorDescriptor(error);
  const event = redactLogText(message);
  const errorDetails = {
    message: event,
    error: error instanceof Error ? descriptor : descriptor.message,
    context: safeContext,
    timestamp: new Date().toISOString(),
  };

  recordTelemetry({
    level: "error",
    severity: "critical",
    event,
    error: descriptor.name + ":" + descriptor.message,
    context: safeContext,
    hasUserId: typeof context?.userId === "string",
  });

  console.error("[CRITICAL ERROR]", JSON.stringify(errorDetails, null, 2));
}

/**
 * Reports a warning that should be monitored but isn't critical
 */
export function reportWarning(message: string, details?: ErrorContext): void {
  const safeContext = details && redactForLogging(details);
  const event = redactLogText(message);
  const warningDetails = {
    message: event,
    details: safeContext,
    timestamp: new Date().toISOString(),
  };

  recordTelemetry({
    level: "warning",
    severity: "warning",
    event,
    context: safeContext,
    hasUserId: typeof details?.userId === "string",
  });

  console.warn("[WARNING]", JSON.stringify(warningDetails, null, 2));
}
