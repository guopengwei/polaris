export const REPORT_PDF_TYPES = [
  "guideline",
  "second-opinion",
  "deep-search",
  "mtb",
  "trial-search",
] as const;

export type ReportPdfType = (typeof REPORT_PDF_TYPES)[number];
