import { z } from "zod/v3";

import type { TranslationDictionary } from "~/lib/i18n/types";
import { parseTaskDueDate } from "~/lib/task-due-date";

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

export function createTodoSchema(dictionary: TranslationDictionary) {
  const messages = dictionary.validation.todos;
  const dueDateFutureMessage = messages.dueDateFuture;

  const titleField = z
    .string({ message: messages.titleRequired })
    .min(10, { message: messages.titleMinLength })
    .max(255, { message: messages.titleMaxLength });

  const patientIdField = z
    .string({ message: messages.patientIdRequired })
    .min(1, { message: messages.patientIdRequired });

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
        dueDate: z.string().max(35).optional(),
        dueDateZone: z.string().max(100).optional(),
        priority: todoPrioritySchema.default("normal"),
        category: todoCategorySchema.default("other"),
        notes: z.string().max(1000).optional(),
      }),
      z.object({
        intent: z.literal("update"),
        id: todoIdSchema,
        title: titleField.optional(),
        dueDate: z.string().max(35).optional().nullable(),
        dueDateZone: z.string().max(100).optional(),
        priority: todoPrioritySchema.optional(),
        category: todoCategorySchema.optional(),
        notes: z.string().max(1000).optional().nullable(),
      }),
    ])
    .transform((fields, ctx) => {
      if (fields.intent === "toggle" || fields.intent === "delete")
        return fields;
      const { dueDate: value, dueDateZone, ...rest } = fields;
      if (value == null) return { ...rest, dueDate: value };
      const dueDate = parseTaskDueDate(value, dueDateZone);
      if (!dueDate || dueDate.getTime() <= Date.now()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["dueDate"],
          message: dueDate
            ? dueDateFutureMessage
            : dictionary.dashboard.support.taskBoard.errors["invalid-due-date"],
        });
        return z.NEVER;
      }
      return { ...rest, dueDate };
    });
}
