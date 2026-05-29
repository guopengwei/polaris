import { z } from "zod";
import { MAX_DEEP_SEARCH_ROUNDS } from "~/lib/constants/deep-search";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  reportPdfQueueMessageSchema,
  reportPdfTypeSchema,
} from "~/lib/validations/report-pdf";
import { LLM_JOB_WORKERS, type LlmJobMessage } from "./llm-jobs/types";

export const documentQueueMessageSchema = z.object({
  version: z.literal(1),
  jobId: z.string().min(8),
  documentId: z.string().min(8),
  patientId: z.string().min(8),
  storageKey: z.string().min(1),
  checksum: z.string().min(16),
  checksumAlgorithm: z.enum(["md5", "sha256"]).optional().default("sha256"),
  contentType: z.string().min(3),
  sizeBytes: z.number().int().nonnegative(),
  ingestStrategy: z.enum(["gemini_pdf", "gemini_image"]),
  priority: z.enum(["standard", "high"]).default("standard"),
  language: z.string().optional().default("en"),
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type DocumentQueueMessage = z.infer<typeof documentQueueMessageSchema>;

export const documentRecoveryQueueMessageSchema = z.object({
  type: z.literal("multipage_recovery"),
  version: z.literal(1),
  jobId: z.string().min(8),
  batchId: z.string().min(8),
  recoveredDocumentId: z.string().min(8),
  patientId: z.string().min(8),
  pageCount: z.number().int().min(2).max(15),
  priority: z.enum(["standard", "high"]).default("standard"),
  language: z.string().optional().default("en"),
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type DocumentRecoveryQueueMessage = z.infer<
  typeof documentRecoveryQueueMessageSchema
>;

export const documentQueueEnvelopeSchema = z.union([
  documentQueueMessageSchema,
  documentRecoveryQueueMessageSchema,
]);

export type DocumentQueueEnvelope = z.infer<typeof documentQueueEnvelopeSchema>;

export const aiQueueMessageSchema = z.object({
  version: z.literal(1),
  taskId: z.string().min(8),
  patientId: z.string().min(8),
  taskType: z.string().min(3),
  priority: z.enum(["background", "interactive"]).default("interactive"),
  documentIds: z.array(z.string().min(8)).default([]),
  payload: z.record(z.unknown()).optional(),
  language: z.string().optional().default("en"), // User's interface language
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type AiQueueMessage = z.infer<typeof aiQueueMessageSchema>;

export const llmJobQueueMessageSchema: z.ZodType<LlmJobMessage> = z.object({
  version: z.literal(1),
  jobId: z.string().min(8),
  worker: z.enum(LLM_JOB_WORKERS),
  jobType: z.string().min(1),
  phase: z.string().min(1),
  attempt: z.number().int().nonnegative(),
  traceId: z.string().min(8),
  enqueuedAt: z.number().int().nonnegative(),
});

export type LlmJobQueueMessage = z.infer<typeof llmJobQueueMessageSchema>;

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

export const reportEmailQueueMessageSchema = z.object({
  version: z.literal(1),
  type: z.literal("report_email"),
  to: z.string().email(),
  language: z.string().min(2).optional(),
  reportType: reportPdfTypeSchema,
  reportId: z.string().min(8),
  patientId: z.string().min(8),
  pdfR2Key: z.string().min(1),
  requestedBy: z.string().min(8),
  fileName: z.string().min(3).optional(),
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type ReportEmailQueueMessage = z.infer<
  typeof reportEmailQueueMessageSchema
>;

export const paymentQueueMessageSchema = z.object({
  version: z.literal(1),
  batchId: z.string().min(8),
  processor: z.string().min(3),
  submittedBy: z.string().min(8),
  traceId: z.string().min(8).optional(),
  queuedAt: z.number().int().nonnegative().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type PaymentQueueMessage = z.infer<typeof paymentQueueMessageSchema>;

export const campaignExportQueueMessageSchema = z.object({
  version: z.literal(1),
  jobId: z.string().min(8),
  patientId: z.string().min(8),
  campaignId: z.string().min(8),
  requestedBy: z.string().min(8),
  includeDocuments: z.boolean().default(true),
  includeBiomarkers: z.boolean().default(true),
  includeTimeline: z.boolean().default(true),
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type CampaignExportQueueMessage = z.infer<
  typeof campaignExportQueueMessageSchema
>;

export const deepSearchQueueMessageSchema = z.object({
  version: z.literal(1),
  reportId: z.string().min(8),
  patientId: z.string().min(8),
  userQuery: z.string().min(3),
  totalRounds: z
    .number()
    .int()
    .min(1)
    .max(MAX_DEEP_SEARCH_ROUNDS)
    .default(MAX_DEEP_SEARCH_ROUNDS),
  snapshotId: z.string().min(8).optional(),
  contextSummary: z.string().optional(),
  biomarkerContext: z.string().optional(),
  language: z.string().optional().default("en"),
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type DeepSearchQueueMessage = z.infer<
  typeof deepSearchQueueMessageSchema
>;

export { reportPdfQueueMessageSchema };
export type ReportPdfQueueMessage = z.infer<typeof reportPdfQueueMessageSchema>;

export const guidelineQueueMessageSchema = z.object({
  version: z.literal(1),
  jobId: z.string().min(8),
  type: z.enum(["recommendation", "analysis"]),
  patientId: z.string().min(8),
  audience: z.enum(["patient", "caregiver"]).optional().default("patient"),
  guidelineId: z.string().min(1).optional(),
  contextHash: z.string().min(8).optional(),
  limit: z.number().int().positive().max(10).optional(),
  force: z.boolean().optional(),
  language: z.string().optional().default("en"),
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type GuidelineQueueMessage = z.infer<typeof guidelineQueueMessageSchema>;

export const secondOpinionQueueMessageSchema = z.object({
  version: z.literal(1),
  jobId: z.string().min(8),
  patientId: z.string().min(8),
  guidelineId: z.string().min(1),
  contextHash: z.string().min(8),
  questionHash: z.string().min(8),
  questions: z.array(z.string()).optional(),
  force: z.boolean().optional(),
  language: z.string().optional().default("en"),
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type SecondOpinionQueueMessage = z.infer<
  typeof secondOpinionQueueMessageSchema
>;

export const trialMatchingQueueMessageSchema = z.object({
  version: z.literal(1),
  jobId: z.string().min(8),
  patientId: z.string().min(8),
  requestedBy: z.string().min(8),
  contextHash: z.string().min(8),
  snapshotId: z.string().min(8).optional(),
  assessmentLimit: z.number().int().positive().max(100).default(100),
  language: z.string().optional().default("en"),
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z
    .object({
      strictLocation: z.boolean().optional(),
      searchOverrides: z
        .object({
          condition: z.string().optional(),
          biomarkers: z.array(z.string()).optional(),
          mutationKeywords: z.array(z.string()).optional(),
          keywords: z.array(z.string()).optional(),
          negativeKeywords: z.array(z.string()).optional(),
          cancerSubtype: z.string().optional(),
          treatmentStatus: z.string().optional(),
          location: z.string().optional(),
          therapyFocus: z
            .enum(["targeted", "immunotherapy", "cell", "any"])
            .optional(),
        })
        .optional(),
    })
    .passthrough()
    .optional(),
});

export type TrialMatchingQueueMessage = z.infer<
  typeof trialMatchingQueueMessageSchema
>;

export const singleTrialAssessmentQueueMessageSchema = z.object({
  version: z.literal(1),
  jobId: z.string().min(8),
  patientId: z.string().min(8),
  trialId: z.string().min(8),
  nctId: z.string().min(3),
  requestedBy: z.string().min(8),
  contextHash: z.string().min(8),
  snapshotId: z.string().min(8).optional(),
  language: z.string().optional().default("en"),
  traceId: z.string().min(8),
  queuedAt: z.number().int().nonnegative(),
  metadata: z.record(z.unknown()).optional(),
});

export type SingleTrialAssessmentQueueMessage = z.infer<
  typeof singleTrialAssessmentQueueMessageSchema
>;

export function assertCampaignExportMessage(
  body: unknown,
): CampaignExportQueueMessage {
  return campaignExportQueueMessageSchema.parse(body);
}

const QUEUE_MESSAGE_VERSION = 1 as const;

type CreateLlmJobQueueMessageInput = Omit<
  LlmJobMessage,
  "version" | "traceId" | "enqueuedAt"
> &
  Partial<Pick<LlmJobMessage, "traceId" | "enqueuedAt">>;

const LANGUAGE_LOCALE_ALIASES: Record<string, LanguageCode> = {
  zh: "zh",
  "zh-cn": "zh",
  "zh-hans": "zh",
  "zh-sg": "zh",
  "zh-hant": "zh-Hant",
  "zh-tw": "zh-Hant",
  "zh-hk": "zh-Hant",
  "zh-mo": "zh-Hant",
  "lo-la": "lo",
  "my-mm": "my",
};

export function normalizeQueueLanguage(language: unknown): LanguageCode {
  if (isLanguageCode(language)) {
    return language;
  }

  if (typeof language !== "string") {
    return DEFAULT_LANGUAGE;
  }

  const trimmed = language.trim();
  if (!trimmed) {
    return DEFAULT_LANGUAGE;
  }

  const normalized = trimmed.replace(/_/g, "-").toLowerCase();

  if (normalized === "zh-hant" || normalized.startsWith("zh-hant-")) {
    return "zh-Hant";
  }

  if (normalized === "zh-hans" || normalized.startsWith("zh-hans-")) {
    return "zh";
  }

  const alias = LANGUAGE_LOCALE_ALIASES[normalized];
  if (alias) {
    return alias;
  }

  if (isLanguageCode(normalized)) {
    return normalized;
  }

  if (normalized.includes("-")) {
    const [base] = normalized.split("-");
    if (base) {
      const baseAlias = LANGUAGE_LOCALE_ALIASES[base] ?? base;
      if (isLanguageCode(baseAlias)) {
        return baseAlias;
      }
    }
  }

  return DEFAULT_LANGUAGE;
}

export function createDocumentQueueMessage(
  input: Omit<
    DocumentQueueMessage,
    "version" | "queuedAt" | "traceId" | "language"
  > & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly language?: string;
    readonly metadata?: Record<string, unknown>;
  },
): DocumentQueueMessage {
  return documentQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    ...input,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    language: normalizeQueueLanguage(input.language),
  });
}

export function createDocumentRecoveryQueueMessage(
  input: Omit<
    DocumentRecoveryQueueMessage,
    "type" | "version" | "queuedAt" | "traceId" | "language" | "metadata"
  > & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly language?: string;
    readonly metadata?: Record<string, unknown>;
  },
): DocumentRecoveryQueueMessage {
  return documentRecoveryQueueMessageSchema.parse({
    type: "multipage_recovery",
    version: QUEUE_MESSAGE_VERSION,
    ...input,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    language: normalizeQueueLanguage(input.language),
  });
}

export function createAiQueueMessage(
  input: Omit<
    AiQueueMessage,
    "version" | "queuedAt" | "traceId" | "language"
  > & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly language?: string;
    readonly metadata?: Record<string, unknown>;
  },
): AiQueueMessage {
  return aiQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    ...input,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    language: normalizeQueueLanguage(input.language),
  });
}

export function createLlmJobQueueMessage(
  input: CreateLlmJobQueueMessageInput,
): LlmJobQueueMessage {
  return llmJobQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    ...input,
    traceId: input.traceId ?? crypto.randomUUID(),
    enqueuedAt: input.enqueuedAt ?? Date.now(),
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

export function createReportEmailQueueMessage(
  input: Omit<
    ReportEmailQueueMessage,
    "version" | "queuedAt" | "traceId" | "type"
  > & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly metadata?: Record<string, unknown>;
  },
): ReportEmailQueueMessage {
  return reportEmailQueueMessageSchema.parse({
    type: "report_email",
    version: QUEUE_MESSAGE_VERSION,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    ...input,
  });
}

export function createPaymentQueueMessage(
  input: Omit<PaymentQueueMessage, "version" | "traceId" | "queuedAt"> & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly metadata?: Record<string, unknown>;
  },
): PaymentQueueMessage {
  return paymentQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    ...input,
  });
}

export function createCampaignExportQueueMessage(
  input: Omit<
    CampaignExportQueueMessage,
    "version" | "traceId" | "queuedAt"
  > & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly metadata?: Record<string, unknown>;
  },
): CampaignExportQueueMessage {
  return campaignExportQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    ...input,
  });
}

export function createDeepSearchQueueMessage(
  input: Omit<
    DeepSearchQueueMessage,
    "version" | "queuedAt" | "traceId" | "totalRounds" | "language"
  > & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly totalRounds?: number;
    readonly language?: string;
    readonly metadata?: Record<string, unknown>;
  },
): DeepSearchQueueMessage {
  return deepSearchQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    ...input,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    totalRounds: input.totalRounds ?? MAX_DEEP_SEARCH_ROUNDS,
    language: normalizeQueueLanguage(input.language),
  });
}

export function createReportPdfQueueMessage(
  input: Omit<
    ReportPdfQueueMessage,
    "version" | "queuedAt" | "traceId" | "language"
  > & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly language?: string;
    readonly metadata?: Record<string, unknown>;
  },
): ReportPdfQueueMessage {
  return reportPdfQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    ...input,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    language: normalizeQueueLanguage(input.language),
  });
}

