import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { recordSupportQueueEvent } from "~/lib/services/support-queue-analytics.server";
import { reportError } from "~/lib/utils/error-reporting.server";
import {
  createRateLimitKey,
  requireRateLimit,
} from "~/lib/utils/rate-limit.server";
import { requireUser } from "~/middlewares/auth-guard";

export async function action({ request }: ActionFunctionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  if (request.method !== "POST") {
    return data({ error: "method_not_allowed" }, { status: 405 });
  }

  try {
    await requireRateLimit(
      createRateLimitKey(user.id, "queue_analytics"),
      {
        windowMs: 60_000,
        maxRequests: 100,
      },
      uiCopy.common.messages.tooManyRequests,
    );

    let body: unknown;
    try {
      body = await request.json();
    } catch (_error) {
      return data({ error: "invalid_json" }, { status: 400 });
    }

    if (!isAnalyticsPayload(body)) {
      return data({ error: "invalid_payload" }, { status: 400 });
    }

    await recordSupportQueueEvent({
      actorId: user.id,
      event: body.event,
      payload: body.payload,
      occurredAt: body.ts ? new Date(body.ts) : new Date(),
      userAgent: request.headers.get("user-agent"),
      referer: request.headers.get("referer"),
    });

    return data({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }

    reportError("support_queue_analytics_failed", error, {
      url: request.url,
      actorId: user.id,
    });

    return data({ error: "internal_server_error" }, { status: 500 });
  }
}

type AnalyticsPayload = {
  event: string;
  payload?: Record<string, unknown>;
  ts?: number;
};

function isAnalyticsPayload(payload: unknown): payload is AnalyticsPayload {
  if (typeof payload !== "object" || payload === null) {
    return false;
  }
  const record = payload as Record<string, unknown>;
  if (typeof record.event !== "string" || record.event.length === 0) {
    return false;
  }
  if (
    "payload" in record &&
    typeof record.payload !== "object" &&
    record.payload !== undefined
  ) {
    return false;
  }
  if ("ts" in record && typeof record.ts !== "number") {
    return false;
  }
  return true;
}
