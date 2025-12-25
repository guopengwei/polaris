import { z } from "zod";

import { fallbackDictionary } from "~/lib/i18n/dictionaries";
import type { TranslationDictionary } from "~/lib/i18n/types";

function createOptionalNumericField(
  messages: TranslationDictionary["validation"]["patientInsights"],
) {
  return z
    .string()
    .trim()
    .optional()
    .refine(
      (value) =>
        value === undefined ||
        value === "" ||
        !Number.isNaN(Number.parseFloat(value)),
      { message: messages.numberInvalid },
    )
    .transform((value) => {
      if (!value) return null;
      const parsed = Number.parseFloat(value);
      return Number.isFinite(parsed) ? parsed : null;
    });
}

function createRequiredNumericField(
  messages: TranslationDictionary["validation"]["patientInsights"],
) {
  return z
    .string()
    .trim()
    .min(1, messages.valueRequired)
    .refine((value) => !Number.isNaN(Number.parseFloat(value)), {
      message: messages.numberInvalid,
    })
    .transform((value) => Number.parseFloat(value));
}

function createObservationDateField(
  messages: TranslationDictionary["validation"]["patientInsights"],
) {
  return z
    .string()
    .trim()
    .min(1, messages.observationDateRequired)
    .pipe(
      z.coerce.date({
        errorMap: () => ({ message: messages.dateInvalid }),
      }),
    );
}

export function createBiomarkerEntrySchema(dictionary: TranslationDictionary) {
  const messages = dictionary.validation.patientInsights;
  const optionalNumericField = createOptionalNumericField(messages);
  const requiredNumericField = createRequiredNumericField(messages);
  const observationDateField = createObservationDateField(messages);

  return z
    .object({
      intent: z.literal("biomarker:create"),
      biomarker: z
        .string()
        .trim()
        .min(2, messages.biomarkerNameRequired)
        .max(120, messages.biomarkerNameTooLong),
      value: requiredNumericField,
      unit: z
        .string()
        .trim()
        .max(24, messages.unitTooLong)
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
        message: messages.minCannotExceedMax,
        path: ["referenceMax"],
      },
    );
}

export const biomarkerEntrySchema =
  createBiomarkerEntrySchema(fallbackDictionary);

export type BiomarkerEntrySubmission = z.infer<typeof biomarkerEntrySchema>;
export type BiomarkerEntryInput = z.input<typeof biomarkerEntrySchema>;

export const SELF_REPORT_SEVERITY_OPTIONS = [
  "none",
  "mild",
  "moderate",
  "severe",
  "critical",
] as const;

export function createSelfReportEntrySchema(dictionary: TranslationDictionary) {
  const messages = dictionary.validation.patientInsights;
  const observationDateField = createObservationDateField(messages);

  return z
    .object({
      intent: z.literal("self-report:create"),
      category: z
        .string()
        .trim()
        .min(2, messages.categoryRequired)
        .max(120, messages.categoryTooLong),
      symptom: z
        .string()
        .trim()
        .max(120, messages.symptomTooLong)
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
          { message: messages.severityInvalid },
        )
        .transform((value) => value?.toLowerCase() ?? null),
      notes: z
        .string()
        .trim()
        .optional()
        .transform((value) => (value ? value : null))
        .refine(
          (value) => value == null || value.length <= 2000,
          messages.noteTooLong,
        ),
      recordedAt: observationDateField,
    })
    .refine((data) => data.symptom || data.notes, {
      message: messages.noteOrSymptomRequired,
      path: ["notes"],
    });
}

export const selfReportEntrySchema =
  createSelfReportEntrySchema(fallbackDictionary);

export type SelfReportEntrySubmission = z.infer<typeof selfReportEntrySchema>;
export type SelfReportEntryInput = z.input<typeof selfReportEntrySchema>;
