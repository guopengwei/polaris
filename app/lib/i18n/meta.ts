import type { TranslationDictionaryOverride } from "./types";

type RouteMatchLike = {
  id: string;
  data?: unknown;
};

let hasLoggedMetaFallback = false;

export function getMetaDictionary(
  matches: ReadonlyArray<RouteMatchLike | undefined>,
): TranslationDictionaryOverride | null {
  const rootMatch = matches.find(
    (match): match is RouteMatchLike => match?.id === "root",
  );
  const rootData = rootMatch?.data;
  if (rootData && typeof rootData === "object" && "dictionary" in rootData) {
    const dictionary = rootData.dictionary;
    if (
      dictionary &&
      typeof dictionary === "object" &&
      !Array.isArray(dictionary)
    ) {
      return dictionary;
    }
  }

  if (import.meta.env.DEV && !hasLoggedMetaFallback) {
    hasLoggedMetaFallback = true;
    void import("~/lib/observability/logger")
      .then(({ createLogger }) =>
        createLogger("i18n.meta").warn(
          "Root metadata dictionary is unavailable.",
        ),
      )
      .catch(() => {});
  }

  return null;
}

// This emergency title is tested against AppInfo.name. Importing the app
// configuration here would pull the sign-in provider icons into every route.
const applicationTitle = "Polaris";

export function pageTitle(title?: string, separator?: " - " | " · ") {
  if (typeof title !== "string") return [{ title: applicationTitle }];
  return [{ title: separator ? title + separator + applicationTitle : title }];
}
