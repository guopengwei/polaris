/**
 * Structured logging utility
 * Provides consistent, JSON-formatted logs with severity levels
 */

import { redactForLogging } from "~/lib/utils/redaction.server";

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
      ? (redactForLogging(context) as LogContext)
      : undefined;
  const entry: LogEntry = {
    level,
    message,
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
      ? (redactForLogging(context) as LogContext)
      : undefined;
  const entry: LogEntry = {
    level: "error",
    message,
    timestamp: new Date().toISOString(),
    ...(safeContext && { context: safeContext }),
    error: normalizeError(error),
  };

  const output = JSON.stringify(entry);
  console.error(output);
}

/**
 * Normalize error object for logging
 */
function normalizeError(error: unknown): {
  name: string;
  message: string;
} {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: /^[A-Za-z0-9_.:-]{1,100}$/.test(error.message)
        ? error.message
        : "[REDACTED]",
    };
  }

  if (typeof error === "string") {
    return {
      name: "Error",
      message: /^[A-Za-z0-9_.:-]{1,100}$/.test(error) ? error : "[REDACTED]",
    };
  }

  return {
    name: "UnknownError",
    message: "[REDACTED]",
  };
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
