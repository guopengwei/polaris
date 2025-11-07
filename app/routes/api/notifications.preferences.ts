import { type ActionFunctionArgs, data } from "react-router";

import {
  getNotificationPreferencesForUser,
  type NotificationPreferenceUpdateInput,
  updateNotificationPreferencesForUser,
} from "~/lib/services/email-notifications.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/notifications.preferences";

export const middleware = [requireAuth];

export async function loader(_: Route.LoaderArgs) {
  const { user } = requireUser();
  const preferences = await getNotificationPreferencesForUser(user.id);
  return data(preferences);
}

export async function action({ request }: ActionFunctionArgs) {
  if (request.method.toUpperCase() !== "PUT") {
    return data({ error: "Method not allowed" }, { status: 405 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch (_error) {
    return data({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const { user } = requireUser();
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
