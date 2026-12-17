import { createLogger } from "~/lib/observability/logger";
import { safeErrorDescriptor } from "~/lib/observability/redaction";

const logger = /* @__PURE__ */ createLogger("patient-reminders");
export const REMINDER_CADENCES = ["daily", "weekly", "monthly"] as const;
export type ReminderCadence = (typeof REMINDER_CADENCES)[number];

export const REMINDER_CHANNELS = ["email"] as const;
export type ReminderChannel = "email" | "sms" | "push";

export const REMINDER_DELIVERY_STATUSES = [
  "pending",
  "queued",
  "sent",
  "failed",
  "canceled",
] as const;
export type ReminderDeliveryStatus =
  (typeof REMINDER_DELIVERY_STATUSES)[number];

export type ReminderScheduleCalculationInput = {
  cadence: ReminderCadence;
  sendMinutes: number;
  referenceDate?: Date;
  monthlyAnchorDay?: number | null;
};

export function normaliseSendMinutes(value: number): number {
  if (Number.isNaN(value) || !Number.isFinite(value)) {
    return 480;
  }
  const clamped = Math.max(0, Math.min(1439, Math.trunc(value)));
  return clamped;
}

export function calculateNextRun({
  cadence,
  sendMinutes,
  referenceDate = new Date(),
  monthlyAnchorDay,
}: ReminderScheduleCalculationInput): Date {
  const minutes = normaliseSendMinutes(sendMinutes);
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  const now = new Date(referenceDate);
  const candidate = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      hours,
      mins,
      0,
      0,
    ),
  );

  if (cadence === "monthly") {
    const anchorDay = monthlyAnchorDay ?? now.getUTCDate();
    const setMonthlyDay = (monthOffset: number) => {
      candidate.setUTCFullYear(
        now.getUTCFullYear(),
        now.getUTCMonth() + monthOffset + 1,
        0,
      );
      candidate.setUTCDate(Math.min(anchorDay, candidate.getUTCDate()));
    };
    setMonthlyDay(0);
    if (candidate <= now) setMonthlyDay(1);
  } else if (candidate <= now) {
    candidate.setUTCDate(
      candidate.getUTCDate() + (cadence === "weekly" ? 7 : 1),
    );
  }

  return candidate;
}

export function serialiseChannels(channels: ReminderChannel[]): string {
  const unique = Array.from(new Set(channels));
  return JSON.stringify(unique);
}

export function parseChannels(
  value: string | null | undefined,
): ReminderChannel[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    const allowed = new Set<string>(REMINDER_CHANNELS);
    return parsed.filter(
      (item): item is ReminderChannel =>
        typeof item === "string" && allowed.has(item as ReminderChannel),
    );
  } catch (error) {
    logger.warn("Failed to parse reminder channels payload", {
      failure: safeErrorDescriptor(error),
    });
    return [];
  }
}

export function toIsoTimestamp(
  value: Date | number | null | undefined,
): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "number") {
    const timestamp = value < 1_000_000_000_000 ? value * 1000 : value;
    return new Date(timestamp).toISOString();
  }
  return null;
}

export function isReminderCadence(value: string): value is ReminderCadence {
  return (REMINDER_CADENCES as readonly string[]).includes(value);
}

export function isReminderChannel(value: string): value is ReminderChannel {
  return (REMINDER_CHANNELS as readonly string[]).includes(value);
}
