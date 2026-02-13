import { parseWithZod } from "@conform-to/zod";
import type { ActionFunctionArgs } from "react-router";
import { data, redirect } from "react-router";
import { isPatientRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync";
import { languageFormSchema } from "~/lib/i18n/schema";
import { resolveRequestLanguage, serializeLanguage } from "~/lib/i18n/server";
import { setPatientLanguage } from "~/lib/services/patient-language.server";
import { safeRedirect } from "~/lib/utils/redirect.server";
import { getCurrentUser } from "~/middlewares/auth-guard";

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

  // Best-effort: persist patient preference when authenticated patients toggle UI language.
  try {
    const user = await getCurrentUser(request.headers);
    if (user && isPatientRole(user.role)) {
      await setPatientLanguage(user.id, language);
    }
  } catch (error) {
    console.error("Failed to persist patient language preference.", error);
  }

  return redirect(safeRedirect(returnTo), {
    headers: {
      "Set-Cookie": await serializeLanguage(language),
    },
  });
}
