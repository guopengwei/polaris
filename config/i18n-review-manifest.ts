import type { LanguageCode } from "../app/lib/i18n/types";

export const I18N_SOURCE_REVISION =
  "4d9f6280b7e701a42cfe8845345630930d300c2e33ca23ec7d41765f34d5fc66" as const;
export const I18N_TRANSLATION_RULE_VERSION = "polaris-i18n-v2" as const;

export const REQUIRED_I18N_REVIEW_SURFACES = [
  "globalAuth",
  "patient",
  "caregiver",
  "admin",
  "communications",
  "artifacts",
  "legalConsent",
  "ai",
] as const;

export type I18nReviewSurface = (typeof REQUIRED_I18N_REVIEW_SURFACES)[number];
type ReviewStatus = "approved" | "pending";

type SurfaceReview = {
  status: ReviewStatus;
  requirement:
    | "canonical_source"
    | "ai_bilingual_general"
    | "ai_bilingual_medical"
    | "ai_bilingual_legal";
  evidence: string | null;
};

type LocaleReview = {
  sourceRevision: string;
  releaseStatus: "released" | "unavailable";
  surfaces: Record<I18nReviewSurface, SurfaceReview>;
};

const requirements: Record<I18nReviewSurface, SurfaceReview["requirement"]> = {
  globalAuth: "ai_bilingual_general",
  patient: "ai_bilingual_medical",
  caregiver: "ai_bilingual_medical",
  admin: "ai_bilingual_general",
  communications: "ai_bilingual_general",
  artifacts: "ai_bilingual_medical",
  legalConsent: "ai_bilingual_legal",
  ai: "ai_bilingual_medical",
};

function reviewedLocale(locale: Exclude<LanguageCode, "en">): LocaleReview {
  return {
    sourceRevision: I18N_SOURCE_REVISION,
    releaseStatus: "released",
    surfaces: Object.fromEntries(
      REQUIRED_I18N_REVIEW_SURFACES.map((surface) => [
        surface,
        {
          status: "approved",
          requirement: requirements[surface],
          evidence: `ai-bilingual:${locale}:${surface}:complete-locales-v2:full-bilingual-review-v2-acknowledged:2026-08-20`,
        },
      ]),
    ) as LocaleReview["surfaces"],
  };
}

export const I18N_REVIEW_MANIFEST: Record<LanguageCode, LocaleReview> = {
  en: {
    sourceRevision: I18N_SOURCE_REVISION,
    releaseStatus: "released",
    surfaces: Object.fromEntries(
      REQUIRED_I18N_REVIEW_SURFACES.map((surface) => [
        surface,
        {
          status: "approved",
          requirement: "canonical_source",
          evidence: "canonical-English-source",
        },
      ]),
    ) as LocaleReview["surfaces"],
  },
  ar: reviewedLocale("ar"),
  de: reviewedLocale("de"),
  es: reviewedLocale("es"),
  fr: reviewedLocale("fr"),
  id: reviewedLocale("id"),
  ja: reviewedLocale("ja"),
  ko: reviewedLocale("ko"),
  lo: reviewedLocale("lo"),
  ms: reviewedLocale("ms"),
  my: reviewedLocale("my"),
  sw: reviewedLocale("sw"),
  th: reviewedLocale("th"),
  vi: reviewedLocale("vi"),
  zh: reviewedLocale("zh"),
  "zh-Hant": reviewedLocale("zh-Hant"),
};

export const I18N_GLOSSARIES: Record<
  LanguageCode,
  {
    status: "canonical" | "ai_reviewed";
    translateClinicalTerminology: true;
    preserve: readonly string[];
  }
> = Object.fromEntries(
  (Object.keys(I18N_REVIEW_MANIFEST) as LanguageCode[]).map((locale) => [
    locale,
    {
      status: locale === "en" ? "canonical" : "ai_reviewed",
      translateClinicalTerminology: true,
      preserve: [
        "Polaris",
        "EGFR",
        "p.V600E",
        "NCT########",
        "citation keys",
        "verbatim source quotations",
      ],
    },
  ]),
) as unknown as Record<
  LanguageCode,
  {
    status: "canonical" | "ai_reviewed";
    translateClinicalTerminology: true;
    preserve: readonly string[];
  }
>;
