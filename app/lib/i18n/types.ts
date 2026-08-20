import type { en } from "./locales/en";

export type LanguageCode =
  | "en"
  | "es"
  | "zh"
  | "zh-Hant"
  | "fr"
  | "de"
  | "ja"
  | "ko"
  | "id"
  | "ms"
  | "th"
  | "vi"
  | "ar"
  | "sw"
  | "lo"
  | "my";

export type LanguageDirection = "ltr" | "rtl";

export type LanguageFallbackReason =
  | "locale_not_released"
  | "unsupported_locale"
  | "dictionary_load_failed"
  | null;

export type DeepPartial<T> = T extends readonly (infer U)[]
  ? DeepPartial<U>[]
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export type TranslationDictionary = typeof en;
export type TranslationDictionaryOverride = DeepPartial<TranslationDictionary>;
