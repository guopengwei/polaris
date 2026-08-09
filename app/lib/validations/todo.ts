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

function localDateTimeToInstant(
  localDateTime: string,
  timezoneOffsetMinutes: number,
): Date {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(
      localDateTime,
    );
  if (!match) return new Date(Number.NaN);

  const [, year, month, day, hour, minute, second = "0", fraction = "0"] =
    match;
  const milliseconds = Number(fraction.padEnd(3, "0"));
  return new Date(
    Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
      milliseconds,
    ) +
      timezoneOffsetMinutes * 60_000,
  );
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
  const timezoneOffsetField = z.coerce
    .number()
    .int()
    .min(-14 * 60)
    .max(14 * 60)
    .default(0);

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
        ).toISOString(),
      };
    });
}
