/**
 * Static (synchronous) dictionary imports for server code paths.
 * Client-facing code should use async loaders to keep bundles lean.
 */
import { mergeDictionaries } from "./merge";
import { localePricingOverrides } from "./pricing-locales";
import type {
  LanguageCode,
  TranslationDictionary,
  TranslationDictionaryOverride,
} from "./types";

export type { TranslationDictionary };

import { ar } from "./locales/ar";
import { de } from "./locales/de";
import { en } from "./locales/en";
import { es } from "./locales/es";
import { fr } from "./locales/fr";
import { id } from "./locales/id";
import { ja } from "./locales/ja";
import { ko } from "./locales/ko";
import { lo } from "./locales/lo";
import { ms } from "./locales/ms";
import { my } from "./locales/my";
import { sw } from "./locales/sw";
import { th } from "./locales/th";
import { vi } from "./locales/vi";
import { zh } from "./locales/zh";
import { zh_Hant } from "./locales/zh-Hant";

export const fallbackDictionary: TranslationDictionary = en;

export const dictionaries: Record<LanguageCode, TranslationDictionaryOverride> =
  {
    en: en,
    zh: zh,
    fr: fr,
    de: de,
    "zh-Hant": zh_Hant,
    ja: ja,
    ko: ko,
    id: id,
    ms: ms,
    th: th,
    vi: vi,
    ar: ar,
    es: es,
    sw: sw,
    lo: lo,
    my: my,
  };

export function getMergedDictionary(
  language: LanguageCode,
): TranslationDictionary {
  if (language === "en") {
    return fallbackDictionary;
  }
  const merged = mergeDictionaries(fallbackDictionary, dictionaries[language]);
  const pricingOverride = localePricingOverrides[language];
  if (!pricingOverride) {
    return merged;
  }
  return mergeDictionaries(merged, pricingOverride);
}
