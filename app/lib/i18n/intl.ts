import { DEFAULT_LANGUAGE } from "./config";
import type { LanguageCode } from "./types";

const INTL_LOCALE_TAG_MAP: Record<LanguageCode, string> = {
  en: "en-US",
  es: "es-ES",
  zh: "zh-CN",
  "zh-Hant": "zh-TW",
  fr: "fr-FR",
  de: "de-DE",
  ja: "ja-JP",
  ko: "ko-KR",
  id: "id-ID",
  ms: "ms-MY",
  th: "th-TH",
  vi: "vi-VN",
  ar: "ar-SA",
  sw: "sw-KE",
  lo: "lo-LA",
  my: "my-MM",
};

export function getIntlLocaleTag(language: LanguageCode | undefined): string {
  return (
    INTL_LOCALE_TAG_MAP[language ?? DEFAULT_LANGUAGE] ??
    INTL_LOCALE_TAG_MAP[DEFAULT_LANGUAGE]
  );
}
