import { z } from "zod/v3";

import { parseLocaleAwareFiniteNumber } from "~/lib/clinical/number-parser";
import { isLanguageCode } from "~/lib/i18n/config";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import type { LanguageCode, TranslationDictionary } from "~/lib/i18n/types";

function createOptionalNumericField(
  messages: TranslationDictionary["validation"]["patientInsights"],
  locale: string,
) {
  return z
    .string()
    .trim()
    .optional()
    .refine(
      (value) =>
        value === undefined ||
        value === "" ||
        parseLocaleAwareFiniteNumber(value, locale) !== null,
      { message: messages.numberInvalid },
    )
    .transform((value) => {
      if (!value) return null;
      return parseLocaleAwareFiniteNumber(value, locale);
    });
}

function createRequiredNumericField(
  messages: TranslationDictionary["validation"]["patientInsights"],
  locale: string,
) {
  return z
    .string()
    .trim()
    .min(1, messages.valueRequired)
    .refine((value) => parseLocaleAwareFiniteNumber(value, locale) !== null, {
      message: messages.numberInvalid,
    })
    .transform((value): number => {
      const parsed = parseLocaleAwareFiniteNumber(value, locale);
      if (parsed === null) {
        throw new Error("Validated numeric input could not be parsed");
      }
      return parsed;
    });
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

export function createBiomarkerEntrySchema(
  dictionary: TranslationDictionary,
  language: LanguageCode = "en",
  inputLanguage?: FormDataEntryValue | null,
) {
  const messages = dictionary.validation.patientInsights;
  // Parse in the displayed form locale, which may differ from a managed
  // patient's AI preference. Never use this field for authorization.
  const locale = getIntlLocaleTag(
    isLanguageCode(inputLanguage) ? inputLanguage : language,
  );
  const optionalNumericField = createOptionalNumericField(messages, locale);
  const requiredNumericField = createRequiredNumericField(messages, locale);
  const observationDateField = createObservationDateField(messages);

  const numericSchema = z
    .object({
      intent: z.literal("biomarker:create"),
      biomarker: z
        .string()
        .trim()
        .min(2, messages.biomarkerNameRequired)
        .max(120, messages.biomarkerNameTooLong),
      resultType: z.literal("numeric"),
      value: requiredNumericField,
      unit: z
        .string()
        .trim()
        .min(1, messages.unitRequired)
        .max(24, messages.unitTooLong),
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

  const qualitativeSchema = z.object({
    intent: z.literal("biomarker:create"),
    biomarker: z
      .string()
      .trim()
      .min(2, messages.biomarkerNameRequired)
      .max(120, messages.biomarkerNameTooLong),
    resultType: z.literal("qualitative"),
    stringValue: z
      .string()
      .trim()
      .min(1, messages.valueRequired)
      .max(500, messages.valueTooLong),
    unit: z
      .string()
      .trim()
      .max(24, messages.unitTooLong)
      .optional()
      .transform((value) => value ?? ""),
    observedAt: observationDateField,
  });

  return z.union([numericSchema, qualitativeSchema]);
}
type BiomarkerEntrySchema = ReturnType<typeof createBiomarkerEntrySchema>;
export type BiomarkerEntrySubmission = z.infer<BiomarkerEntrySchema>;
export type BiomarkerEntryInput = z.input<BiomarkerEntrySchema>;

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
type SelfReportEntrySchema = ReturnType<typeof createSelfReportEntrySchema>;
export type SelfReportEntrySubmission = z.infer<SelfReportEntrySchema>;
export type SelfReportEntryInput = z.input<SelfReportEntrySchema>;

// Delete schemas
export function createBiomarkerDeleteSchema(dictionary: TranslationDictionary) {
  const messages = dictionary.validation.patientInsights;
  return z.object({
    intent: z.literal("biomarker:delete"),
    id: z.string().trim().min(1, messages.idRequired),
  });
}
export type BiomarkerDeleteSubmission = z.infer<
  ReturnType<typeof createBiomarkerDeleteSchema>
>;

export function createSelfReportDeleteSchema(
  dictionary: TranslationDictionary,
) {
  const messages = dictionary.validation.patientInsights;
  return z.object({
    intent: z.literal("self-report:delete"),
    id: z.string().trim().min(1, messages.idRequired),
  });
}
export type SelfReportDeleteSubmission = z.infer<
  ReturnType<typeof createSelfReportDeleteSchema>
>;

// Update schemas
export function createBiomarkerUpdateSchema(
  dictionary: TranslationDictionary,
  language: LanguageCode = "en",
) {
  const messages = dictionary.validation.patientInsights;
  const locale = getIntlLocaleTag(language);
  const optionalNumericField = createOptionalNumericField(messages, locale);
  const requiredNumericField = createRequiredNumericField(messages, locale);
  const observationDateField = createObservationDateField(messages);

  const numericSchema = z
    .object({
      intent: z.literal("biomarker:update"),
      id: z.string().trim().min(1, messages.idRequired),
      biomarker: z
        .string()
        .trim()
        .min(2, messages.biomarkerNameRequired)
        .max(120, messages.biomarkerNameTooLong),
      resultType: z.literal("numeric"),
      value: requiredNumericField,
      unit: z
        .string()
        .trim()
        .min(1, messages.unitRequired)
        .max(24, messages.unitTooLong),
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

  const qualitativeSchema = z.object({
    intent: z.literal("biomarker:update"),
    id: z.string().trim().min(1, messages.idRequired),
    biomarker: z
      .string()
      .trim()
      .min(2, messages.biomarkerNameRequired)
      .max(120, messages.biomarkerNameTooLong),
    resultType: z.literal("qualitative"),
    stringValue: z
      .string()
      .trim()
      .min(1, messages.valueRequired)
      .max(500, messages.valueTooLong),
    unit: z
      .string()
      .trim()
      .max(24, messages.unitTooLong)
      .optional()
      .transform((value) => value ?? ""),
    observedAt: observationDateField,
  });

  return z.union([numericSchema, qualitativeSchema]);
}
export type BiomarkerUpdateSubmission = z.infer<
  ReturnType<typeof createBiomarkerUpdateSchema>
>;

export function createSelfReportUpdateSchema(
  dictionary: TranslationDictionary,
) {
  const messages = dictionary.validation.patientInsights;
  const observationDateField = createObservationDateField(messages);

  return z
    .object({
      intent: z.literal("self-report:update"),
      id: z.string().trim().min(1, messages.idRequired),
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
export type SelfReportUpdateSubmission = z.infer<
  ReturnType<typeof createSelfReportUpdateSchema>
>;

// Timeline event schemas
export const ALLOWED_EVENT_TYPES = [
  "diagnosis",
  "treatment",
  "test",
  "scan",
  "consultation",
  "surgery",
  "medication",
] as const;

export function createTimelineEventSchema(dictionary: TranslationDictionary) {
  const messages = dictionary.validation.patientInsights;
  const observationDateField = createObservationDateField(messages);

  return z.object({
    intent: z.literal("timeline:create"),
    eventType: z.enum(ALLOWED_EVENT_TYPES, {
      errorMap: () => ({ message: messages.eventTypeInvalid }),
    }),
    eventDate: observationDateField,
    title: z
      .string()
      .trim()
      .min(2, messages.titleRequired)
      .max(200, messages.titleTooLong),
    description: z
      .string()
      .trim()
      .max(1000, messages.descriptionTooLong)
      .optional()
      .transform((value) => value ?? ""),
  });
}
export type TimelineEventSubmission = z.infer<
  ReturnType<typeof createTimelineEventSchema>
>;

export function createTimelineEventDeleteSchema(
  dictionary: TranslationDictionary,
) {
  const messages = dictionary.validation.patientInsights;
  return z.object({
    intent: z.literal("timeline:delete"),
    id: z.string().trim().min(1, messages.idRequired),
  });
}
export type TimelineEventDeleteSubmission = z.infer<
  ReturnType<typeof createTimelineEventDeleteSchema>
>;
