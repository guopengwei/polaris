import { z } from "zod";

export const documentQueueMessageSchema = z.object({
  version: z.literal(1),
  jobId: z.string().min(8),
  documentId: z.string().min(8),
  patientId: z.string().min(8),
  storageKey: z.string().min(1),
  checksum: z.string().min(16),
  contentType: z.string().min(3),
  sizeBytes: z.number().int().nonnegative(),
  priority: z.enum(["standard", "high"]).default("standard"),
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type DocumentQueueMessage = z.infer<typeof documentQueueMessageSchema>;

export const aiQueueMessageSchema = z.object({
  version: z.literal(1),
  taskId: z.string().min(8),
  patientId: z.string().min(8),
  taskType: z.string().min(3),
  priority: z.enum(["background", "interactive"]).default("interactive"),
  documentIds: z.array(z.string().min(8)).default([]),
  payload: z.record(z.unknown()).optional(),
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type AiQueueMessage = z.infer<typeof aiQueueMessageSchema>;

export const reminderQueueMessageSchema = z.object({
  version: z.literal(1),
  deliveryId: z.string().min(8),
  scheduleId: z.string().min(8),
  patientId: z.string().min(8),
  cadence: z.string().min(3),
  channels: z.array(z.string().min(2)).nonempty(),
  scheduledFor: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type ReminderQueueMessage = z.infer<typeof reminderQueueMessageSchema>;

const QUEUE_MESSAGE_VERSION = 1 as const;

export function createDocumentQueueMessage(
  input: Omit<DocumentQueueMessage, "version" | "queuedAt" | "traceId"> & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly metadata?: Record<string, unknown>;
  },
): DocumentQueueMessage {
  return documentQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    ...input,
  });
}

export function createAiQueueMessage(
  input: Omit<AiQueueMessage, "version" | "queuedAt" | "traceId"> & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly metadata?: Record<string, unknown>;
  },
): AiQueueMessage {
  return aiQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    ...input,
  });
}

export function createReminderQueueMessage(
  input: Omit<ReminderQueueMessage, "version"> & {
    readonly metadata?: Record<string, unknown>;
  },
): ReminderQueueMessage {
  return reminderQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    ...input,
  });
}

export function assertDocumentMessage(body: unknown): DocumentQueueMessage {
  return documentQueueMessageSchema.parse(body);
}

export function assertAiQueueMessage(body: unknown): AiQueueMessage {
  return aiQueueMessageSchema.parse(body);
}

export function assertReminderQueueMessage(
  body: unknown,
): ReminderQueueMessage {
  return reminderQueueMessageSchema.parse(body);
}

export async function enqueueDocumentMessage(
  queue: Queue,
  message: DocumentQueueMessage,
): Promise<void> {
  await queue.send(message);
}

export async function enqueueAiMessage(
  queue: Queue,
  message: AiQueueMessage,
): Promise<void> {
  await queue.send(message);
}

export async function enqueueAiBatch(
  queue: Queue,
  batch: AiQueueMessage[],
): Promise<void> {
  if (batch.length === 0) return;
  await queue.sendBatch(batch.map((item) => ({ body: item })));
}

export async function enqueueReminderMessage(
  queue: Queue,
  message: ReminderQueueMessage,
): Promise<void> {
  await queue.send(message);
}
