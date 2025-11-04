import { z } from "zod";

const optionalNumericField = z
  .string()
  .trim()
  .optional()
  .refine(
    (value) =>
      value === undefined ||
      value === "" ||
      !Number.isNaN(Number.parseFloat(value)),
    { message: "Enter a valid number." },
  )
  .transform((value) => {
    if (!value) return null;
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : null;
  });

const requiredNumericField = z
  .string()
  .trim()
  .min(1, "Value is required.")
  .refine((value) => !Number.isNaN(Number.parseFloat(value)), {
    message: "Enter a valid number.",
  })
  .transform((value) => Number.parseFloat(value));

const observationDateField = z
  .string()
  .trim()
  .min(1, "Observation date is required.")
  .pipe(
    z.coerce.date({
      errorMap: () => ({ message: "Enter a valid date." }),
    }),
  );

export const biomarkerEntrySchema = z
  .object({
    intent: z.literal("biomarker:create"),
    biomarker: z
      .string()
      .trim()
      .min(2, "Enter a biomarker name.")
      .max(120, "Biomarker name is too long."),
    value: requiredNumericField,
    unit: z
      .string()
      .trim()
      .max(24, "Unit must be 24 characters or less.")
      .optional()
      .transform((value) => value ?? ""),
    referenceMin: optionalNumericField,
    referenceMax: optionalNumericField,
    observedAt: observationDateField,
  })
  .refine(
    (data) =>
      data.referenceMin == null ||
      data.referenceMax == null ||
      data.referenceMin <= data.referenceMax,
    {
      message: "Minimum cannot exceed maximum.",
      path: ["referenceMax"],
    },
  );

export type BiomarkerEntrySubmission = z.infer<typeof biomarkerEntrySchema>;
export type BiomarkerEntryInput = z.input<typeof biomarkerEntrySchema>;

export const SELF_REPORT_SEVERITY_OPTIONS = [
  "none",
  "mild",
  "moderate",
  "severe",
  "critical",
] as const;

export const selfReportEntrySchema = z
  .object({
    intent: z.literal("self-report:create"),
    category: z
      .string()
      .trim()
      .min(2, "Choose a category.")
      .max(120, "Category is too long."),
    symptom: z
      .string()
      .trim()
      .max(120, "Keep the symptom name short.")
      .optional()
      .transform((value) => (value ? value : null)),
    severity: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value ? value : null))
      .refine(
        (value) =>
          value == null ||
          SELF_REPORT_SEVERITY_OPTIONS.includes(
            value.toLowerCase() as (typeof SELF_REPORT_SEVERITY_OPTIONS)[number],
          ),
        { message: "Select a severity level." },
      )
      .transform((value) => value?.toLowerCase() ?? null),
    notes: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value ? value : null))
      .refine(
        (value) => value == null || value.length <= 2000,
        "Keep the note under 2000 characters.",
      ),
    recordedAt: observationDateField,
  })
  .refine((data) => data.symptom || data.notes, {
    message: "Please include a note or symptom to record.",
    path: ["notes"],
  });

export type SelfReportEntrySubmission = z.infer<typeof selfReportEntrySchema>;
export type SelfReportEntryInput = z.input<typeof selfReportEntrySchema>;
