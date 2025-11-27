export function formatTranslation(
  template: string,
  replacements: Record<string, string | number>,
): string {
  return Object.entries(replacements).reduce((result, [key, value]) => {
    return result.replaceAll(`{${key}}`, String(value));
  }, template);
}
