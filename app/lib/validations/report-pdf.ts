import { z } from "zod/v3";

import { REPORT_PDF_TYPES } from "~/lib/constants/report-pdf";

export const reportPdfTypeSchema = z.enum(REPORT_PDF_TYPES);

export const reportPdfQueueMessageSchema = z.object({
  version: z.literal(1),
  reportType: reportPdfTypeSchema,
  reportId: z.string().min(8),
  patientId: z.string().min(8),
  language: z.string().optional().default("en"),
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type ReportPdfQueueMessage = z.infer<typeof reportPdfQueueMessageSchema>;