export function assertDocumentMessage(body: unknown): DocumentQueueMessage {
  return documentQueueMessageSchema.parse(body);
}

export function assertDocumentQueueMessage(
  body: unknown,
): DocumentQueueEnvelope {
  return documentQueueEnvelopeSchema.parse(body);
}

export function assertAiQueueMessage(body: unknown): AiQueueMessage {
  return aiQueueMessageSchema.parse(body);
}

export function assertLlmJobQueueMessage(body: unknown): LlmJobQueueMessage {
  return llmJobQueueMessageSchema.parse(body);
}

export function assertReminderQueueMessage(
  body: unknown,
): ReminderQueueMessage {
  return reminderQueueMessageSchema.parse(body);
}

export function assertReportEmailQueueMessage(
  body: unknown,
): ReportEmailQueueMessage {
  return reportEmailQueueMessageSchema.parse(body);
}

export function assertPaymentQueueMessage(body: unknown): PaymentQueueMessage {
  return paymentQueueMessageSchema.parse(body);
}

export function assertDeepSearchMessage(body: unknown): DeepSearchQueueMessage {
  return deepSearchQueueMessageSchema.parse(body);
}

export function assertReportPdfMessage(body: unknown): ReportPdfQueueMessage {
  return reportPdfQueueMessageSchema.parse(body);
}

