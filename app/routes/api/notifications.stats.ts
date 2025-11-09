import { data } from "react-router";

import { getNotificationStatsForUser } from "~/lib/services/email-notifications.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/notifications.stats";

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  const stats = await getNotificationStatsForUser(user.id);
  return data(stats);
}
