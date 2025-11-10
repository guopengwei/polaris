import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LANGUAGE, getLanguageMetadata } from "./config";
import { dictionaries, type TranslationDictionary } from "./dictionaries";
import type { LanguageCode, LanguageDirection } from "./types";

const fallbackDictionary = dictionaries[DEFAULT_LANGUAGE];

if (!fallbackDictionary) {
  throw new Error("English translation dictionary must be defined");
}

export type I18nContextValue = {
  language: LanguageCode;
  direction: LanguageDirection;
  dictionary: TranslationDictionary;
};

const I18nContext = createContext<I18nContextValue>({
  language: DEFAULT_LANGUAGE,
  direction: getLanguageMetadata(DEFAULT_LANGUAGE).direction,
  dictionary: fallbackDictionary,
});

export function I18nProvider({
  language,
  children,
}: {
  language: LanguageCode;
  children: React.ReactNode;
}) {
  const dictionary = dictionaries[language] ?? fallbackDictionary;
  const direction = getLanguageMetadata(language).direction;

  const value = useMemo<I18nContextValue>(
    () => ({ language, direction, dictionary }),
    [language, direction, dictionary],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return context;
}

export function useTranslations() {
  return useI18n().dictionary;
}
