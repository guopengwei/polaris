/**
 * Structured logging utility
 * Provides consistent, JSON-formatted logs with severity levels
 */

import {
  redactForLogging,
  redactLogText,
  safeErrorDescriptor,
} from "~/lib/observability/redaction";

export type LogLevel = "debug" | "info" | "warn" | "error" | "critical";

export type LogContext = {
  [key: string]: unknown;
};

type LogEntry = {
  level: LogLevel;
  message: string;
  timestamp: string;
  context?: LogContext;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
};

/**
 * Log a message with structured context
 */
function log(level: LogLevel, message: string, context?: LogContext): void {
  const safeContext =
    context && Object.keys(context).length > 0
      ? redactForLogging(context)
      : undefined;
  const entry: LogEntry = {
    level,
    message: redactLogText(message),
    timestamp: new Date().toISOString(),
    ...(safeContext && { context: safeContext }),
  };

  // In production, send to logging service (e.g., Axiom, Datadog, Sentry)
  // For now, output to console in structured format
  const output = JSON.stringify(entry);

  switch (level) {
    case "debug":
      console.debug(output);
      break;
    case "info":
      console.info(output);
      break;
    case "warn":
      console.warn(output);
      break;
    case "error":
    case "critical":
      console.error(output);
      break;
  }
}

/**
 * Log an error with structured context
 */
function logError(message: string, error: unknown, context?: LogContext): void {
  const safeContext =
    context && Object.keys(context).length > 0
      ? redactForLogging(context)
      : undefined;
  const entry: LogEntry = {
    level: "error",
    message: redactLogText(message),
    timestamp: new Date().toISOString(),
    ...(safeContext && { context: safeContext }),
    error: safeErrorDescriptor(error),
  };

  const output = JSON.stringify(entry);
  console.error(output);
}

/**
 * Logger instance with convenience methods
 */
export const logger = {
  debug: (message: string, context?: LogContext) =>
    log("debug", message, context),
  info: (message: string, context?: LogContext) =>
    log("info", message, context),
  warn: (message: string, context?: LogContext) =>
    log("warn", message, context),
  error: (message: string, errorOrContext?: unknown, context?: LogContext) => {
    if (errorOrContext instanceof Error || typeof errorOrContext === "string") {
      logError(message, errorOrContext, context);
    } else {
      log("error", message, errorOrContext as LogContext);
    }
  },
  critical: (message: string, error: unknown, context?: LogContext) => {
    logError(message, error, { ...context, severity: "critical" });
  },
};

/**
 * Create a child logger with additional context
 */
export function createLogger(baseContext: LogContext) {
  return {
    debug: (message: string, context?: LogContext) =>
      log("debug", message, { ...baseContext, ...context }),
    info: (message: string, context?: LogContext) =>
      log("info", message, { ...baseContext, ...context }),
    warn: (message: string, context?: LogContext) =>
      log("warn", message, { ...baseContext, ...context }),
    error: (
      message: string,
      errorOrContext?: unknown,
      context?: LogContext,
    ) => {
      if (
        errorOrContext instanceof Error ||
        typeof errorOrContext === "string"
      ) {
        logError(message, errorOrContext, { ...baseContext, ...context });
      } else {
        log("error", message, {
          ...baseContext,
          ...(errorOrContext as LogContext),
        });
      }
    },
    critical: (message: string, error: unknown, context?: LogContext) => {
      logError(message, error, {
        ...baseContext,
        ...context,
        severity: "critical",
      });
    },
  };
}
