import type { ReportPdfType } from "~/lib/constants/report-pdf";

export const PDF_PRESENTATION_VERSION = 2;
export function buildPdfPresentationKey(input: {
  patientId: string;
  reportType: ReportPdfType;
  reportId: string;
}): string {
  return `reports/${input.patientId}/${input.reportType}/${input.reportId}/presentation-v${PDF_PRESENTATION_VERSION}.pdf`;
}
export function isCurrentPdfPresentation(
  key: string | null | undefined,
): boolean {
  return (
    key?.endsWith(`/presentation-v${PDF_PRESENTATION_VERSION}.pdf`) ?? false
  );
}
