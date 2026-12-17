import { z } from "zod";

export type GeminiStructuredLabResultEntry = {
  name?: string;
  value?: number | string;
  unit?: string;
  date?: string | null;
  qualitativeValue?: string;
  referenceMin?: number | string;
  referenceMax?: number | string;
  category?: string;
  relevanceReasons?: string[];
  abnormalFlag?: boolean;
  sourcePanel?: string;
  clinicalNote?: string;
};

export type GeminiStructuredPayload = {
  clinicalImplications?: string | null;
  documentDate?: string | null;
  entities?: {
    diagnoses?: string[];
    treatments?: string[];
    medications?: string[];
  };
  labResults?: GeminiStructuredLabResultEntry[];
  biomarkers?: GeminiStructuredLabResultEntry[];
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
  labResults: z.array(z.record(z.string(), z.unknown())).optional(),
  biomarkers: z.array(z.record(z.string(), z.unknown())).optional(),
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
