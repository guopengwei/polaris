import type { LanguageFallbackReason } from "~/lib/i18n/types";
import type { ReportPdfQueueMessage } from "~/lib/validations/report-pdf";

export type PdfWorkerEnv = Env & {
  GROUNDED_EVIDENCE_V1_DEEP_SEARCH?: string;
  GROUNDED_EVIDENCE_V1_SECOND_OPINION?: string;
  GROUNDED_EVIDENCE_V1_MTB?: string;
};

export type LoadedReportData = {
  reportType: ReportPdfQueueMessage["reportType"];
  reportId: string;
  patientId: string;
  language: string;
  requestedLanguage?: string;
  fallbackReason?: LanguageFallbackReason;
  title: string;
  markdown: string;
  educationSourceRef?: string;
  notices?: string[];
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
