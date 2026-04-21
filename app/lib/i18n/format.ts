import { isLanguageCode } from "./config";
import { getIntlLocaleTag } from "./intl";

export function formatTranslation(
  template: string,
  replacements: Record<string, string | number>,
): string {
  return Object.entries(replacements).reduce((result, [key, value]) => {
    return result.replaceAll(`{${key}}`, String(value));
  }, template);
}

export type CountTranslation = {
  singular: string;
  pluralTemplate?: string;
} & Partial<PluralTranslation>;

function resolveIntlLanguage(language: string | undefined) {
  if (!language) {
    return getIntlLocaleTag(undefined);
  }

  return isLanguageCode(language) ? getIntlLocaleTag(language) : language;
}

export function formatCountTranslation(
  translation: CountTranslation,
  count: number,
  languageOrReplacements: string | Record<string, string | number> = {},
  replacements: Record<string, string | number> = {},
): string {
  const language =
    typeof languageOrReplacements === "string"
      ? languageOrReplacements
      : undefined;
  const resolvedReplacements =
    typeof languageOrReplacements === "string"
      ? replacements
      : languageOrReplacements;

  if (language && translation.one && translation.other) {
    return formatPluralTranslation(
      {
        ...translation,
        one: translation.one,
        other: translation.other,
      },
      count,
      language,
      replacements,
    );
  }

  const template =
    count === 1 ? translation.singular : translation.pluralTemplate;
  return formatTranslation(template ?? translation.singular, {
    count,
    ...resolvedReplacements,
  });
}

export type PluralTranslation = {
  zero?: string;
  one: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
};

export function formatPluralTranslation(
  translation: PluralTranslation,
  count: number,
  language: string,
  replacements: Record<string, string | number> = {},
): string {
  const rules = new Intl.PluralRules(resolveIntlLanguage(language));
  const category = rules.select(count);
  const template =
    translation[category] ?? translation.other ?? translation.one;
  return formatTranslation(template, { count, ...replacements });
}
