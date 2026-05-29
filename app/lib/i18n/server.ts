import { createCookie } from "react-router";

import {
  DEFAULT_LANGUAGE,
  getLanguageMetadata,
  isLanguageCode,
} from "./config";
import type { LanguageCode } from "./types";

export type LanguageSource = "url" | "cookie" | "header" | "default";

type LanguageResolution = {
  language: LanguageCode;
  source: LanguageSource;
  setCookie?: string;
};

const languageCookie = createCookie("__polaris_lang", {
  path: "/",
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
      source: "url",
      setCookie: await languageCookie.serialize({ language: urlLang }),
    };
  }

  const cookieHeader = request.headers.get("Cookie");
  const stored = await languageCookie.parse(cookieHeader);
  if (isLanguageCode(stored?.language)) {
    return { language: stored.language, source: "cookie" };
  }

  const acceptLanguage = request.headers.get("accept-language");
  if (acceptLanguage) {
    const preferred = parseAcceptLanguage(acceptLanguage);
    const matched = preferred.find((candidate) => isLanguageCode(candidate));
    if (matched) {
      return { language: matched, source: "header" };
    }
  }

  return { language: DEFAULT_LANGUAGE, source: "default" };
}

export function resolveAcceptLanguageHeader(
  header: string | null,
): LanguageCode | null {
  if (!header) {
    return null;
  }

  const preferred = parseAcceptLanguage(header);
  return preferred.find((candidate) => isLanguageCode(candidate)) ?? null;
}

export function getLanguageDirection(language: LanguageCode) {
  return getLanguageMetadata(language).direction;
}

export function serializeLanguage(language: LanguageCode) {
  return languageCookie.serialize({ language });
}

const LOCALE_ALIASES: Record<string, LanguageCode> = {
  zh: "zh",
  "zh-cn": "zh",
  "zh-hans": "zh",
  "zh-sg": "zh",
  "zh-hant": "zh-Hant",
  "zh-tw": "zh-Hant",
  "zh-hk": "zh-Hant",
  "zh-mo": "zh-Hant",
  "lo-la": "lo",
  "my-mm": "my",
};

function expandLocaleCandidate(locale: string): string[] {
  const normalized = locale.toLowerCase();
  const candidates = new Set<string>();

  const alias = LOCALE_ALIASES[normalized];
  candidates.add(alias ?? normalized);

  if (normalized.includes("-")) {
    const [base] = normalized.split("-");
    const baseAlias = base ? (LOCALE_ALIASES[base] ?? base) : undefined;
    if (baseAlias) {
      candidates.add(baseAlias);
    }
  }

  return [...candidates].filter(Boolean);
}

function parseAcceptLanguage(header: string) {
  const seen = new Set<string>();
  return header
    .split(",")
    .map((value, index) => {
      const [rawLocale = "", ...params] = value.split(";");
      const locale = rawLocale.trim();
      let quality = 1;

      for (const param of params) {
        const trimmed = param.trim();
        if (!trimmed.startsWith("q=")) {
          continue;
        }
        const parsed = Number.parseFloat(trimmed.slice(2));
        if (Number.isFinite(parsed)) {
          quality = Math.max(0, Math.min(1, parsed));
        }
      }

      return { locale, quality, index };
    })
    .filter(
      (entry): entry is { locale: string; quality: number; index: number } =>
        Boolean(entry.locale) && entry.quality > 0,
    )
    .sort((left, right) => {
      if (right.quality !== left.quality) {
        return right.quality - left.quality;
      }
      return left.index - right.index;
    })
    .map((entry) => entry.locale)
    .flatMap(expandLocaleCandidate)
    .filter((locale): locale is string => {
      if (!locale || seen.has(locale)) {
        return false;
      }
      seen.add(locale);
      return true;
    });
}
