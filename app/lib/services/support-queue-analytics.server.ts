import { reportError } from "~/lib/utils/error-reporting.server";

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
  userAgent,
  referer,
}: RecordSupportQueueEventArgs): Promise<void> {
  try {
    console.info("[support-queue-event]", {
      actorId,
      event,
      payload,
      occurredAt: occurredAt.toISOString(),
      userAgent,
      referer,
    });
  } catch (error) {
    reportError("support_queue_event_log_failed", error, {
      actorId,
      event,
    });
  }
}
