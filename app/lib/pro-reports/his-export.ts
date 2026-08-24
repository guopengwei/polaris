import { z } from "zod/v3";

export const HIS_EXPORT_REVIEW_WARNING =
  "UNVERIFIED AI DRAFT — CLINICIAN REVIEW REQUIRED." as const;

export const hisExportResultSchema = z.object({
  structured: z.object({
    diagnosis: z.string().min(1),
    staging: z.string().min(1),
    biomarkers: z.array(
      z.object({
        name: z.string().min(1),
        value: z.string().min(1),
        unit: z.string(),
      }),
    ),
    medications: z.array(z.string().min(1)),
    treatmentPlan: z.string().min(1),
  }),
  narrative: z.string().startsWith(HIS_EXPORT_REVIEW_WARNING),
});

export type HisExportResult = z.infer<typeof hisExportResultSchema>;
