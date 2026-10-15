import { getLanguageMetadata } from "~/lib/i18n/config";
import {
  fallbackDictionary,
  getMergedDictionary,
  type TranslationDictionary,
} from "~/lib/i18n/dictionaries.sync.server";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import type {
  LanguageCode,
  LanguageDirection,
  LanguageFallbackReason,
} from "~/lib/i18n/types";

import type { LoadedReportData } from "../types";

type PdfMetadata = {
  label: string;
  value: string;
};

export type PdfLocalization = {
  requestedLanguage: string;
  fallbackReason: LanguageFallbackReason;
  language: LanguageCode;
  direction: LanguageDirection;
  dictionary: TranslationDictionary;
  languageName: string;
};

export type PdfPresentation = {
  language: LanguageCode;
  direction: LanguageDirection;
  title: string;
  subtitle: string;
  footerLabel: string;
  pageLabelTemplate: string;
  medicalDisclaimer: {
    label: string;
    text: string;
  };
  metadata: PdfMetadata[];
  notices: string[];
};

type PresentationSource = Pick<
  LoadedReportData,
  "reportType" | "reportId" | "language" | "matchCount"
>;

export function resolvePdfLocalization(
  language: string | null | undefined,
): PdfLocalization {
  const resolvedLanguage = language?.trim() || "en";
  const resolution = resolveLanguagePreference(resolvedLanguage, "stored");
  const dictionary =
    resolution.effectiveLanguage === "en"
      ? fallbackDictionary
      : getMergedDictionary(resolution.effectiveLanguage);

  return {
    requestedLanguage: resolution.requestedLanguage,
    fallbackReason: resolution.fallbackReason,
    language: resolution.effectiveLanguage,
    direction: getLanguageMetadata(resolution.effectiveLanguage).direction,
    dictionary,
    languageName: dictionary.languageName,
  };
}

export function trimTranslatedLabel(value: string): string {
  return value.replace(/[\s:：]+$/u, "").trim();
}

function resolveTitleAndSubtitle(
  data: PresentationSource,
  dictionary: TranslationDictionary,
): Pick<PdfPresentation, "title" | "subtitle"> {
  switch (data.reportType) {
    case "guideline":
      return dictionary.dashboard.guidelines.printHeader;
    case "second-opinion":
      return dictionary.dashboard.secondOpinionPage.printHeader;
    case "deep-search":
      return {
        title: dictionary.dashboard.deepSearch.reportModal.reportTitle,
        subtitle: dictionary.dashboard.deepSearch.reportModal.reportSubtitle,
      };
    case "mtb":
      return dictionary.dashboard.molecularTumorBoard.printHeader;
    case "trial-search":
      return dictionary.dashboard.trials.printHeader;
    case "patient-education":
      return {
        title: dictionary.dashboard.explore.patientEducation,
        subtitle: dictionary.dashboard.explore.patientEducationDescription,
      };
    default:
      return {
        title: data.reportType,
        subtitle: "",
      };
  }
}

export function resolvePdfPresentation(
  data: PresentationSource,
): PdfPresentation {
  const localization = resolvePdfLocalization(data.language);
  const { dictionary } = localization;
  const { title, subtitle } = resolveTitleAndSubtitle(data, dictionary);
  const metadata: PdfMetadata[] = [
    {
      label: dictionary.common.reports.fields.reference,
      value: data.reportId,
    },
    {
      label: dictionary.common.reports.fields.language,
      value: localization.languageName,
    },
  ];

  if (data.reportType === "trial-search") {
    metadata.push({
      label: dictionary.common.reports.fields.trials,
      value: String(data.matchCount ?? 0),
    });
  }

  return {
    language: localization.language,
    direction: localization.direction,
    title,
    subtitle,
    footerLabel: title,
    pageLabelTemplate: dictionary.common.pagination.pageOfTemplate,
    medicalDisclaimer: dictionary.common.reports.medicalDisclaimer,
    notices: [dictionary.common.analysisReportWorkspace.clinicianReviewWarning],
    metadata,
  };
}
