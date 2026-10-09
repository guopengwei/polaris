const DECIMAL_DIGIT = /\p{Decimal_Number}/u;
const BIDI_CONTROLS = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu;
const digitCache = new Map<string, string>();

/** Normalize date typography without interpreting circled/superscript numbers. */
export function normalizeDateText(value: string): string {
  return value
    .normalize("NFC")
    .replace(/\p{Decimal_Number}/gu, (digit) => {
      if (/[0-9]/u.test(digit)) return digit;
      const cached = digitCache.get(digit);
      if (cached) return cached;
      const point = digit.codePointAt(0) ?? 0;
      let start = point;
      // Unicode decimal digit sets are consecutive runs of ten code points.
      while (DECIMAL_DIGIT.test(String.fromCodePoint(start - 1))) start -= 1;
      const result = String((point - start) % 10);
      digitCache.set(digit, result);
      return result;
    })
    .replace(BIDI_CONTROLS, "")
    .replace(/[／⁄]/gu, "/")
    .replace(/[．]/gu, ".")
    .replace(/[：]/gu, ":")
    .replace(/[‐‑‒–—−－]/gu, "-")
    .replace(/\s+/gu, " ")
    .trim();
}

export function normalizeMonthName(value: string): string {
  return normalizeDateText(value)
    .toLowerCase()
    .replace(/[.]/gu, "")
    .normalize("NFD")
    .replace(/(?<=\p{Script=Latin})\p{Mark}+/gu, "");
}

// This is the record vocabulary, independent of the current user's UI language.
const MONTH_LOCALES = [
  "en",
  "es",
  "zh",
  "zh-TW",
  "fr",
  "de",
  "ja",
  "ko",
  "id",
  "ms",
  "th",
  "vi",
  "ar",
  "ar-LB",
  "ar-IQ",
  "sw",
  "lo",
  "my",
  "pt",
  "it",
  "ru",
  "uk",
  "pl",
  "hr",
  "cs",
  "sk",
  "sl",
  "sr",
  "nl",
  "sv",
  "da",
  "nb",
  "fi",
  "et",
  "lv",
  "lt",
  "tr",
  "el",
  "he",
  "fa",
  "hi",
  "bn",
  "ta",
  "te",
  "mr",
  "gu",
  "pa",
  "ur",
  "ro",
  "hu",
  "bg",
  "am",
  "ne",
  "si",
  "km",
  "fil",
];
let monthNames: ReadonlyMap<string, number | null> | undefined;
const monthSpellings = new Set<string>();

export function getMonthNames(): ReadonlyMap<string, number | null> {
  if (monthNames) return monthNames;
  const names = new Map<string, number | null>();
  const add = (name: string, month: number) => {
    const key = normalizeMonthName(name);
    if (!key || /^\d+$/u.test(key)) return;
    monthSpellings.add(name);
    monthSpellings.add(name.normalize("NFD"));
    monthSpellings.add(key);
    if (names.has(key) && names.get(key) !== month) names.set(key, null);
    else names.set(key, month);
  };
  for (const locale of Intl.DateTimeFormat.supportedLocalesOf(MONTH_LOCALES)) {
    for (const width of ["long", "short"] as const) {
      for (const withDay of [false, true]) {
        const formatter = new Intl.DateTimeFormat(locale, {
          calendar: "gregory",
          numberingSystem: "latn",
          timeZone: "UTC",
          month: width,
          ...(withDay ? { day: "numeric" } : {}),
        });
        for (let month = 1; month <= 12; month += 1) {
          const part = formatter
            .formatToParts(new Date(Date.UTC(2025, month - 1, 16)))
            .find((item) => item.type === "month");
          if (part) add(part.value, month);
        }
      }
    }
  }
  // Familiar report abbreviations that differ from CLDR's preferred spelling.
  for (const [name, month] of Object.entries({
    sept: 9,
    janv: 1,
    fev: 2,
    fevr: 2,
    jän: 1,
    mär: 3,
    dic: 12,
    set: 9,
  }))
    add(name, month);
  monthNames = names;
  return monthNames;
}

export function getMonthSpellings(): readonly string[] {
  getMonthNames();
  return [...monthSpellings].sort((a, b) => b.length - a.length);
}
