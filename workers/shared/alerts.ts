import { Resend } from "resend";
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

const ALERT_RECIPIENT = "daniel.w@dpath.ai";
const FALLBACK_SENDER_NAME = "Polaris Health";
const FALLBACK_SENDER_ADDRESS = "support@dpath.ai";

type AlertEmailEnv = Env & {
  RESEND_API_KEY?: string;
  EMAIL_SENDER_NAME?: string;
  EMAIL_SENDER_ADDRESS?: string;
};

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatAlertEmail(payload: AlertPayload) {
  const timestamp = new Date().toISOString();
  const subject = `[${payload.severity.toUpperCase()}] ${payload.worker}: ${payload.message}`;
  const contextJson = JSON.stringify(payload.context ?? {}, null, 2);
  const escapedContext = escapeHtml(contextJson);

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto;">
      <h2 style="color: #dc2626; margin-bottom: 8px;">${payload.worker} alert</h2>
      <p style="margin: 0 0 12px 0; color: #111827;">
        <strong>Severity:</strong> ${payload.severity}
      </p>
      <p style="margin: 0 0 12px 0; color: #111827;">
        <strong>Message:</strong> ${escapeHtml(payload.message)}
      </p>
      <p style="margin: 0 0 12px 0; color: #111827;">
        <strong>Kind:</strong> ${escapeHtml(payload.kind ?? "generic")}
      </p>
      <p style="margin: 0 0 12px 0; color: #111827;">
        <strong>Timestamp:</strong> ${timestamp}
      </p>
      <div style="background:#f9fafb; border:1px solid #e5e7eb; border-radius:6px; padding:12px;">
        <strong>Context</strong>
        <pre style="white-space:pre-wrap; font-family: monospace; margin: 8px 0 0 0;">${escapedContext}</pre>
      </div>
    </div>
  `;

  const text = [
    `${payload.worker} alert`,
    `Severity: ${payload.severity}`,
    `Message: ${payload.message}`,
    `Kind: ${payload.kind ?? "generic"}`,
    `Timestamp: ${timestamp}`,
    "Context:",
    contextJson,
  ].join("\n");

  return { subject, html, text };
}

export function createAlertDispatcher(
  env: Env,
  logger: WorkerLogger,
  worker: string,
): AlertDispatcher {
  const alertEnv = env as AlertEmailEnv;
  const apiKey = alertEnv.RESEND_API_KEY;
  const senderName = alertEnv.EMAIL_SENDER_NAME ?? FALLBACK_SENDER_NAME;
  const senderAddress =
    alertEnv.EMAIL_SENDER_ADDRESS ?? FALLBACK_SENDER_ADDRESS;

  if (!apiKey) {
    return {
      async notify(payload: AlertPayload) {
        logger.debug("Alert dispatcher noop (missing RESEND_API_KEY)", {
          worker,
          severity: payload.severity,
          message: payload.message,
        });
      },
    };
  }

  const resend = new Resend(apiKey);

  return {
    async notify(payload: AlertPayload) {
      try {
        const { subject, html, text } = formatAlertEmail(payload);
        await resend.emails.send({
          from: `${senderName} <${senderAddress}>`,
          to: ALERT_RECIPIENT,
          subject,
          html,
          text,
        });
      } catch (error) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        logger.warn("Failed to deliver alert email", {
          worker,
          message: payload.message,
          severity: payload.severity,
          error: failure.message,
        });
      }
    },
  };
}
