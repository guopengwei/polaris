import type { Logger } from "~/lib/observability/logger";
import {
  createReportPdfQueueMessage,
  enqueueReportPdfMessage,
  normalizeQueueLanguage,
} from "./queues";

type EnqueueReportPdfJobInput = {
  queue: Queue | undefined;
  logger: Logger;
  reportType:
    | "guideline"
    | "second-opinion"
    | "deep-search"
    | "mtb"
    | "trial-search"
    | "patient-education";
  reportId: string;
  patientId: string;
  language: string;
  traceId?: string;
  metadata?: Record<string, unknown>;
};

export async function enqueueReportPdfJob(
  input: EnqueueReportPdfJobInput,
): Promise<boolean> {
  if (!input.queue) {
    input.logger.warn("PDF_QUEUE binding is missing; skipping PDF enqueue", {
      reportType: input.reportType,
      reportId: input.reportId,
      patientId: input.patientId,
    });
    return false;
  }

  try {
    const message = createReportPdfQueueMessage({
      reportType: input.reportType,
      reportId: input.reportId,
      patientId: input.patientId,
      language: normalizeQueueLanguage(input.language),
      traceId: input.traceId,
      metadata: input.metadata,
    });

    await enqueueReportPdfMessage(input.queue, message);

    input.logger.info("Enqueued report PDF job", {
      reportType: input.reportType,
      reportId: input.reportId,
      patientId: input.patientId,
    });

    return true;
  } catch (error) {
    input.logger.warn("Failed to enqueue report PDF job", {
      reportType: input.reportType,
      reportId: input.reportId,
      patientId: input.patientId,
      error: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}
