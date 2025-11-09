import { data } from "react-router";

import { listEmailTemplates } from "~/lib/services/email-notifications.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/notifications.templates";

export async function loader({ request }: Route.LoaderArgs) {
  await requireUser(request.headers);
  return data(listEmailTemplates());
}
