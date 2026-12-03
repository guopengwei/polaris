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
