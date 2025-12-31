import { DEFAULT_LANGUAGE, getLanguageMetadata } from "./config";
import type {
  LanguageCode,
  LanguageDirection,
  TranslationDictionary,
} from "./types";

export type RuntimeI18nState = {
  language: LanguageCode;
  direction: LanguageDirection;
  dictionary: TranslationDictionary;
};

function readRuntimeState(): RuntimeI18nState | null {
  if (typeof window === "undefined") {
    return null;
  }

  const runtime = (window as unknown as { __POLARIS_I18N__?: unknown })
    .__POLARIS_I18N__;
  if (!runtime || typeof runtime !== "object") {
    return null;
  }

  return runtime as RuntimeI18nState;
}

export function getRuntimeDictionary(): TranslationDictionary {
  const runtime = readRuntimeState();
  if (runtime?.dictionary) {
    return runtime.dictionary;
  }

  throw new Error(
    "Missing runtime i18n dictionary. Ensure the root I18n provider is mounted.",
  );
}

export function getRuntimeLanguage(): LanguageCode {
  const runtime = readRuntimeState();
  return runtime?.language ?? DEFAULT_LANGUAGE;
}

export function getRuntimeDirection(): LanguageDirection {
  const runtime = readRuntimeState();
  return runtime?.direction ?? getLanguageMetadata(DEFAULT_LANGUAGE).direction;
}
