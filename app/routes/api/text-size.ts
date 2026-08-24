import { parseWithZod } from "@conform-to/zod/v3";
import type { ActionFunctionArgs } from "react-router";
import { data, redirect } from "react-router";

import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { TextSizeSchema } from "~/lib/text-size/components";
import { serializeTextSize } from "~/lib/text-size/server";
import { safeRedirect } from "~/lib/utils/redirect.server";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.clone().formData();
  const submission = parseWithZod(formData, { schema: TextSizeSchema });

  if (submission.status !== "success") {
    const { language } = await resolveRequestLanguage(request);
    throw data(getMergedDictionary(language).common.messages.invalidTextSize, {
      status: 400,
    });
  }

  const { textSize, returnTo } = submission.value;
  return redirect(safeRedirect(returnTo), {
    headers: {
      "Set-Cookie": await serializeTextSize(textSize),
    },
  });
}
