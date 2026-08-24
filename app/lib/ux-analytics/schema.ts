import { z } from "zod/v3";

// Keep analytics/feedback payloads intentionally small and non-identifying.
// Do NOT include patient IDs, document IDs, free-text, or other PHI.

export const UxEventNameSchema = z.enum([
  "upload_records_clicked",
  "explore_opened",
  "guidelines_run_requested",
  "second_opinion_print_clicked",
  "deep_search_print_clicked",
  "molecular_tumor_board_print_clicked",
]);

export type UxEventName = z.infer<typeof UxEventNameSchema>;

export const UxEventPayloadSchema = z.object({
  event: UxEventNameSchema,
  ts: z.number().int().positive().optional(),
});

export type UxEventPayload = z.infer<typeof UxEventPayloadSchema>;

export const UxFeedbackPageSchema = z.enum([
  "dashboard_overview",
  "dashboard_explore",
  "dashboard_guidelines",
  "dashboard_second_opinion",
  "dashboard_deep_search",
  "dashboard_molecular_tumor_board",
]);

export type UxFeedbackPage = z.infer<typeof UxFeedbackPageSchema>;

export const UxFeedbackReasonSchema = z.enum([
  "too_confusing",
  "too_technical",
  "missing_info",
  "not_sure_next",
  "bug",
  "other",
]);

export type UxFeedbackReason = z.infer<typeof UxFeedbackReasonSchema>;

export const UxFeedbackPayloadSchema = z.object({
  page: UxFeedbackPageSchema,
  helpful: z.boolean(),
  reason: UxFeedbackReasonSchema.optional(),
  ts: z.number().int().positive().optional(),
});

export type UxFeedbackPayload = z.infer<typeof UxFeedbackPayloadSchema>;
