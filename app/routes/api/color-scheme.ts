import { parseWithZod } from "@conform-to/zod/v3";
import { data, redirect } from "react-router";
import { ColorSchemeSchema } from "~/lib/color-scheme/components";
import { serializeColorScheme } from "~/lib/color-scheme/server";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { safeRedirect } from "~/lib/utils/redirect.server";
import type { Route } from "./+types/color-scheme";

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.clone().formData();
  const submission = parseWithZod(formData, { schema: ColorSchemeSchema });

  if (submission.status !== "success") {
    const { language } = await resolveRequestLanguage(request);
    throw data(
      getMergedDictionary(language).common.messages.invalidColorScheme,
      { status: 400 },
    );
  }

  const { colorScheme, returnTo } = submission.value;
  return redirect(safeRedirect(returnTo), {
    headers: {
      "Set-Cookie": await serializeColorScheme(colorScheme),
    },
  });
}
