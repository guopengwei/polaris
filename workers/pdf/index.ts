import { createWorkerContext } from "@workers/shared/context";
import { jsonResponse } from "@workers/shared/http";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import {
  assertReportPdfMessage,
  type ReportPdfQueueMessage,
} from "@workers/shared/queues";

import { markPdfFailed } from "./data-loaders";
import { generateAndStorePdf } from "./generator";
import { type PdfWorkerEnv, PdfWorkerError } from "./types";

const REPORT_PDF_QUEUE_NAME = "polaris-report-pdf";
const MAX_QUEUE_ATTEMPTS = 5;
const BASE_RETRY_DELAY_SECONDS = 60;

function computeRetryDelaySeconds(attempts: number): number {
  const exponent = Math.max(attempts - 1, 0);
  const baseDelay = BASE_RETRY_DELAY_SECONDS * 2 ** exponent;
  const capped = Math.min(baseDelay, 15 * 60);
  const jittered = Math.round(capped * (0.9 + Math.random() * 0.2));
  return Math.max(1, jittered);
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

async function handleQueue(
  batch: MessageBatch<ReportPdfQueueMessage>,
  env: PdfWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "pdf-worker",
    new Request("https://queue.internal"),
    env,
    execution,
  );
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "unknown",
    logger: context.logger.child({ channel: "queue" }),
  });

  for (const message of batch.messages) {
    let payload: ReportPdfQueueMessage | null = null;

    try {
      payload = assertReportPdfMessage(message.body);
    } catch (error) {
      const failure = toErrorMessage(error);
      context.logger.error("Invalid report-pdf queue payload", {
        error: failure,
        messageId: message.id,
      });
      metrics.queueJob({
        queue: REPORT_PDF_QUEUE_NAME,
        jobType: "report-pdf",
        status: "failed",
        durationMs: 0,
        attempts: message.attempts,
        requestId: context.requestId,
        error: failure,
      });
      message.ack();
      continue;
    }

    const start = Date.now();

    try {
      const result = await generateAndStorePdf(env, payload);
      context.logger.info("Generated report PDF", {
        reportType: payload.reportType,
        reportId: payload.reportId,
        patientId: payload.patientId,
        pdfKey: result.pdfKey,
      });
      metrics.queueJob({
        queue: REPORT_PDF_QUEUE_NAME,
        jobType: "report-pdf",
        status: "succeeded",
        durationMs: Date.now() - start,
        attempts: message.attempts,
        traceId: payload.traceId,
        requestId: context.requestId,
      });
      message.ack();
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      const retryable =
        error instanceof PdfWorkerError ? error.retryable : true;

      metrics.queueJob({
        queue: REPORT_PDF_QUEUE_NAME,
        jobType: "report-pdf",
        status: "failed",
        durationMs: Date.now() - start,
        attempts: message.attempts,
        traceId: payload.traceId,
        requestId: context.requestId,
        error: failure.message,
      });

      context.logger.error("Report PDF generation failed", {
        reportType: payload.reportType,
        reportId: payload.reportId,
        patientId: payload.patientId,
        retryable,
        attempts: message.attempts,
        error: failure.message,
      });

      if (retryable && message.attempts < MAX_QUEUE_ATTEMPTS) {
        message.retry({
          delaySeconds: computeRetryDelaySeconds(message.attempts + 1),
        });
        continue;
      }

      try {
        await markPdfFailed(env, payload);
      } catch (markError) {
        context.logger.error("Failed to mark PDF generation as failed", {
          reportType: payload.reportType,
          reportId: payload.reportId,
          patientId: payload.patientId,
          error: toErrorMessage(markError),
        });
        // A final retry hands the delivery to the queue's configured dead letter.
        message.retry({
          delaySeconds: computeRetryDelaySeconds(message.attempts + 1),
        });
        continue;
      }

      message.ack();
    }
  }
}

export default {
  async fetch(request: Request) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return jsonResponse({ status: "ok" as const });
    }
    return Response.json({ code: "not_found" }, { status: 404 });
  },

  async queue(
    batch: MessageBatch<ReportPdfQueueMessage>,
    env: PdfWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleQueue(batch, env, execution);
  },
};
