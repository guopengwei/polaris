import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LANGUAGE, getLanguageMetadata } from "./config";
import { dictionaries, fallbackDictionary } from "./dictionaries";
import { mergeDictionaries } from "./merge";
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
  const dictionary = useMemo<TranslationDictionary>(() => {
    const selected = dictionaries[language] ?? fallbackDictionary;
    return mergeDictionaries(fallbackDictionary, selected);
  }, [language]);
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
