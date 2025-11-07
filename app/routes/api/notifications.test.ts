import { type ActionFunctionArgs, data } from "react-router";

import { queueTestEmailForUser } from "~/lib/services/email-notifications.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/notifications.test";

export const middleware = [requireAuth];

export async function action({ request }: ActionFunctionArgs) {
  if (request.method.toUpperCase() !== "POST") {
    return data({ error: "Method not allowed" }, { status: 405 });
  }

  let payload: { template?: string; data?: Record<string, unknown> }; // fallback type
  try {
    payload = (await request.json()) as typeof payload;
  } catch (_error) {
    return data({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (!payload.template) {
    return data({ error: "Template is required" }, { status: 400 });
  }

  const { user } = requireUser();
  try {
    await queueTestEmailForUser(user.id, {
      template: payload.template,
      data: payload.data,
    });
    return data({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to enqueue test email";
    return data({ error: message }, { status: 400 });
  }
}

export async function loader(_: Route.LoaderArgs) {
  return data({ error: "Method not allowed" }, { status: 405 });
}
