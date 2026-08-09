import { z } from "zod";

import type { TranslationDictionary } from "~/lib/i18n/types";

export const todoIdSchema = z.string().uuid();

export const todoPrioritySchema = z.enum(["low", "normal", "high", "urgent"]);

export const todoCategorySchema = z.enum([
  "medication",
  "appointment",
  "exercise",
  "diet",
  "lab_work",
  "other",
]);

type LocalDateTimeParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  milliseconds: number;
};

function parseLocalDateTime(value: string): LocalDateTimeParts | null {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(
      value,
    );
  if (!match) return null;
  const [, year, month, day, hour, minute, second = "0", fraction = "0"] =
    match;
  return {
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
    second: Number(second),
    milliseconds: Number(fraction.padEnd(3, "0")),
  };
}

function zonedParts(
  instant: Date,
  timeZone: string,
): LocalDateTimeParts | null {
  try {
    const values: Partial<
      Record<"year" | "month" | "day" | "hour" | "minute" | "second", number>
    > = {};
    for (const part of new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(instant)) {
      if (
        part.type === "year" ||
        part.type === "month" ||
        part.type === "day" ||
        part.type === "hour" ||
        part.type === "minute" ||
        part.type === "second"
      ) {
        values[part.type] = Number(part.value);
      }
    }
    if (
      values.year === undefined ||
      values.month === undefined ||
      values.day === undefined ||
      values.hour === undefined ||
      values.minute === undefined ||
      values.second === undefined
    ) {
      return null;
    }
    return {
      year: values.year,
      month: values.month,
      day: values.day,
      hour: values.hour,
      minute: values.minute,
      second: values.second,
      milliseconds: instant.getUTCMilliseconds(),
    };
  } catch {
    return null;
  }
}

function sameLocalDateTime(
  left: LocalDateTimeParts,
  right: LocalDateTimeParts,
): boolean {
  return (
    left.year === right.year &&
    left.month === right.month &&
    left.day === right.day &&
    left.hour === right.hour &&
    left.minute === right.minute &&
    left.second === right.second &&
    left.milliseconds === right.milliseconds
  );
}

export function localDateTimeToInstant(
  localDateTime: string,
  timezoneOffsetMinutes?: number,
  timeZone?: string,
): Date {
  const parts = parseLocalDateTime(localDateTime);
  if (!parts) return new Date(Number.NaN);

  const localAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    parts.milliseconds,
  );
  const normalizedLocal = new Date(localAsUtc);
  if (
    !Number.isFinite(localAsUtc) ||
    normalizedLocal.getUTCFullYear() !== parts.year ||
    normalizedLocal.getUTCMonth() !== parts.month - 1 ||
    normalizedLocal.getUTCDate() !== parts.day ||
    normalizedLocal.getUTCHours() !== parts.hour ||
    normalizedLocal.getUTCMinutes() !== parts.minute ||
    normalizedLocal.getUTCSeconds() !== parts.second ||
    normalizedLocal.getUTCMilliseconds() !== parts.milliseconds
  ) {
    return new Date(Number.NaN);
  }

  if (timeZone) {
    if (timezoneOffsetMinutes !== undefined) {
      const offsetCandidate = new Date(
        localAsUtc + timezoneOffsetMinutes * 60_000,
      );
      const offsetRoundTrip = zonedParts(offsetCandidate, timeZone);
      if (offsetRoundTrip && sameLocalDateTime(offsetRoundTrip, parts)) {
        return offsetCandidate;
      }
    }

    let candidateMs = localAsUtc;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const candidate = new Date(candidateMs);
      const observed = zonedParts(candidate, timeZone);
      if (!observed) return new Date(Number.NaN);
      const observedAsUtc = Date.UTC(
        observed.year,
        observed.month - 1,
        observed.day,
        observed.hour,
        observed.minute,
        observed.second,
        observed.milliseconds,
      );
      const nextCandidateMs = localAsUtc - (observedAsUtc - candidateMs);
      if (nextCandidateMs === candidateMs) break;
      candidateMs = nextCandidateMs;
    }

    const candidate = new Date(candidateMs);
    const roundTrip = zonedParts(candidate, timeZone);
    return roundTrip && sameLocalDateTime(roundTrip, parts)
      ? candidate
      : new Date(Number.NaN);
  }

  return timezoneOffsetMinutes === undefined
    ? new Date(Number.NaN)
    : new Date(localAsUtc + timezoneOffsetMinutes * 60_000);
}

export function createTodoSchema(dictionary: TranslationDictionary) {
  const messages = dictionary.validation.todos;
  const titleField = z
    .string({ message: messages.titleRequired })
    .min(10, { message: messages.titleMinLength })
    .max(255, { message: messages.titleMaxLength });
  const patientIdField = z
    .string({ message: messages.patientIdRequired })
    .min(1, { message: messages.patientIdRequired });
  const dueDateField = z
    .string()
    .datetime({ offset: false, local: true })
    .optional();
  const dueDateNullableField = dueDateField.nullable();
  const timezoneOffsetField = z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.coerce
      .number()
      .int()
      .min(-14 * 60)
      .max(14 * 60)
      .optional(),
  );
  const timeZoneField = z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().max(100).optional(),
  );

  return z
    .discriminatedUnion("intent", [
      z.object({
        intent: z.literal("delete"),
        id: todoIdSchema,
      }),
      z.object({
        intent: z.literal("toggle"),
        id: todoIdSchema,
      }),
      z.object({
        intent: z.literal("create"),
        title: titleField,
        patientId: patientIdField,
        dueDate: dueDateField,
        timezoneOffsetMinutes: timezoneOffsetField,
        timeZone: timeZoneField,
        priority: todoPrioritySchema.default("normal"),
        category: todoCategorySchema.default("other"),
        notes: z.string().max(1000).optional(),
      }),
      z.object({
        intent: z.literal("update"),
        id: todoIdSchema,
        title: titleField.optional(),
        dueDate: dueDateNullableField,
        timezoneOffsetMinutes: timezoneOffsetField,
        timeZone: timeZoneField,
        priority: todoPrioritySchema.optional(),
        category: todoCategorySchema.optional(),
        notes: z.string().max(1000).optional().nullable(),
      }),
    ])
    .superRefine((value, context) => {
      if (
        (value.intent !== "create" && value.intent !== "update") ||
        !value.dueDate
      ) {
        return;
      }
      const instant = localDateTimeToInstant(
        value.dueDate,
        value.timezoneOffsetMinutes,
        value.timeZone,
      );
      if (!Number.isFinite(instant.getTime()) || instant <= new Date()) {
        context.addIssue({
          code: "custom",
          path: ["dueDate"],
          message: messages.dueDateFuture,
        });
      }
    })
    .transform((value) => {
      if (
        (value.intent !== "create" && value.intent !== "update") ||
        !value.dueDate
      ) {
        return value;
      }
      return {
        ...value,
        dueDate: localDateTimeToInstant(
          value.dueDate,
          value.timezoneOffsetMinutes,
          value.timeZone,
        ).toISOString(),
      };
    });
}
