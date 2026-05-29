import type { LanguageCode, LanguageDirection } from "./types";

export const SUPPORTED_LANGUAGES = [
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

export const DEFAULT_LANGUAGE: LanguageCode = "en";

export const SUPPORTED_LANGUAGE_CODES = SUPPORTED_LANGUAGES.map(
  (lang) => lang.code,
) as LanguageCode[];

export function isLanguageCode(value: unknown): value is LanguageCode {
  return (
    typeof value === "string" &&
    SUPPORTED_LANGUAGE_CODES.includes(value as LanguageCode)
  );
}

export function getLanguageMetadata(code: LanguageCode) {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.code === code) ??
    SUPPORTED_LANGUAGES[0]
  );
}
