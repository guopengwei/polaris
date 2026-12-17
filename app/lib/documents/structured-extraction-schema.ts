import { z } from "zod";

// Validate each row independently so one provider type error does not
// discard the other observations (or shift a date repair's row indices).
const resultToken = z.union([z.number().finite(), z.string()]);
const comparison = z.enum(["<", ">", "<=", ">=", "≤", "≥", "="]).nullish();
export const labRowSchema = z.object({
  name: z.string().trim().min(1),
  value: resultToken.nullish(),
  qualitativeValue: z.string().nullish(),
  comparator: comparison,
  operator: comparison,
  unit: z.string().nullish(),
  date: z.string().nullish(),
  referenceMin: resultToken.nullish(),
  referenceMax: resultToken.nullish(),
  category: z.string().nullish(),
  relevanceReasons: z.array(z.string()).nullish(),
  abnormalFlag: z.boolean().nullish(),
  sourcePanel: z.string().nullish(),
  specimen: z.string().nullish(),
  clinicalNote: z.string().nullish(),
});
export type GeminiStructuredLabResultEntry = z.infer<typeof labRowSchema>;

export type GeminiStructuredPayload = {
  clinicalImplications?: string | null;
  documentDate?: string | null;
  entities?: {
    diagnoses?: string[];
    treatments?: string[];
    medications?: string[];
  };
  labResults?: unknown[];
  biomarkers?: unknown[];
  timelineEvents?: Array<{
    eventType?: string;
    eventDate?: string | null;
    title?: string;
    description?: string;
  }>;
};

export const geminiStructuredPayloadSchema = z.object({
  clinicalImplications: z.string().nullable().optional(),
  documentDate: z.string().nullable().optional(),
  entities: z
    .object({
      diagnoses: z.array(z.string()).optional(),
      treatments: z.array(z.string()).optional(),
      medications: z.array(z.string()).optional(),
    })
    .optional(),
  labResults: z.array(z.unknown()).optional(),
  biomarkers: z.array(z.unknown()).optional(),
  timelineEvents: z
    .array(
      z.object({
        eventType: z.string().optional(),
        eventDate: z.string().nullish(),
        title: z.string().optional(),
        description: z.string().optional(),
      }),
    )
    .optional(),
}) satisfies z.ZodType<GeminiStructuredPayload>;
