import type { ReportPdfQueueMessage } from "~/lib/validations/report-pdf";

export type PdfWorkerEnv = Env;

export type LoadedReportData = {
  reportType: ReportPdfQueueMessage["reportType"];
  reportId: string;
  patientId: string;
  language: string;
  title: string;
  markdown: string;
  contextHash?: string;
  matchCount?: number;
  promptVersion?: number;
  schemaVersion?: number;
};

export class PdfWorkerError extends Error {
  readonly retryable: boolean;

  constructor(message: string, retryable = true) {
    super(message);
    this.name = "PdfWorkerError";
    this.retryable = retryable;
  }
}
