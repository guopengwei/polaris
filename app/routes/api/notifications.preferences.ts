import { type ActionFunctionArgs, data } from "react-router";

import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  getNotificationPreferencesForUser,
  type NotificationPreferenceUpdateInput,
  updateNotificationPreferencesForUser,
} from "~/lib/services/email-notifications.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/notifications.preferences";

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  const preferences = await getNotificationPreferencesForUser(user.id);
  return data(preferences);
}

export async function action({
  request,
  context: _context,
}: ActionFunctionArgs) {
  const { user } = await requireUser(request.headers);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);

  if (request.method.toUpperCase() !== "PUT") {
    return data(
      { error: uiCopy.common.messages.methodNotAllowed },
      { status: 405 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch (_error) {
    return data(
      { error: uiCopy.common.messages.invalidJsonPayload },
      { status: 400 },
    );
  }
  try {
    const preferences = await updateNotificationPreferencesForUser(
      user.id,
      payload as NotificationPreferenceUpdateInput,
    );
    return data(preferences);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : uiCopy.dashboard.settings.pages.email.toasts.saveError;
    return data({ error: message }, { status: 400 });
  }
}
