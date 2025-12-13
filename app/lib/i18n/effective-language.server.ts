import { isPatientRole } from "~/lib/constants/roles";
import { getPatientLanguagePreference } from "~/lib/services/patient-language.server";
import type { LanguageSource } from "./server";
import { resolveRequestLanguage } from "./server";
import type { LanguageCode } from "./types";

export type EffectiveLanguageInput = {
  request: Request;
  user: { id: string; role: unknown };
};

export type EffectiveAiLanguageSource =
  | "url"
  | "cookie"
  | "stored"
  | "header"
  | "default";

export type EffectiveAiLanguageResolution = {
  language: LanguageCode;
  requestLanguage: LanguageCode;
  requestSource: LanguageSource;
  storedPreference: LanguageCode | null;
  effectiveSource: EffectiveAiLanguageSource;
};

/**
 * Resolve the language to use for patient-facing AI tasks.
 *
 * Rules:
 * - Patients: explicit UI overrides (URL `?lang=` or `__polaris_lang` cookie)
 *   win; otherwise fall back to stored preferredLanguage; otherwise use the
 *   request-derived language (Accept-Language/default).
 * - Non-patient roles: always use the request-derived language.
 */
export async function resolveEffectiveAiLanguage(
  input: EffectiveLanguageInput,
): Promise<LanguageCode> {
  const resolution = await resolveEffectiveAiLanguageResolution(input);
  return resolution.language;
}

export async function resolveEffectiveAiLanguageResolution(
  input: EffectiveLanguageInput,
): Promise<EffectiveAiLanguageResolution> {
  const requestResolution = await resolveRequestLanguage(input.request);
  const requestLanguage = requestResolution.language;
  const requestSource = requestResolution.source;

  if (!isPatientRole(input.user.role)) {
    return {
      language: requestLanguage,
      requestLanguage,
      requestSource,
      storedPreference: null,
      effectiveSource: requestSource,
    };
  }

  if (requestSource === "url" || requestSource === "cookie") {
    return {
      language: requestLanguage,
      requestLanguage,
      requestSource,
      storedPreference: null,
      effectiveSource: requestSource,
    };
  }

  const storedPreference = await getPatientLanguagePreference(input.user.id);
  if (storedPreference) {
    return {
      language: storedPreference,
      requestLanguage,
      requestSource,
      storedPreference,
      effectiveSource: "stored",
    };
  }

  return {
    language: requestLanguage,
    requestLanguage,
    requestSource,
    storedPreference,
    effectiveSource: requestSource,
  };
}
