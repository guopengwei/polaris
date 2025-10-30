import type { WorkerLogger } from "./logger";

export type AlertSeverity = "info" | "warning" | "critical";

export interface AlertPayload {
  readonly worker: string;
  readonly severity: AlertSeverity;
  readonly message: string;
  readonly kind?: string;
  readonly context?: Record<string, unknown>;
}

export interface AlertDispatcher {
  notify(payload: AlertPayload): Promise<void>;
}

export function createAlertDispatcher(
  env: Env,
  logger: WorkerLogger,
  worker: string,
): AlertDispatcher {
  const record = env as unknown as { ALERTS_WEBHOOK_URL?: string };
  const webhook = record.ALERTS_WEBHOOK_URL;
  if (!webhook) {
    return {
      async notify(payload: AlertPayload) {
        logger.debug("Alert dispatcher noop", {
          worker,
          severity: payload.severity,
          message: payload.message,
        });
      },
    };
  }

  return {
    async notify(payload: AlertPayload) {
      try {
        await fetch(webhook, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            worker,
            severity: payload.severity,
            message: payload.message,
            kind: payload.kind ?? "generic",
            context: payload.context ?? {},
            timestamp: new Date().toISOString(),
          }),
        });
      } catch (error) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        logger.warn("Failed to deliver alert", {
          worker,
          message: payload.message,
          severity: payload.severity,
          error: failure.message,
        });
      }
    },
  };
}
