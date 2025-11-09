import { data } from "react-router";
import { listEmailNotificationsForUser } from "~/lib/services/email-notifications.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/notifications";

const NOTIFICATION_STATUSES = [
  "pending",
  "sent",
  "failed",
  "cancelled",
] as const;

export async function loader({ request, context: _context }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const validatedStatus = isValidStatus(status);
  const limit = Number.parseInt(url.searchParams.get("limit") ?? "", 10);
  const offset = Number.parseInt(url.searchParams.get("offset") ?? "", 10);

  const notifications = await listEmailNotificationsForUser({
    userId: user.id,
    status: validatedStatus,
    limit: Number.isFinite(limit) ? limit : undefined,
    offset: Number.isFinite(offset) ? offset : undefined,
  });

  return data(notifications);
}

function isValidStatus(
  value: string | null,
): (typeof NOTIFICATION_STATUSES)[number] | undefined {
  if (!value) return undefined;
  return NOTIFICATION_STATUSES.includes(value as never)
    ? (value as (typeof NOTIFICATION_STATUSES)[number])
    : undefined;
}
