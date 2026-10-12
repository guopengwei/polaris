import { createContext, useContext, useMemo } from "react";
import { getLanguageMetadata } from "./config";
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

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  language,
  dictionary,
  children,
}: {
  language: LanguageCode;
  dictionary?: TranslationDictionary;
  children: React.ReactNode;
}) {
  const direction = getLanguageMetadata(language).direction;

  const value = useMemo<I18nContextValue | null>(
    () => (dictionary ? { language, direction, dictionary } : null),
    [language, direction, dictionary],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) {
    throw new Error(
      "Missing i18n dictionary. Ensure the root loader has provided translations.",
    );
  }
  return value;
}

export function useTranslations() {
  return useI18n().dictionary;
}

// The root shell must remain usable when the root loader itself fails.
export function useOptionalTranslations() {
  return useContext(I18nContext)?.dictionary;
}
