import { z } from "zod";

export type GeminiRoundPayload = {
  queryUsed?: string;
  roundSummary?: string;
  keyFindings?: Array<{
    statement?: string;
    rationale?: string;
    focus?: string;
  }>;
  recommendations?: Array<{ action?: string }>;
  contradictions?: Array<{ topic?: string; statement?: string }>;
};

export const geminiRoundPayloadSchema = z.object({
  queryUsed: z.string().optional(),
  roundSummary: z.string().optional(),
  keyFindings: z
    .array(
      z.object({
        statement: z.string().optional(),
        rationale: z.string().optional(),
        focus: z.string().optional(),
      }),
    )
    .optional(),
  recommendations: z
    .array(z.object({ action: z.string().optional() }))
    .optional(),
  contradictions: z
    .array(
      z.object({
        topic: z.string().optional(),
        statement: z.string().optional(),
      }),
    )
    .optional(),
}) satisfies z.ZodType<GeminiRoundPayload>;
