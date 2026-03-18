import { z } from "zod";

import type { ReportPdfType } from "~/lib/constants/report-pdf";

export const reportEmailRequestSchema = z.object({
  to: z.string().trim().email(),
});

export type ReportEmailRequest = z.infer<typeof reportEmailRequestSchema>;

export const REPORT_EMAIL_RATE_LIMIT = {
  windowMs: 3_600_000,
  maxRequests: 5,
} as const;

const REPORT_EMAIL_LABELS: Record<ReportPdfType, string> = {
  guideline: "Guideline Analysis",
  "second-opinion": "Second Opinion",
  "deep-search": "Deep Search",
  mtb: "Molecular Tumor Board",
  "trial-search": "Trial Search",
  "patient-education": "Patient Education",
};

export function getReportEmailLabel(reportType: ReportPdfType): string {
  return REPORT_EMAIL_LABELS[reportType];
}

export function buildReportEmailSubject(reportType: ReportPdfType): string {
  return `Polaris Health - ${getReportEmailLabel(reportType)} Report`;
}

export function buildReportEmailHtml(input: {
  reportType: ReportPdfType;
  reportId: string;
}): string {
  const label = getReportEmailLabel(input.reportType);
  return [
    '<div style="font-family: Arial, sans-serif; max-width: 640px;">',
    `<h2>${label} Report</h2>`,
    "<p>Your requested report PDF is attached to this email.</p>",
    `<p><strong>Report ID:</strong> ${input.reportId}</p>`,
    "<p>Please handle this document as sensitive health information.</p>",
    "<p>— Polaris Health</p>",
    "</div>",
  ].join("");
}

export function buildReportEmailText(input: {
  reportType: ReportPdfType;
  reportId: string;
}): string {
  return [
    `${getReportEmailLabel(input.reportType)} Report`,
    "",
    "Your requested report PDF is attached to this email.",
    `Report ID: ${input.reportId}`,
    "",
    "Please handle this document as sensitive health information.",
    "",
    "Polaris Health",
  ].join("\n");
}
