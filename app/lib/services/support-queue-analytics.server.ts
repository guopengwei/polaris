import { createLogger } from "~/lib/observability/logger";
import { reportError } from "~/lib/utils/error-reporting.server";

const logger = /* @__PURE__ */ createLogger("support-queue-analytics");

type RecordSupportQueueEventArgs = {
  actorId: string;
  event: string;
  payload?: Record<string, unknown>;
  occurredAt?: Date;
  userAgent?: string | null;
  referer?: string | null;
};

export async function recordSupportQueueEvent({
  actorId,
  event,
  payload,
  occurredAt = new Date(),
}: RecordSupportQueueEventArgs): Promise<void> {
  const knownEvent = [
    "patient_opened",
    "filter_change",
    "manual_refresh",
    "configure_alerts_clicked",
  ].includes(event)
    ? event
    : "other";
  const filter = payload?.filter;
  try {
    logger.info("Support queue event", {
      event: knownEvent,
      ...(knownEvent === "filter_change" &&
        typeof filter === "string" &&
        ["all", "unread", "high", "pending-invite"].includes(filter) && {
          filter,
        }),
      occurredAt: occurredAt.toISOString(),
    });
  } catch (error) {
    reportError("support_queue_event_log_failed", error, {
      actorId,
      event: knownEvent,
    });
  }
}
