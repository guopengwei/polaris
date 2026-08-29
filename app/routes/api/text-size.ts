import type { ActionFunctionArgs } from "react-router";
import { data, redirect } from "react-router";

import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { isTextSize } from "~/lib/text-size/components";
import { serializeTextSize } from "~/lib/text-size/server";
import { safeRedirect } from "~/lib/utils/redirect.server";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.clone().formData();
  const textSize = formData.get("textSize");
  if (!isTextSize(textSize)) {
    const { language } = await resolveRequestLanguage(request);
    throw data(getMergedDictionary(language).common.messages.invalidTextSize, {
      status: 400,
    });
  }

  const returnToValue = formData.get("returnTo");
  const returnTo = typeof returnToValue === "string" ? returnToValue : null;
  return redirect(safeRedirect(returnTo), {
    headers: {
      "Set-Cookie": await serializeTextSize(textSize),
    },
  });
}
