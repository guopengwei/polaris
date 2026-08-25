import { z } from "zod";

export const trialSearchTermsResponseSchema = z.object({
  condition: z.string().optional(),
  biomarkers: z.array(z.string()).optional(),
  location: z.string().optional(),
  conditionKeywords: z.array(z.string()).optional(),
  keywords: z.array(z.string()).optional(),
  mutationKeywords: z.array(z.string()).optional(),
  cancerSubtype: z.string().optional(),
  negativeKeywords: z.array(z.string()).optional(),
  staging: z.string().optional(),
  treatmentStatus: z.string().optional(),
  demographics: z
    .object({
      sex: z.enum(["male", "female", "other"]).optional(),
      minAge: z.number().optional(),
      maxAge: z.number().optional(),
    })
    .optional(),
});

export const candidateEligibilityResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        candidateId: z.unknown().optional(),
        outputs: z.unknown().optional(),
      }),
    )
    .optional(),
});

const unknownObjectSchema = z.record(z.string(), z.unknown());
export const assessmentResponseSchema = unknownObjectSchema;
export const batchAssessmentResponseSchema = z.union([
  unknownObjectSchema,
  z.array(unknownObjectSchema),
]);
