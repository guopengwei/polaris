import type { LanguageCode } from "~/lib/i18n/types";

export type LanguageGuardrailReason =
  | "ok"
  | "expected_en"
  | "too_short"
  | "missing_script"
  | "likely_english";

export type LanguageGuardrailDecision = {
  readonly apply: boolean;
  readonly reason: LanguageGuardrailReason;
};

const MAX_SAMPLE_CHARS = 6000;
const MIN_SAMPLE_CHARS = 200;
const MAX_WORDS = 5000;

const WORD_REGEX = /\p{L}+/gu;

const ENGLISH_STOPWORDS = new Set([
  "the",
  "and",
  "to",
  "of",
  "for",
  "with",
  "you",
  "your",
  "this",
  "that",
  "are",
  "is",
  "from",
  "in",
  "on",
  "as",
  "be",
]);

const ARABIC_REGEX = /\p{Script=Arabic}/gu;
const THAI_REGEX = /\p{Script=Thai}/gu;
const HANGUL_REGEX = /\p{Script=Hangul}/gu;
const HAN_REGEX = /\p{Script=Han}/gu;
const HIRAGANA_REGEX = /\p{Script=Hiragana}/gu;
const KATAKANA_REGEX = /\p{Script=Katakana}/gu;
const LAO_REGEX = /\p{Script=Lao}/gu;
const MYANMAR_REGEX = /\p{Script=Myanmar}/gu;

const MIN_SCRIPT_CHARS = 20;

function sampleText(text: string): string {
  if (!text) return "";
  const trimmed = text.trim();
  if (trimmed.length <= MAX_SAMPLE_CHARS) {
    return trimmed;
  }
  return trimmed.slice(0, MAX_SAMPLE_CHARS);
}

function countRegexMatches(text: string, regex: RegExp): number {
  regex.lastIndex = 0;
  let count = 0;
  while (regex.exec(text)) {
    count += 1;
  }
  return count;
}

function textHasExpectedScript(
  sample: string,
  language: LanguageCode,
): boolean {
  if (!sample) return false;

  switch (language) {
    case "ar":
      return countRegexMatches(sample, ARABIC_REGEX) >= MIN_SCRIPT_CHARS;
    case "th":
      return countRegexMatches(sample, THAI_REGEX) >= MIN_SCRIPT_CHARS;
    case "ko":
      return countRegexMatches(sample, HANGUL_REGEX) >= MIN_SCRIPT_CHARS;
    case "lo":
      return countRegexMatches(sample, LAO_REGEX) >= MIN_SCRIPT_CHARS;
    case "my":
      return countRegexMatches(sample, MYANMAR_REGEX) >= MIN_SCRIPT_CHARS;
    case "zh":
    case "zh-Hant":
      return countRegexMatches(sample, HAN_REGEX) >= MIN_SCRIPT_CHARS;
    case "ja": {
      const count =
        countRegexMatches(sample, HIRAGANA_REGEX) +
        countRegexMatches(sample, KATAKANA_REGEX) +
        countRegexMatches(sample, HAN_REGEX);
      return count >= MIN_SCRIPT_CHARS;
    }
    default:
      return true;
  }
}

function countEnglishStopwords(sample: string): {
  readonly wordCount: number;
  readonly stopwordCount: number;
} {
  WORD_REGEX.lastIndex = 0;
  let wordCount = 0;
  let stopwordCount = 0;

  for (const match of sample.matchAll(WORD_REGEX)) {
    const word = match[0]?.toLowerCase();
    if (!word) continue;
    wordCount += 1;
    if (ENGLISH_STOPWORDS.has(word)) {
      stopwordCount += 1;
    }
    if (wordCount >= MAX_WORDS) break;
  }

  return { wordCount, stopwordCount };
}

export function isTextLikelyEnglish(text: string): boolean {
  const sample = sampleText(text);
  if (sample.length < MIN_SAMPLE_CHARS) {
    return false;
  }
  const { wordCount, stopwordCount } = countEnglishStopwords(sample);
  if (wordCount < 120) {
    return false;
  }

  const ratio = stopwordCount / wordCount;
  return stopwordCount >= 24 && ratio >= 0.045;
}

export function shouldApplyLanguageGuardrail(
  text: string,
  expected: LanguageCode,
): LanguageGuardrailDecision {
  if (expected === "en") {
    return { apply: false, reason: "expected_en" };
  }

  const sample = sampleText(text);
  if (sample.length < MIN_SAMPLE_CHARS) {
    return { apply: false, reason: "too_short" };
  }

  if (!textHasExpectedScript(sample, expected)) {
    return { apply: true, reason: "missing_script" };
  }

  if (isTextLikelyEnglish(sample)) {
    return { apply: true, reason: "likely_english" };
  }

  return { apply: false, reason: "ok" };
}
