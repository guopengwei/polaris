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

export class LanguageGenerationError extends Error {
  readonly code = "language_generation_failed" as const;

  constructor(
    readonly expectedLanguage: LanguageCode,
    readonly artifact: string,
    readonly reason: LanguageGuardrailReason,
  ) {
    super(
      `Generated ${artifact} did not satisfy the ${expectedLanguage} language contract (${reason}).`,
    );
    this.name = "LanguageGenerationError";
  }
}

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

  const letterCount = countRegexMatches(sample, /\p{L}/gu);
  const requiredScriptChars = Math.min(
    MIN_SCRIPT_CHARS,
    Math.max(3, Math.ceil(letterCount * 0.2)),
  );
  switch (language) {
    case "ar":
      return countRegexMatches(sample, ARABIC_REGEX) >= requiredScriptChars;
    case "th":
      return countRegexMatches(sample, THAI_REGEX) >= requiredScriptChars;
    case "ko":
      return countRegexMatches(sample, HANGUL_REGEX) >= requiredScriptChars;
    case "lo":
      return countRegexMatches(sample, LAO_REGEX) >= requiredScriptChars;
    case "my":
      return countRegexMatches(sample, MYANMAR_REGEX) >= requiredScriptChars;
    case "zh":
    case "zh-Hant":
      return countRegexMatches(sample, HAN_REGEX) >= requiredScriptChars;
    case "ja": {
      const count =
        countRegexMatches(sample, HIRAGANA_REGEX) +
        countRegexMatches(sample, KATAKANA_REGEX) +
        countRegexMatches(sample, HAN_REGEX);
      return count >= requiredScriptChars;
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
  const { wordCount, stopwordCount } = countEnglishStopwords(sample);
  if (sample.length < MIN_SAMPLE_CHARS) {
    return (
      wordCount >= 6 && stopwordCount >= 2 && stopwordCount / wordCount >= 0.2
    );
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
  if (!textHasExpectedScript(sample, expected)) {
    return { apply: true, reason: "missing_script" };
  }

  if (isTextLikelyEnglish(sample)) {
    return { apply: true, reason: "likely_english" };
  }

  if (sample.length < MIN_SAMPLE_CHARS) {
    return { apply: false, reason: "too_short" };
  }

  return { apply: false, reason: "ok" };
}

export function assertGeneratedLanguage(
  text: string,
  expected: LanguageCode,
  artifact: string,
): void {
  const decision = shouldApplyLanguageGuardrail(text, expected);
  if (decision.apply) {
    throw new LanguageGenerationError(expected, artifact, decision.reason);
  }
}
