import type { LanguageCode, TranslationDictionary } from "./types";

export type { TranslationDictionary };

import { en } from "./locales/en";

export const fallbackDictionary: TranslationDictionary = en;

/**
 * Dynamic loaders — each non-English locale is loaded on demand via `import()`.
 * Vite/Rollup will split each into its own chunk automatically.
 */
const loaders: Record<
  Exclude<LanguageCode, "en">,
  () => Promise<Record<string, TranslationDictionary>>
> = {
  ar: () => import("./locales/ar"),
  de: () => import("./locales/de"),
  es: () => import("./locales/es"),
  fr: () => import("./locales/fr"),
  id: () => import("./locales/id"),
  ja: () => import("./locales/ja"),
  ko: () => import("./locales/ko"),
  ms: () => import("./locales/ms"),
  sw: () => import("./locales/sw"),
  th: () => import("./locales/th"),
  vi: () => import("./locales/vi"),
  zh: () => import("./locales/zh"),
  "zh-Hant": () => import("./locales/zh-Hant"),
  lo: () => import("./locales/lo"),
  my: () => import("./locales/my"),
};

/**
 * Asynchronously load a complete reviewed locale dictionary.
 * Only the requested locale is fetched over the network.
 */
export async function loadMergedDictionary(
  language: LanguageCode,
): Promise<TranslationDictionary> {
  if (language === "en") {
    return fallbackDictionary;
  }
  const mod = await loaders[language]();
  return Object.values(mod)[0] as TranslationDictionary;
}
