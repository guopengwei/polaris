import { data } from "react-router";

import { listEmailTemplates } from "~/lib/services/email-notifications.server";
import { requireAuth } from "~/middlewares/auth-guard";
import type { Route } from "./+types/notifications.templates";

export const middleware = [requireAuth];

export async function loader(_: Route.LoaderArgs) {
  return data(listEmailTemplates());
}
