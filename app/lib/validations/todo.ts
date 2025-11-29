import { z } from "zod";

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

export const todoSchema = z.discriminatedUnion("intent", [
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
    title: z
      .string({ message: "Todo title is required." })
      .min(10, {
        message: "Todo title must be at least 10 characters long.",
      })
      .max(255, {
        message: "Todo title must be less than 255 characters long.",
      }),
    patientId: z.string().uuid({ message: "Valid patient ID is required." }),
    dueDate: z
      .string()
      .datetime({ offset: false })
      .optional()
      .refine(
        (date) => {
          if (!date) return true;
          return new Date(date) > new Date();
        },
        { message: "Due date must be in the future." },
      ),
    priority: todoPrioritySchema.default("normal"),
    category: todoCategorySchema.default("other"),
    notes: z.string().max(1000).optional(),
  }),
  z.object({
    intent: z.literal("update"),
    id: todoIdSchema,
    title: z
      .string({ message: "Todo title is required." })
      .min(10, {
        message: "Todo title must be at least 10 characters long.",
      })
      .max(255, {
        message: "Todo title must be less than 255 characters long.",
      })
      .optional(),
    dueDate: z
      .string()
      .datetime({ offset: false })
      .optional()
      .nullable()
      .refine(
        (date) => {
          if (!date) return true;
          return new Date(date) > new Date();
        },
        { message: "Due date must be in the future." },
      ),
    priority: todoPrioritySchema.optional(),
    category: todoCategorySchema.optional(),
    notes: z.string().max(1000).optional().nullable(),
  }),
]);
