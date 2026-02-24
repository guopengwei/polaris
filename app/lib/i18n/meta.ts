import type { TranslationDictionary } from "./types";

type RouteMatchLike = {
  id: string;
  data?: unknown;
};

const fallbackDictionary = {} as TranslationDictionary;
let hasLoggedMetaFallback = false;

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

  if (import.meta.env.DEV && !hasLoggedMetaFallback) {
    hasLoggedMetaFallback = true;
    console.warn(
      "getMetaDictionary fell back to an empty dictionary. Root loader data was unavailable.",
    );
  }

  return fallbackDictionary;
}
