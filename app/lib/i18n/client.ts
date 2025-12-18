import { DEFAULT_LANGUAGE, isLanguageCode } from "./config";
import type { LanguageCode } from "./types";

export function resolveClientLanguage(request?: Request): LanguageCode {
  if (request) {
    const url = new URL(request.url);
    const language = url.searchParams.get("lang");
    if (isLanguageCode(language)) {
      return language;
    }
  }

  if (typeof document !== "undefined") {
    const language = document.documentElement.lang;
    if (isLanguageCode(language)) {
      return language;
    }
  }

  return DEFAULT_LANGUAGE;
}
