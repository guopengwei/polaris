import { type ActionFunctionArgs, data } from "react-router";

import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { queueTestEmailForUser } from "~/lib/services/email-notifications.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/notifications.test";

export async function action({
  request,
  context: _context,
}: ActionFunctionArgs) {
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const testEmailT = uiCopy.dashboard.settings.pages.email.testEmail;

  if (request.method.toUpperCase() !== "POST") {
    return data(
      { error: uiCopy.common.messages.methodNotAllowed },
      { status: 405 },
    );
  }

  let payload: { template?: string; data?: Record<string, unknown> }; // fallback type
  try {
    payload = (await request.json()) as typeof payload;
  } catch (_error) {
    return data(
      { error: uiCopy.common.messages.invalidJsonPayload },
      { status: 400 },
    );
  }

  if (!payload.template) {
    return data(
      { error: uiCopy.common.messages.templateRequired },
      { status: 400 },
    );
  }

  const { user } = await requireUser(request);
  try {
    await queueTestEmailForUser(user.id, {
      template: payload.template,
      data: payload.data,
    });
    return data({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : testEmailT.errorToast;
    return data({ error: message }, { status: 400 });
  }
}

export async function loader({ request }: Route.LoaderArgs) {
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  return data(
    { error: uiCopy.common.messages.methodNotAllowed },
    { status: 405 },
  );
}