export function assertGuidelineMessage(body: unknown): GuidelineQueueMessage {
  return guidelineQueueMessageSchema.parse(body);
}

export function assertSecondOpinionMessage(
  body: unknown,
): SecondOpinionQueueMessage {
  return secondOpinionQueueMessageSchema.parse(body);
}

export function assertTrialMatchingMessage(
  body: unknown,
): TrialMatchingQueueMessage {
  return trialMatchingQueueMessageSchema.parse(body);
}

export function assertSingleTrialAssessmentMessage(
  body: unknown,
): SingleTrialAssessmentQueueMessage {
  return singleTrialAssessmentQueueMessageSchema.parse(body);
}

export async function enqueueDocumentMessage(
  queue: Queue,
  message: DocumentQueueEnvelope,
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

export async function enqueueReportEmailMessage(
  queue: Queue,
  message: ReportEmailQueueMessage,
): Promise<void> {
  await queue.send(message);
}

export async function enqueuePaymentMessage(
  queue: Queue,
  message: PaymentQueueMessage,
): Promise<void> {
  await queue.send(message);
}

export async function enqueueCampaignExportMessage(
  queue: Queue,
  message: CampaignExportQueueMessage,
): Promise<void> {
  await queue.send(message);
}

export async function enqueueDeepSearchMessage(
  queue: Queue,
  message: DeepSearchQueueMessage,
): Promise<void> {
  await queue.send(message);
}

export async function enqueueReportPdfMessage(
  queue: Queue,
  message: ReportPdfQueueMessage,
): Promise<void> {
  await queue.send(message);
}

export async function enqueueTrialMatchingMessage(
  queue: Queue,
  message: TrialMatchingQueueMessage,
): Promise<void> {
  await queue.send(message);
}

export async function enqueueSingleTrialAssessmentMessage(
  queue: Queue,
  message: SingleTrialAssessmentQueueMessage,
): Promise<void> {
  await queue.send(message);
}

export function createGuidelineQueueMessage(
  input: Omit<
    GuidelineQueueMessage,
    "version" | "queuedAt" | "traceId" | "language" | "audience"
  > & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly language?: string;
    readonly audience?: GuidelineQueueMessage["audience"];
    readonly metadata?: Record<string, unknown>;
  },
): GuidelineQueueMessage {
  return guidelineQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    ...input,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    language: normalizeQueueLanguage(input.language),
  });
}

