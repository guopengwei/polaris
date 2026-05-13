export const RECOVERED_REPORT_MIN_PAGES = 2;
export const RECOVERED_REPORT_MAX_PAGES = 15;
export const RECOVERED_REPORT_SOURCE_TYPE = "recovered_report" as const;
export const RECOVERED_REPORT_JOB_TYPE = "recover_multipage_report" as const;

export const RECOVERED_REPORT_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
] as const;

export const RECOVERED_REPORT_IMAGE_MIME_SET = new Set<string>(
  RECOVERED_REPORT_IMAGE_MIME_TYPES,
);

export type RecoveredReportSourceType = "upload" | "patient_upload_link";

export type RecoveredReportUploadPage = {
  file: File;
  pageNumber: number;
};

export function assertRecoveredReportPageCount(pageCount: number) {
  return (
    Number.isInteger(pageCount) &&
    pageCount >= RECOVERED_REPORT_MIN_PAGES &&
    pageCount <= RECOVERED_REPORT_MAX_PAGES
  );
}

export function isRecoveredReportImageMime(contentType: string) {
  return RECOVERED_REPORT_IMAGE_MIME_SET.has(contentType);
}
