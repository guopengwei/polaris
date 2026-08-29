import { data, redirect } from "react-router";
import { isColorScheme } from "~/lib/color-scheme/components";
import { serializeColorScheme } from "~/lib/color-scheme/server";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { safeRedirect } from "~/lib/utils/redirect.server";
import type { Route } from "./+types/color-scheme";

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.clone().formData();
  const colorScheme = formData.get("colorScheme");
  if (!isColorScheme(colorScheme)) {
    const { language } = await resolveRequestLanguage(request);
    throw data(
      getMergedDictionary(language).common.messages.invalidColorScheme,
      { status: 400 },
    );
  }

  const returnToValue = formData.get("returnTo");
  const returnTo = typeof returnToValue === "string" ? returnToValue : null;
  return redirect(safeRedirect(returnTo), {
    headers: {
      "Set-Cookie": await serializeColorScheme(colorScheme),
    },
  });
}
