import { DEFAULT_GEMINI_MODEL } from "~/lib/gemini/model";

export const DEEP_SEARCH_MODEL = DEFAULT_GEMINI_MODEL;
export const DEEP_SEARCH_FINAL_REPORT_MODEL = DEFAULT_GEMINI_MODEL;
export const MAX_DEEP_SEARCH_ROUNDS = 3 as const;
export const MIN_DEEP_SEARCH_ROUNDS = 1 as const;
export const DEFAULT_DEEP_SEARCH_ROUNDS = MAX_DEEP_SEARCH_ROUNDS;
export const DEEP_SEARCH_NEW_SEARCH_QUERY_PARAM = "startNewSearch" as const;
export const DEEP_SEARCH_NEW_SEARCH_QUERY_VALUE = "true" as const;
export const DEEP_SEARCH_FALLBACK_ROUND_SUMMARY =
  "Unable to generate summary for this round." as const;

export function clampDeepSearchRounds(value: number | undefined): number {
  if (value == null || Number.isNaN(value)) {
    return DEFAULT_DEEP_SEARCH_ROUNDS;
  }
  const rounded = Math.round(value);
  return Math.min(
    Math.max(rounded, MIN_DEEP_SEARCH_ROUNDS),
    MAX_DEEP_SEARCH_ROUNDS,
  );
}