export function createSecondOpinionQueueMessage(
  input: Omit<
    SecondOpinionQueueMessage,
    "version" | "queuedAt" | "traceId" | "language"
  > & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly language?: string;
    readonly metadata?: Record<string, unknown>;
  },
): SecondOpinionQueueMessage {
  return secondOpinionQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    ...input,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    language: normalizeQueueLanguage(input.language),
  });
}

export function createTrialMatchingQueueMessage(
  input: Omit<
    TrialMatchingQueueMessage,
    "version" | "queuedAt" | "traceId" | "assessmentLimit" | "language"
  > & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly assessmentLimit?: number;
    readonly language?: string;
    readonly metadata?: Record<string, unknown>;
  },
): TrialMatchingQueueMessage {
  return trialMatchingQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    ...input,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    assessmentLimit: input.assessmentLimit ?? 5,
    language: normalizeQueueLanguage(input.language),
  });
}

export type TrialMatchingPhase = "search" | "assess" | "finalize";

export type TrialMatchingContinuation = {
  phase: TrialMatchingPhase;
  kvCheckpointKey: string;
  assessBatchIndex?: number;
  totalBatches?: number;
};

export function createTrialMatchingContinuationMessage(
  base: TrialMatchingQueueMessage,
  continuation: TrialMatchingContinuation,
): TrialMatchingQueueMessage {
  return trialMatchingQueueMessageSchema.parse({
    ...base,
    queuedAt: Date.now(),
    metadata: {
      ...base.metadata,
      ...continuation,
    },
  });
}

