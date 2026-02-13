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
};

export function formatCountTranslation(
  translation: CountTranslation,
  count: number,
  replacements: Record<string, string | number> = {},
): string {
  const template =
    count === 1 ? translation.singular : translation.pluralTemplate;
  return formatTranslation(template ?? translation.singular, {
    count,
    ...replacements,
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
  const rules = new Intl.PluralRules(language);
  const category = rules.select(count);
  const template =
    translation[category] ?? translation.other ?? translation.one;
  return formatTranslation(template, { count, ...replacements });
}
