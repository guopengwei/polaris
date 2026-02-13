import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  getUserLanguage,
  getUserLanguagePreference,
  setUserLanguage,
} from "./user-language.server";

/**
 * @deprecated Use user-language.server. Kept as compatibility wrapper.
 * Returns null when no preference is set or the stored value is invalid.
 */
export async function getPatientLanguagePreference(
  patientId: string,
): Promise<LanguageCode | null> {
  return getUserLanguagePreference(patientId);
}

/**
 * @deprecated Use user-language.server. Kept as compatibility wrapper.
 */
export async function getPatientLanguage(
  patientId: string,
): Promise<LanguageCode> {
  return getUserLanguage(patientId);
}

/**
 * @deprecated Use user-language.server. Kept as compatibility wrapper.
 */
export async function setPatientLanguage(
  patientId: string,
  language: LanguageCode,
): Promise<void> {
  await setUserLanguage(patientId, language);
}

/**
 * @deprecated Use user-language.server. Kept as compatibility wrapper.
 */
export async function getOrCreatePatientLanguage(
  patientId: string,
  defaultLanguage: LanguageCode = DEFAULT_LANGUAGE,
): Promise<LanguageCode> {
  const stored = await getUserLanguagePreference(patientId);
  if (stored) {
    return stored;
  }
  await setUserLanguage(patientId, defaultLanguage);
  return defaultLanguage;
}
