export const REPORT_PDF_TYPES = [
  "guideline",
  "second-opinion",
  "deep-search",
  "mtb",
  "trial-search",
  "patient-education",
] as const;

export type ReportPdfType = (typeof REPORT_PDF_TYPES)[number];

export function buildReportPdfDownloadPath(
  reportType: ReportPdfType,
  reportId: string,
) {
  return `/api/reports/${reportType}/${encodeURIComponent(reportId)}/pdf`;
}

export function buildReportPdfEmailPath(
  reportType: ReportPdfType,
  reportId: string,
) {
  return `/api/reports/${reportType}/${encodeURIComponent(reportId)}/email`;
}
