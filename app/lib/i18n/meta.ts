import { DEFAULT_LANGUAGE, isLanguageCode } from "./config";
import { getMergedDictionary } from "./dictionaries";
import type { LanguageCode } from "./types";

type RouteMatchLike = {
  id: string;
  data?: unknown;
};

function getLanguageFromMatches(
  matches: ReadonlyArray<RouteMatchLike | undefined>,
): LanguageCode {
  const rootMatch = matches.find(
    (match): match is RouteMatchLike => match?.id === "root",
  );
  const rootData = rootMatch?.data as { language?: unknown } | undefined;
  const language = rootData?.language;
  if (isLanguageCode(language)) {
    return language;
  }
  return DEFAULT_LANGUAGE;
}

export function getMetaDictionary(
  matches: ReadonlyArray<RouteMatchLike | undefined>,
) {
  return getMergedDictionary(getLanguageFromMatches(matches));
}
