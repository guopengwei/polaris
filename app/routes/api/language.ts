import { parseWithZod } from "@conform-to/zod/v3";
import type { ActionFunctionArgs } from "react-router";
import { data, redirect } from "react-router";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { languageFormSchema } from "~/lib/i18n/schema";
import { resolveRequestLanguage, serializeLanguage } from "~/lib/i18n/server";
import { safeRedirect } from "~/lib/utils/redirect.server";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.clone().formData();
  const submission = parseWithZod(formData, { schema: languageFormSchema });

  if (submission.status !== "success") {
    const { language } = await resolveRequestLanguage(request);
    throw data(
      getMergedDictionary(language).dashboard.settings.pages.language.toasts
        .invalidSelection,
      { status: 400 },
    );
  }

  const { language, returnTo } = submission.value;

  return redirect(safeRedirect(returnTo), {
    headers: {
      "Set-Cookie": await serializeLanguage(language),
    },
  });
}
