import { z } from "zod";

import { fallbackDictionary } from "~/lib/i18n/dictionaries";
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

export function createTodoSchema(dictionary: TranslationDictionary) {
  const messages = dictionary.validation.todos;
  const dueDateFutureMessage = messages.dueDateFuture;

  const titleField = z
    .string({ message: messages.titleRequired })
    .min(10, { message: messages.titleMinLength })
    .max(255, { message: messages.titleMaxLength });

  const patientIdField = z
    .string()
    .uuid({ message: messages.patientIdRequired });

  const dueDateField = z
    .string()
    .datetime({ offset: false })
    .optional()
    .refine(
      (date) => {
        if (!date) return true;
        return new Date(date) > new Date();
      },
      { message: dueDateFutureMessage },
    );

  const dueDateNullableField = z
    .string()
    .datetime({ offset: false })
    .optional()
    .nullable()
    .refine(
      (date) => {
        if (!date) return true;
        return new Date(date) > new Date();
      },
      { message: dueDateFutureMessage },
    );

  return z.discriminatedUnion("intent", [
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
      priority: todoPrioritySchema.default("normal"),
      category: todoCategorySchema.default("other"),
      notes: z.string().max(1000).optional(),
    }),
    z.object({
      intent: z.literal("update"),
      id: todoIdSchema,
      title: titleField.optional(),
      dueDate: dueDateNullableField,
      priority: todoPrioritySchema.optional(),
      category: todoCategorySchema.optional(),
      notes: z.string().max(1000).optional().nullable(),
    }),
  ]);
}

export const todoSchema = createTodoSchema(fallbackDictionary);
