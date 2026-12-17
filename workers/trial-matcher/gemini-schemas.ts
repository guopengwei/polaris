import { z } from "zod";

export const trialSearchTermsResponseSchema = z.object({
  condition: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined),
  biomarkers: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? undefined),
  location: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined),
  conditionKeywords: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? undefined),
  keywords: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? undefined),
  mutationKeywords: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? undefined),
  cancerSubtype: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined),
  negativeKeywords: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? undefined),
  staging: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined),
  treatmentStatus: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined),
  demographics: z
    .object({
      sex: z
        .enum(["male", "female", "other"])
        .nullish()
        .transform((v) => v ?? undefined),
      minAge: z
        .number()
        .nullish()
        .transform((v) => v ?? undefined),
      maxAge: z
        .number()
        .nullish()
        .transform((v) => v ?? undefined),
    })
    .nullish()
    .transform((v) => v ?? undefined),
});

const unknownObjectSchema = z.record(z.string(), z.unknown());
export const assessmentResponseSchema = unknownObjectSchema;
export const batchAssessmentResponseSchema = z.union([
  unknownObjectSchema,
  z.array(unknownObjectSchema),
]);

// Compact model output lists only explicit, patient-sourced findings.
export const compactTrialReviewSchema = z.object({
  nctId: z.string(),
  decision: z.enum([
    "Potential Fit",
    "More Information Needed",
    "Likely Ineligible",
  ]),
  rationale: z.string().trim().min(1),
  matched_criteria: z.array(z.string()),
  missing_information: z.array(z.string()),
  reviewed_criteria_count: z.number().int().nonnegative(),
  criteria_assessments: z.array(
    z.object({
      criterion_id: z.string().regex(/^criterion:[1-9]\d*$/u),
      result: z.enum(["met", "not_met"]),
      patient_evidence_refs: z.tuple([z.literal("patient:1")]),
    }),
  ),
});
