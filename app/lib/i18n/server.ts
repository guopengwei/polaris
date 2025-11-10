import { createCookie } from "react-router";

import {
  DEFAULT_LANGUAGE,
  getLanguageMetadata,
  isLanguageCode,
} from "./config";
import type { LanguageCode } from "./types";

type LanguageResolution = {
  language: LanguageCode;
  setCookie?: string;
};

const languageCookie = createCookie("__polaris_lang", {
  maxAge: 31536000,
  sameSite: "lax",
});

export async function resolveRequestLanguage(
  request: Request,
): Promise<LanguageResolution> {
  const url = new URL(request.url);
  const urlLang = url.searchParams.get("lang");
  if (urlLang && isLanguageCode(urlLang)) {
    return {
      language: urlLang,
      setCookie: await languageCookie.serialize({ language: urlLang }),
    };
  }

  const cookieHeader = request.headers.get("Cookie");
  const stored = await languageCookie.parse(cookieHeader);
  if (isLanguageCode(stored?.language)) {
    return { language: stored.language };
  }

  const acceptLanguage = request.headers.get("accept-language");
  if (acceptLanguage) {
    const preferred = parseAcceptLanguage(acceptLanguage);
    const matched = preferred.find((candidate) => isLanguageCode(candidate));
    if (matched) {
      return { language: matched };
    }
  }

  return { language: DEFAULT_LANGUAGE };
}

export function getLanguageDirection(language: LanguageCode) {
  return getLanguageMetadata(language).direction;
}

export function serializeLanguage(language: LanguageCode) {
  return languageCookie.serialize({ language });
}

function parseAcceptLanguage(header: string) {
  return header
    .split(",")
    .map((value) => value.split(";")[0]?.trim())
    .filter((value): value is string => Boolean(value))
    .map((locale) => locale.split("-")[0]?.toLowerCase())
    .filter((locale): locale is string => Boolean(locale));
}
