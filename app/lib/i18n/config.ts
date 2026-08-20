import type { LanguageCode, LanguageDirection } from "./types";

/** Every locale Polaris recognizes, including locales still awaiting review. */
export const KNOWN_LANGUAGES = [
  { code: "en", label: "English", nativeName: "English", direction: "ltr" },
  { code: "es", label: "Spanish", nativeName: "Español", direction: "ltr" },
  {
    code: "zh",
    label: "Chinese (Simplified)",
    nativeName: "中文",
    direction: "ltr",
  },
  {
    code: "zh-Hant",
    label: "Chinese (Traditional)",
    nativeName: "繁體中文",
    direction: "ltr",
  },
  { code: "fr", label: "French", nativeName: "Français", direction: "ltr" },
  { code: "de", label: "German", nativeName: "Deutsch", direction: "ltr" },
  { code: "ja", label: "Japanese", nativeName: "日本語", direction: "ltr" },
  { code: "ko", label: "Korean", nativeName: "한국어", direction: "ltr" },
  {
    code: "id",
    label: "Bahasa Indonesia",
    nativeName: "Bahasa Indonesia",
    direction: "ltr",
  },
  { code: "ms", label: "Malay", nativeName: "Bahasa Melayu", direction: "ltr" },
  { code: "th", label: "Thai", nativeName: "ไทย", direction: "ltr" },
  {
    code: "vi",
    label: "Vietnamese",
    nativeName: "Tiếng Việt",
    direction: "ltr",
  },
  { code: "ar", label: "Arabic", nativeName: "العربية", direction: "rtl" },
  { code: "sw", label: "Swahili", nativeName: "Kiswahili", direction: "ltr" },
  { code: "lo", label: "Lao", nativeName: "ລາວ", direction: "ltr" },
  { code: "my", label: "Burmese", nativeName: "မြန်မာ", direction: "ltr" },
] as const satisfies Array<{
  code: LanguageCode;
  label: string;
  nativeName: string;
  direction: LanguageDirection;
}>;

/**
 * Locales that passed every required review surface and may be presented to
 * users. Keep this list fail-closed; review-manifest validation prevents it
 * from drifting away from the recorded approvals.
 */
export const RELEASED_LANGUAGE_CODES = [
  "en",
  "es",
  "zh",
  "zh-Hant",
  "fr",
  "de",
  "ja",
  "ko",
  "id",
  "ms",
  "th",
  "vi",
  "ar",
  "sw",
  "lo",
  "my",
] as const satisfies readonly LanguageCode[];

export const RELEASED_LANGUAGES = KNOWN_LANGUAGES.filter((language) =>
  RELEASED_LANGUAGE_CODES.includes(
    language.code as (typeof RELEASED_LANGUAGE_CODES)[number],
  ),
);

/** @deprecated Use KNOWN_LANGUAGES or RELEASED_LANGUAGES explicitly. */
export const SUPPORTED_LANGUAGES = KNOWN_LANGUAGES;

export const DEFAULT_LANGUAGE: LanguageCode = "en";

export const KNOWN_LANGUAGE_CODES = KNOWN_LANGUAGES.map(
  (lang) => lang.code,
) as LanguageCode[];

/** @deprecated Use KNOWN_LANGUAGE_CODES. */
export const SUPPORTED_LANGUAGE_CODES = KNOWN_LANGUAGE_CODES;

const LANGUAGE_LOCALE_ALIASES: Record<string, LanguageCode> = {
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

export function isLanguageCode(value: unknown): value is LanguageCode {
  return (
    typeof value === "string" &&
    KNOWN_LANGUAGE_CODES.includes(value as LanguageCode)
  );
}

export function isReleasedLanguageCode(
  value: unknown,
): value is (typeof RELEASED_LANGUAGE_CODES)[number] {
  return (
    isLanguageCode(value) &&
    RELEASED_LANGUAGE_CODES.includes(
      value as (typeof RELEASED_LANGUAGE_CODES)[number],
    )
  );
}

export function resolveKnownLanguageCode(
  language: unknown,
): LanguageCode | null {
  if (isLanguageCode(language)) {
    return language;
  }

  if (typeof language !== "string") {
    return null;
  }

  const trimmed = language.trim();
  if (!trimmed) {
    return null;
  }

  const normalized = trimmed.replace(/_/g, "-").toLowerCase();

  if (normalized === "zh-hant" || normalized.startsWith("zh-hant-")) {
    return "zh-Hant";
  }

  if (normalized === "zh-hans" || normalized.startsWith("zh-hans-")) {
    return "zh";
  }

  const alias = LANGUAGE_LOCALE_ALIASES[normalized];
  if (alias) {
    return alias;
  }

  if (isLanguageCode(normalized)) {
    return normalized;
  }

  if (normalized.includes("-")) {
    const [base] = normalized.split("-");
    const baseAlias = base ? (LANGUAGE_LOCALE_ALIASES[base] ?? base) : null;
    if (isLanguageCode(baseAlias)) {
      return baseAlias;
    }
  }

  return null;
}

export function normalizeLanguage(language: unknown): LanguageCode {
  return resolveKnownLanguageCode(language) ?? DEFAULT_LANGUAGE;
}

export function getLanguageMetadata(code: LanguageCode) {
  return (
    KNOWN_LANGUAGES.find((lang) => lang.code === code) ?? KNOWN_LANGUAGES[0]
  );
}
