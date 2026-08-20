import { SUPPORTED_LANGUAGES } from "./config";
import type { LanguageCode } from "./types";

/**
 * Returns the English name of a language code for use in AI prompts.
 * Falls back to "English" if the code is not recognized.
 */
export function getLanguageName(code: LanguageCode | string): string {
  const language = SUPPORTED_LANGUAGES.find((lang) => lang.code === code);
  return language?.label ?? "English";
}

/**
 * Builds a language instruction string for AI prompts.
 * Instructs the AI to respond in the specified language while keeping
 * immutable identifiers and verbatim source quotations unchanged.
 */
export function buildLanguageInstruction(code: LanguageCode | string): string {
  const languageName = getLanguageName(code);

  if (code === "en") {
    return "";
  }

  return `IMPORTANT: Provide all human-facing text in ${languageName}, including diagnoses, staging, treatments, headings, and explanations. Preserve only immutable identifiers (such as gene symbols, variant notation, trial IDs, product names, codes, citation keys) and verbatim source quotations.`;
}
