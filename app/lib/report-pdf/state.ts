export const REPORT_PDF_STATES = [
  "not_requested",
  "generating",
  "ready",
  "failed",
  "missing",
] as const;

export type ReportPdfState = (typeof REPORT_PDF_STATES)[number];

type ResolveReportPdfStateInput = {
  readonly exists?: boolean;
  readonly reportStatus?: string | null;
  readonly pdfKey?: string | null;
};

export function resolveReportPdfState(
  input: ResolveReportPdfStateInput,
): ReportPdfState {
  if (input.exists === false) {
    return "missing";
  }

  const pdfKey = input.pdfKey?.trim();
  if (pdfKey === "failed") {
    return "failed";
  }

  if (pdfKey) {
    return "ready";
  }

  return input.reportStatus === "completed" ? "generating" : "not_requested";
}

export function shouldPollReportPdfState(state: ReportPdfState): boolean {
  return state === "generating";
}
