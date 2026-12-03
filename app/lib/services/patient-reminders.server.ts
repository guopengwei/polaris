import { and, eq } from "drizzle-orm";
import { z } from "zod/v3";

import { db } from "~/lib/database/db.server";
import { reminderDeliveries, reminderSchedules } from "~/lib/database/schema";
import { en } from "~/lib/i18n/locales/en";

import {
  calculateNextRun,
  normaliseSendMinutes,
  parseChannels,
  REMINDER_CADENCES,
  REMINDER_CHANNELS,
  type ReminderCadence,
  type ReminderChannel,
  type ReminderDeliveryStatus,
  serialiseChannels,
  toIsoTimestamp,
} from "./patient-reminders";

const SCHEDULE_TYPE = "daily_digest";
const DEFAULT_SEND_MINUTES = 480;
const DEFAULT_TIMEZONE = "UTC";

const cadenceEnum = z.enum(REMINDER_CADENCES);
const channelEnum = z.enum(REMINDER_CHANNELS);

type ReminderSettingsSchemaOptions = {
  channelsRequiredMessage?: string;
};

const DEFAULT_CHANNELS_REQUIRED_MESSAGE =
  en.dashboard.settings.pages.notifications.toasts.channelsRequired;

export const createReminderSettingsSchema = (
  options: ReminderSettingsSchemaOptions = {},
) => {
  const channelsRequiredMessage =
    options.channelsRequiredMessage ?? DEFAULT_CHANNELS_REQUIRED_MESSAGE;

  return z
    .object({
      enabled: z.coerce.boolean(),
      cadence: cadenceEnum,
      sendMinutes: z.coerce.number().int().min(0).max(1439),
      timezone: z.string().min(2).max(64).default(DEFAULT_TIMEZONE),
      channels: z.array(channelEnum),
    })
    .superRefine((value, ctx) => {
      if (value.enabled && value.channels.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["channels"],
          message: channelsRequiredMessage,
        });
      }
    });
};

export const reminderSettingsSchema = createReminderSettingsSchema();

export type ReminderSettingsInput = z.infer<typeof reminderSettingsSchema>;

export type ReminderSettings = {
  enabled: boolean;
  cadence: ReminderCadence;
  sendMinutes: number;
  timezone: string;
  channels: ReminderChannel[];
  nextRunAt: string | null;
  lastRunAt: string | null;
  scheduleId: string | null;
};

export type ReminderDelivery = {
  id: string;
  scheduleId: string;
  channel: ReminderChannel | string;
  status: ReminderDeliveryStatus | string;
  scheduledFor: string;
  sentAt: string | null;
  error: string | null;
};

export type ReminderState = {
  settings: ReminderSettings;
  deliveries: ReminderDelivery[];
};

const DEFAULT_SETTINGS: ReminderSettings = {
  enabled: false,
  cadence: "daily",
  sendMinutes: DEFAULT_SEND_MINUTES,
  timezone: DEFAULT_TIMEZONE,
  channels: ["email"],
  nextRunAt: null,
  lastRunAt: null,
  scheduleId: null,
};

export async function getReminderState(
  patientId: string,
): Promise<ReminderState> {
  const schedule = await db.query.reminderSchedules.findFirst({
    where: and(
      eq(reminderSchedules.patientId, patientId),
      eq(reminderSchedules.scheduleType, SCHEDULE_TYPE),
    ),
  });

  const settings = schedule
    ? mapScheduleToSettings(schedule)
    : DEFAULT_SETTINGS;

  const deliveries = await db.query.reminderDeliveries.findMany({
    where: eq(reminderDeliveries.patientId, patientId),
    orderBy: (delivery, { desc: orderDesc }) => [
      orderDesc(delivery.scheduledFor),
    ],
    limit: 10,
  });

  return {
    settings,
    deliveries: deliveries.map(mapDeliveryRecord),
  };
}

