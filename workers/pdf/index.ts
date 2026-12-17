import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { jsonResponse } from "@workers/shared/http";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import {
  assertReportPdfMessage,
  type ReportPdfQueueMessage,
} from "@workers/shared/queues";
import { withStagingMaintenance } from "@workers/shared/staging-maintenance";
import { and, eq, isNotNull, or } from "drizzle-orm";
import type { CanonicalJobTransitionV2 } from "~/lib/case-refresh/types";
import { llmJobs } from "~/lib/database/schema";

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

// The PDF and its canonical job can finish in either order. The later writer
// wakes Case Refresh; the scheduled reconciler recovers a missing notification.
export async function notifyCaseRefreshPdfReady(
  env: PdfWorkerEnv,
  report: ReportPdfQueueMessage,
) {
  const queue = env.CASE_REFRESH_QUEUE;
  const workers = {
    guideline: "guideline",
    "second-opinion": "second-opinion",
    mtb: "molecular-tumor-board",
    "trial-search": "trial-matcher",
  } as const;
  if (
    !queue ||
    report.reportType === "deep-search" ||
    report.reportType === "patient-education"
  )
    return;
  const job = await getWorkerDb(env).query.llmJobs.findFirst({
    columns: { id: true, refreshItemId: true, resultRef: true },
    where: and(
      eq(llmJobs.patientId, report.patientId),
      eq(llmJobs.worker, workers[report.reportType]),
      eq(llmJobs.status, "completed"),
      isNotNull(llmJobs.refreshItemId),
      or(
        eq(llmJobs.resultRef, report.reportId),
        eq(llmJobs.id, report.reportId),
      ),
    ),
  });
  if (!job?.refreshItemId) return;
  await queue.send({
    type: "canonical_job_transition",
    version: 2,
    state: "completed",
    eventId: `pdf-ready:${job.id}:${report.reportId}`,
    canonicalJobId: job.id,
    refreshItemId: job.refreshItemId,
    occurredAt: Date.now(),
    resultArtifactId: job.resultRef ?? undefined,
  } satisfies CanonicalJobTransitionV2);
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
      try {
        await notifyCaseRefreshPdfReady(env, payload);
      } catch {
        context.logger.warn(
          "Case Refresh PDF notification pending reconciliation",
          { reportType: payload.reportType },
        );
      }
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

const handlers = {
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

export default withStagingMaintenance("pdf", handlers);
