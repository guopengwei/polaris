import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LANGUAGE, getLanguageMetadata } from "./config";
import { en as fallbackDictionary } from "./locales/en";
import type {
  LanguageCode,
  LanguageDirection,
  TranslationDictionary,
} from "./types";

export type I18nContextValue = {
  language: LanguageCode;
  direction: LanguageDirection;
  dictionary: TranslationDictionary;
};

const fallbackLanguage = DEFAULT_LANGUAGE;
const fallbackDirection = getLanguageMetadata(fallbackLanguage).direction;

const fallbackI18nContextValue: I18nContextValue = {
  language: fallbackLanguage,
  direction: fallbackDirection,
  dictionary: fallbackDictionary,
};

const I18nContext = createContext<I18nContextValue>(fallbackI18nContextValue);

export function I18nProvider({
  language,
  dictionary,
  children,
}: {
  language: LanguageCode;
  dictionary: TranslationDictionary;
  children: React.ReactNode;
}) {
  const direction = getLanguageMetadata(language).direction;

  const value = useMemo<I18nContextValue>(
    () => ({ language, direction, dictionary }),
    [language, direction, dictionary],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

export function useTranslations() {
  return useI18n().dictionary;
}