export async function updateReminderSettings(
  patientId: string,
  input: ReminderSettingsInput,
): Promise<ReminderSettings> {
  const parsed = reminderSettingsSchema.parse(input);
  const existing = await db.query.reminderSchedules.findFirst({
    where: and(
      eq(reminderSchedules.patientId, patientId),
      eq(reminderSchedules.scheduleType, SCHEDULE_TYPE),
    ),
  });

  const sendMinutes = normaliseSendMinutes(parsed.sendMinutes);
  const existingChannels = parseChannels(existing?.channels);
  const channelsForStorage =
    parsed.channels.length > 0
      ? parsed.channels
      : existingChannels.length > 0
        ? existingChannels
        : (["email"] as ReminderChannel[]);
  const shouldSchedule = parsed.enabled && channelsForStorage.length > 0;
  const now = new Date();
  const existingAnchor =
    existing?.cadence === "monthly"
      ? (existing.monthlyAnchorDay ?? toDate(existing.nextRunAt)?.getUTCDate())
      : null;
  const monthlyAnchorDay =
    parsed.cadence === "monthly" ? (existingAnchor ?? now.getUTCDate()) : null;
  const nextRunDate = shouldSchedule
    ? calculateNextRun({
        cadence: parsed.cadence,
        sendMinutes,
        referenceDate: now,
        monthlyAnchorDay,
      })
    : null;

  const existingCreatedAt = toDate(existing?.createdAt) ?? now;
  const existingLastRun = toDate(existing?.lastRunAt);

  const scheduleId = existing?.id ?? crypto.randomUUID();

  await db
    .insert(reminderSchedules)
    .values({
      id: scheduleId,
      patientId,
      scheduleType: SCHEDULE_TYPE,
      cadence: parsed.cadence,
      monthlyAnchorDay,
      sendMinutes,
      timezone: parsed.timezone,
      channels: serialiseChannels(channelsForStorage),
      active: parsed.enabled,
      nextRunAt: nextRunDate,
      lastRunAt: existingLastRun,
      metadata:
        existing?.metadata ?? JSON.stringify({ template: "daily_digest_v1" }),
      createdAt: existingCreatedAt,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [reminderSchedules.patientId, reminderSchedules.scheduleType],
      set: {
        cadence: parsed.cadence,
        monthlyAnchorDay,
        sendMinutes,
        timezone: parsed.timezone,
        channels: serialiseChannels(channelsForStorage),
        active: parsed.enabled,
        nextRunAt: nextRunDate,
        updatedAt: now,
      },
    });

  return (await getReminderState(patientId)).settings;
}

function mapScheduleToSettings(
  row: typeof reminderSchedules.$inferSelect,
): ReminderSettings {
  const channels = parseChannels(row.channels);
  return {
    enabled: Boolean(row.active && channels.length > 0),
    cadence: (row.cadence as ReminderCadence) ?? "daily",
    sendMinutes: row.sendMinutes ?? DEFAULT_SEND_MINUTES,
    timezone: row.timezone ?? DEFAULT_TIMEZONE,
    channels: channels.length > 0 ? channels : ["email"],
    nextRunAt: toIsoTimestamp(row.nextRunAt),
    lastRunAt: toIsoTimestamp(row.lastRunAt),
    scheduleId: row.id,
  };
}

function mapDeliveryRecord(
  row: typeof reminderDeliveries.$inferSelect,
): ReminderDelivery {
  return {
    id: row.id,
    scheduleId: row.scheduleId,
    channel: row.channel,
    status: row.status,
    scheduledFor: toIsoTimestamp(row.scheduledFor) ?? new Date().toISOString(),
    sentAt: toIsoTimestamp(row.sentAt),
    error: row.error ?? null,
  };
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === "number") {
    const millis = value < 1_000_000_000_000 ? value * 1000 : value;
    return new Date(millis);
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed);
    }
  }
  return null;
}
