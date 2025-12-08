import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LANGUAGE, getLanguageMetadata } from "./config";
import { dictionaries, type TranslationDictionary } from "./dictionaries";
import type { LanguageCode, LanguageDirection } from "./types";

function mergeDictionaries<T extends object>(base: T, override: T): T {
  if (Array.isArray(base) && Array.isArray(override)) {
    return (override.length ? override : base) as T;
  }

  if (Array.isArray(base)) {
    return base;
  }

  if (Array.isArray(override)) {
    return override as T;
  }

  const result: Record<string, unknown> = {
    ...(base as Record<string, unknown>),
  };

  for (const key of Object.keys(base as Record<string, unknown>)) {
    const baseValue = (base as Record<string, unknown>)[key];
    const overrideValue = (override as Record<string, unknown>)[key];

    if (overrideValue === undefined) {
      result[key] = baseValue;
      continue;
    }

    if (
      baseValue &&
      overrideValue &&
      typeof baseValue === "object" &&
      typeof overrideValue === "object"
    ) {
      result[key] = mergeDictionaries(
        baseValue as Record<string, unknown>,
        overrideValue as Record<string, unknown>,
      );
      continue;
    }

    result[key] = overrideValue;
  }

  for (const key of Object.keys(override as Record<string, unknown>)) {
    if (!(key in result)) {
      result[key] = (override as Record<string, unknown>)[key];
    }
  }

  return result as T;
}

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
