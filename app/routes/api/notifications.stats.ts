import { data } from "react-router";

import { getNotificationStatsForUser } from "~/lib/services/email-notifications.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/notifications.stats";

export const middleware = [requireAuth];

export async function loader(_: Route.LoaderArgs) {
  const { user } = requireUser();
  const stats = await getNotificationStatsForUser(user.id);
  return data(stats);
}
