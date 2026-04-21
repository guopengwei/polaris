import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { toCareRole } from "~/lib/constants/roles";
import { getThreadUpdates } from "~/lib/services/messaging.server";
import { requireUser } from "~/middlewares/auth-guard";

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const url = new URL(request.url);
  const since = url.searchParams.get("since");

  if (!since) {
    return data(
      {
        error: "since_required",
        errorCode: "since_required",
      },
      { status: 400 },
    );
  }

  const updates = await getThreadUpdates({
    userId: user.id,
    userRole: toCareRole(user.role),
    since: new Date(since),
  });

  const signature = `${updates.totalUnread}:${updates.updatedThreadIds.join(",")}`;

  return data({
    ...updates,
    signature,
  });
}
