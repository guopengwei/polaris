import { parseWithZod } from "@conform-to/zod";
import type { ActionFunctionArgs } from "react-router";
import { data, redirect } from "react-router";
import { languageFormSchema } from "~/lib/i18n/schema";
import { serializeLanguage } from "~/lib/i18n/server";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.clone().formData();
  const submission = parseWithZod(formData, { schema: languageFormSchema });

  if (submission.status !== "success") {
    throw data("Invalid language selection", { status: 400 });
  }

  const { language, returnTo } = submission.value;

  return redirect(returnTo || "/", {
    headers: {
      "Set-Cookie": await serializeLanguage(language),
    },
  });
}
