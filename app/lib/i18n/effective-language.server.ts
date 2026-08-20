import { getUserLanguagePreference } from "~/lib/services/user-language.server";
import type { LanguageSource } from "./server";
import {
  type LanguageResolution,
  resolveLanguagePreference,
  resolveRequestLanguage,
} from "./server";
import type { LanguageCode } from "./types";

export type EffectiveLanguageInput = {
  request: Request;
  user: { id: string; role: unknown };
};

export type EffectiveAiLanguageSource = LanguageSource;

export type EffectiveAiLanguageResolution = LanguageResolution & {
  requestLanguage: LanguageCode;
  requestSource: LanguageSource;
  storedPreference: LanguageCode | null;
  effectiveSource: EffectiveAiLanguageSource;
};

/**
 * Resolve the language to use for AI tasks.
 *
 * Source of truth: the account-level stored preference (set in Settings).
 * Fallback: request-derived language (URL/cookie/header/default) only when
 * the account has no stored preference yet.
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
  const requestLanguage = requestResolution.effectiveLanguage;
  const requestSource = requestResolution.source;

  const storedPreference = await getUserLanguagePreference(input.user.id);
  if (storedPreference) {
    const storedResolution = resolveLanguagePreference(
      storedPreference,
      "stored",
    );
    return {
      ...storedResolution,
      requestLanguage,
      requestSource,
      storedPreference,
      effectiveSource: "stored",
    };
  }

  return {
    ...requestResolution,
    requestLanguage,
    requestSource,
    storedPreference: null,
    effectiveSource: requestSource,
  };
}
