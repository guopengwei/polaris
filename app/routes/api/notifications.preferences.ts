import { type ActionFunctionArgs, data } from "react-router";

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

  if (request.method.toUpperCase() !== "PUT") {
    return data({ error: "Method not allowed" }, { status: 405 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch (_error) {
    return data({ error: "Invalid JSON payload" }, { status: 400 });
  }
  try {
    const preferences = await updateNotificationPreferencesForUser(
      user.id,
      payload as NotificationPreferenceUpdateInput,
    );
    return data(preferences);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update preferences";
    return data({ error: message }, { status: 400 });
  }
}
