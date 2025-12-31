import { en as fallbackDictionary } from "./locales/en";
import type { TranslationDictionary } from "./types";

type RouteMatchLike = {
  id: string;
  data?: unknown;
};

export function getMetaDictionary(
  matches: ReadonlyArray<RouteMatchLike | undefined>,
) {
  const rootMatch = matches.find(
    (match): match is RouteMatchLike => match?.id === "root",
  );
  const rootData = rootMatch?.data as { dictionary?: unknown } | undefined;
  const dictionary = rootData?.dictionary;
  if (dictionary && typeof dictionary === "object") {
    return dictionary as TranslationDictionary;
  }

  return fallbackDictionary;
}
