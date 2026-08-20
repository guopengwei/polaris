import type { LanguageCode } from "../app/lib/i18n/types";

export const I18N_SOURCE_REVISION =
  "91ccc41575f82599dc35f1ad11adf5faa5ad809841709bc26dd8ffe3dbfa18fb" as const;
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
  requirement: "native_language" | "bilingual_medical" | "bilingual_legal";
  evidence: string | null;
};

type LocaleReview = {
  sourceRevision: string;
  releaseStatus: "released" | "unavailable";
  surfaces: Record<I18nReviewSurface, SurfaceReview>;
};

const requirements: Record<I18nReviewSurface, SurfaceReview["requirement"]> = {
  globalAuth: "native_language",
  patient: "bilingual_medical",
  caregiver: "bilingual_medical",
  admin: "native_language",
  communications: "native_language",
  artifacts: "bilingual_medical",
  legalConsent: "bilingual_legal",
  ai: "bilingual_medical",
};

function buildSurfaces(
  status: ReviewStatus,
  evidence: string | null,
): LocaleReview["surfaces"] {
  return Object.fromEntries(
    REQUIRED_I18N_REVIEW_SURFACES.map((surface) => [
      surface,
      { status, requirement: requirements[surface], evidence },
    ]),
  ) as LocaleReview["surfaces"];
}

function pendingLocale(): LocaleReview {
  return {
    sourceRevision: I18N_SOURCE_REVISION,
    releaseStatus: "unavailable",
    surfaces: buildSurfaces("pending", null),
  };
}

export const I18N_REVIEW_MANIFEST: Record<LanguageCode, LocaleReview> = {
  en: {
    sourceRevision: I18N_SOURCE_REVISION,
    releaseStatus: "released",
    surfaces: buildSurfaces("approved", "canonical-English-source"),
  },
  ar: pendingLocale(),
  de: pendingLocale(),
  es: pendingLocale(),
  fr: pendingLocale(),
  id: pendingLocale(),
  ja: pendingLocale(),
  ko: pendingLocale(),
  lo: pendingLocale(),
  ms: pendingLocale(),
  my: pendingLocale(),
  sw: pendingLocale(),
  th: pendingLocale(),
  vi: pendingLocale(),
  zh: pendingLocale(),
  "zh-Hant": pendingLocale(),
};

export const I18N_GLOSSARIES: Record<
  LanguageCode,
  {
    status: "canonical" | "pending_review";
    translateClinicalTerminology: true;
    preserve: readonly string[];
  }
> = Object.fromEntries(
  (Object.keys(I18N_REVIEW_MANIFEST) as LanguageCode[]).map((locale) => [
    locale,
    {
      status: locale === "en" ? "canonical" : "pending_review",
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
    status: "canonical" | "pending_review";
    translateClinicalTerminology: true;
    preserve: readonly string[];
  }
>;
