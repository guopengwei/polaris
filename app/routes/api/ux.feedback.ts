import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";

import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { recordUxFeedback } from "~/lib/services/ux-analytics.server";
import { reportError } from "~/lib/utils/error-reporting.server";
import {
  createRateLimitKey,
  requireRateLimit,
} from "~/lib/utils/rate-limit.server";
import { UxFeedbackPayloadSchema } from "~/lib/ux-analytics/schema";
import { requireUser } from "~/middlewares/auth-guard";

export async function action({ request }: ActionFunctionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);

  if (request.method !== "POST") {
    return data(
      { error: uiCopy.common.messages.methodNotAllowed },
      { status: 405 },
    );
  }

  try {
    await requireRateLimit(
      createRateLimitKey(user.id, "ux_feedback"),
      {
        windowMs: 60_000,
        maxRequests: 30,
      },
      uiCopy.common.messages.tooManyRequests,
    );

    let body: unknown;
    try {
      body = await request.json();
    } catch (_error) {
      return data(
        { error: uiCopy.common.messages.invalidJsonBody },
        { status: 400 },
      );
    }

    const parsed = UxFeedbackPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return data(
        { error: uiCopy.common.messages.invalidRequest },
        { status: 400 },
      );
    }

    await recordUxFeedback({
      page: parsed.data.page,
      helpful: parsed.data.helpful,
      reason: parsed.data.reason,
      occurredAt: parsed.data.ts ? new Date(parsed.data.ts) : new Date(),
    });

    return data({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }

    reportError("ux_feedback_failed", error, {
      url: request.url,
    });

    return data(
      { error: uiCopy.common.messages.internalServerError },
      { status: 500 },
    );
  }
}
