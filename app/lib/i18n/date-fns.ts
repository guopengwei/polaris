import type { Locale } from "date-fns";
import {
  arSA,
  de,
  enUS,
  es,
  fr,
  id,
  ja,
  ko,
  ms,
  th,
  vi,
  zhCN,
  zhTW,
} from "date-fns/locale";

import { DEFAULT_LANGUAGE } from "./config";
import type { LanguageCode } from "./types";

const DATE_FNS_LOCALE_MAP: Record<LanguageCode, Locale> = {
  en: enUS,
  es,
  zh: zhCN,
  "zh-Hant": zhTW,
  fr,
  de,
  ja,
  ko,
  id,
  ms,
  th,
  vi,
  ar: arSA,
};

export function getDateFnsLocale(language: LanguageCode | undefined) {
  return (
    DATE_FNS_LOCALE_MAP[language ?? DEFAULT_LANGUAGE] ??
    DATE_FNS_LOCALE_MAP[DEFAULT_LANGUAGE] ??
    enUS
  );
}
