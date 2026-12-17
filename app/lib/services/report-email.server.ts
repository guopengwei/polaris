import { z } from "zod/v3";

import type { ReportPdfType } from "~/lib/constants/report-pdf";
import { DEFAULT_LANGUAGE, getLanguageMetadata } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import type { LanguageCode, TranslationDictionary } from "~/lib/i18n/types";

export const reportEmailRequestSchema = z.object({
  to: z.string().trim().email(),
  sourceRevision: z
    .string()
    .regex(/^[a-f0-9]{64}$/u)
    .optional(),
});

export type ReportEmailRequest = z.infer<typeof reportEmailRequestSchema>;

export const REPORT_EMAIL_RATE_LIMIT = {
  windowMs: 3_600_000,
  maxRequests: 5,
} as const;

const REPORT_EMAIL_TITLES: Record<
  ReportPdfType,
  (dictionary: TranslationDictionary) => string
> = {
  guideline: (dictionary) => dictionary.dashboard.guidelines.printHeader.title,
  "second-opinion": (dictionary) =>
    dictionary.dashboard.secondOpinionPage.printHeader.title,
  "deep-search": (dictionary) =>
    dictionary.dashboard.deepSearch.reportModal.reportTitle,
  mtb: (dictionary) =>
    dictionary.dashboard.molecularTumorBoard.printHeader.title,
  "trial-search": (dictionary) => dictionary.dashboard.trials.printHeader.title,
  "patient-education": (dictionary) =>
    dictionary.dashboard.explore.patientEducation,
};

function getReportEmailCopy(reportType: ReportPdfType, language: LanguageCode) {
  const resolution = resolveLanguagePreference(language, "stored");
  const dictionary = getMergedDictionary(resolution.effectiveLanguage);
  const requestedLanguage = resolution.requestedLanguage as LanguageCode;

  return {
    title: REPORT_EMAIL_TITLES[reportType](dictionary),
    referenceLabel: dictionary.common.reports.fields.reference,
    tagline: dictionary.common.reports.tagline,
    url: dictionary.common.reports.url,
    availabilityNotice: resolution.fallbackReason
      ? formatTranslation(
          dictionary.common.localeAvailability.emailNoticeTemplate,
          {
            language: getLanguageMetadata(requestedLanguage).nativeName,
          },
        )
      : null,
  };
}

export function getReportEmailLabel(
  reportType: ReportPdfType,
  language: LanguageCode = DEFAULT_LANGUAGE,
): string {
  return getReportEmailCopy(reportType, language).title;
}

export function buildReportEmailSubject(
  reportType: ReportPdfType,
  language: LanguageCode = DEFAULT_LANGUAGE,
): string {
  return getReportEmailLabel(reportType, language);
}

export function buildReportEmailHtml(input: {
  reportType: ReportPdfType;
  reportId: string;
  language?: LanguageCode;
}): string {
  const copy = getReportEmailCopy(
    input.reportType,
    input.language ?? DEFAULT_LANGUAGE,
  );
  return [
    '<div style="font-family: Arial, sans-serif; max-width: 640px;">',
    `<h2>${copy.title}</h2>`,
    `<p>${copy.tagline}</p>`,
    copy.availabilityNotice ? `<p>${copy.availabilityNotice}</p>` : "",
    `<p><strong>${copy.referenceLabel}:</strong> ${input.reportId}</p>`,
    `<p><a href="${copy.url}">${copy.url}</a></p>`,
    "</div>",
  ].join("");
}

export function buildReportEmailText(input: {
  reportType: ReportPdfType;
  reportId: string;
  language?: LanguageCode;
}): string {
  const copy = getReportEmailCopy(
    input.reportType,
    input.language ?? DEFAULT_LANGUAGE,
  );
  return [
    copy.title,
    "",
    copy.tagline,
    ...(copy.availabilityNotice ? ["", copy.availabilityNotice] : []),
    `${copy.referenceLabel}: ${input.reportId}`,
    "",
    copy.url,
  ].join("\n");
}