export function extractContinuation(
  message: TrialMatchingQueueMessage,
): TrialMatchingContinuation | null {
  const meta = message.metadata;
  if (!meta || typeof meta.phase !== "string") return null;
  const phase = meta.phase as string;
  if (phase !== "search" && phase !== "assess" && phase !== "finalize") {
    return null;
  }
  return {
    phase,
    kvCheckpointKey:
      typeof meta.kvCheckpointKey === "string" ? meta.kvCheckpointKey : "",
    assessBatchIndex:
      typeof meta.assessBatchIndex === "number"
        ? meta.assessBatchIndex
        : undefined,
    totalBatches:
      typeof meta.totalBatches === "number" ? meta.totalBatches : undefined,
  };
}

export function createSingleTrialAssessmentQueueMessage(
  input: Omit<
    SingleTrialAssessmentQueueMessage,
    "version" | "queuedAt" | "traceId" | "language"
  > & {
    readonly traceId?: string;
    readonly queuedAt?: number;
    readonly language?: string;
    readonly metadata?: Record<string, unknown>;
  },
): SingleTrialAssessmentQueueMessage {
  return singleTrialAssessmentQueueMessageSchema.parse({
    version: QUEUE_MESSAGE_VERSION,
    ...input,
    traceId: input.traceId ?? crypto.randomUUID(),
    queuedAt: input.queuedAt ?? Date.now(),
    language: normalizeQueueLanguage(input.language),
  });
}
