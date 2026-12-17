import { KNOWN_LANGUAGES } from "./config";
import type { LanguageCode } from "./types";

export function summaryLanguageInstruction(language: LanguageCode): string {
  // Source this from the product locale catalog; every newly supported locale
  // gets an instruction without maintaining a second list in the adapter.
  const target = KNOWN_LANGUAGES.find((entry) => entry.code === language);
  if (!target) throw new Error("Unsupported summary language");
  return `Write the entire response in ${target.label} (${target.nativeName}), language code ${target.code}. Translate template labels and unknown markers; keep clinical codes and exact cited names as needed.`;
}

const expectedScripts: Partial<Record<LanguageCode, RegExp>> = {
  zh: /\p{Script=Han}/gu,
  "zh-Hant": /\p{Script=Han}/gu,
  ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/gu,
  ko: /\p{Script=Hangul}/gu,
  th: /\p{Script=Thai}/gu,
  ar: /\p{Script=Arabic}/gu,
  lo: /\p{Script=Lao}/gu,
  my: /\p{Script=Myanmar}/gu,
};

const SWAHILI_MARKERS = new Set([
  "afya",
  "baada",
  "dalili",
  "hali",
  "hakuna",
  "haina",
  "hatua",
  "hii",
  "ili",
  "ina",
  "katika",
  "kwa",
  "kwenye",
  "matibabu",
  "mgonjwa",
  "mgonjwa",
  "na",
  "ni",
  "taarifa",
  "tiba",
  "uchunguzi",
  "vipimo",
  "ya",
  "yake",
  "za",
]);

/** Conservative wrong-script / obvious fallback guard, not language certification. */
export function hasExpectedSummaryLanguage(
  text: string,
  language: LanguageCode,
): boolean {
  const script = expectedScripts[language];
  if (script) {
    const letters = text.match(/\p{L}/gu)?.length ?? 0;
    const targetLetters = (text.match(script) ?? []).filter((value) =>
      /\p{L}/u.test(value),
    ).length;
    return targetLetters >= 6 && targetLetters >= letters * 0.2;
  }
  if (language === "sw") {
    const words = new Set(text.toLowerCase().match(/\p{L}+/gu) ?? []);
    return [...words].filter((word) => SWAHILI_MARKERS.has(word)).length >= 3;
  }
  return /\p{Script=Latin}/u.test(text);
}
