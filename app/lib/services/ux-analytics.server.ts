import { createLogger } from "~/lib/observability/logger";
import { reportError } from "~/lib/utils/error-reporting.server";
import type {
  UxEventName,
  UxFeedbackPage,
  UxFeedbackReason,
} from "~/lib/ux-analytics/schema";

const logger = /* @__PURE__ */ createLogger("ux-analytics");

type RecordUxEventArgs = {
  event: UxEventName;
  occurredAt?: Date;
};

type RecordUxFeedbackArgs = {
  page: UxFeedbackPage;
  helpful: boolean;
  reason?: UxFeedbackReason;
  occurredAt?: Date;
};

export async function recordUxEvent({
  event,
  occurredAt = new Date(),
}: RecordUxEventArgs): Promise<void> {
  try {
    logger.info("[ux-event]", { event, occurredAt: occurredAt.toISOString() });
  } catch (error) {
    reportError("ux_event_log_failed", error, {
      event,
    });
  }
}

export async function recordUxFeedback({
  page,
  helpful,
  reason,
  occurredAt = new Date(),
}: RecordUxFeedbackArgs): Promise<void> {
  try {
    logger.info("[ux-feedback]", {
      page,
      helpful,
      reason,
      occurredAt: occurredAt.toISOString(),
    });
  } catch (error) {
    reportError("ux_feedback_log_failed", error, {
      page,
    });
  }
}
