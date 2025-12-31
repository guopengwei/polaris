/**
 * Error reporting utility for monitoring critical errors
 * This can be integrated with external monitoring services (Sentry, Datadog, etc.)
 */

import { redactForLogging } from "~/lib/utils/redaction.server";

export interface ErrorContext {
  userId?: string;
  email?: string;
  operation?: string;
  [key: string]: unknown;
}

/**
 * Reports a critical error that should be monitored
 * Currently logs to console with structured format, but can be extended
 * to send to external monitoring services
 */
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

  // TODO: Integrate with external monitoring service (e.g., Sentry)
  // Example: Sentry.captureException(error, { extra: context });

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

  // TODO: Integrate with external monitoring service
  console.warn("[WARNING]", JSON.stringify(warningDetails, null, 2));
}
