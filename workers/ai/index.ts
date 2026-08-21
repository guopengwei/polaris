import { CircuitBreaker } from "@workers/shared/circuit-breaker";
import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError, isHttpError } from "@workers/shared/errors";
import { jsonResponse, readJsonBody } from "@workers/shared/http";
import { EncryptedLlmCache } from "@workers/shared/llm-cache";
import { isLlmJobRuntimeV2AiEnabled } from "@workers/shared/llm-jobs/flags";
import {
  claimLlmJob,
  completeLlmJob,
  failLlmJob,
  rescheduleLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { sweepStuckLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import type { WorkerLogger } from "@workers/shared/logger";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import {
  composeMiddleware,
  createErrorMiddleware,
  createRequestMetricsMiddleware,
  type Handler,
} from "@workers/shared/middleware";
import {
  type AiQueueMessage,
  assertAiQueueMessage,
  assertLlmJobQueueMessage,
  createAiQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { type RouteContext, Router } from "@workers/shared/router";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { primaryConditionTieRequestSchema } from "~/lib/clinical/primary-condition";
import {
  aiTaskOutputs,
  aiTasks,
  documentInsights,
  documents,
  patientContextSnapshots,
} from "~/lib/database/schema";
import {
  parseInsightMetadata,
  parsePatientSnapshotMetadata,
  serializePatientSnapshotMetadata,
} from "~/lib/documents/metadata-contracts";

import { GeminiAdapter } from "./adapters/gemini";
import { isRetryableError } from "./errors";
import { resolvePrimaryConditionTieWithModel } from "./primary-condition-resolution";
import {
  MAX_AI_PROCESSING_STALENESS_MS,
  MAX_AI_QUEUED_STALENESS_MS,
  MAX_AI_SWEEP_ATTEMPTS,
  STALE_AI_TASK_ERROR,
  sweepStuckAiTasks,
} from "./sweeper";

export type AiWorkerEnv = Env & {
  LLM_JOB_RUNTIME_V2_AI?: string;
  API_AUTH_TOKEN?: string;
};
type AiRouteContext = RouteContext<AiWorkerEnv>;
type InsertAiTaskOutput = typeof aiTaskOutputs.$inferInsert;

type DocumentPromptContext = {
  documentId: string;
  title: string | null;
  summary: string | null;
  checksum: string;
  priority: "standard" | "high";
  updatedAt: Date | null;
  metadata: Record<string, unknown> | null;
};

const SYSTEM_CONTEXT = [
  "You are the Polaris oncology assistant.",
  "Create concise, clinically responsible summaries that surface key findings, abnormal results, and next steps.",
  "Avoid speculation, do not diagnose, and recommend consulting the care team for decisions.",
  "Reference document titles when possible and keep the response under 300 words.",
].join(" ");

const ADMIN_CLINICAL_SUMMARY_TASK_TYPE = "admin_clinical_summary";
const CLINICAL_SUMMARY_PROMPT_VERSION = 2;
const AI_RUNTIME_V2_RETRY_DELAY_SECONDS = 30;
const AI_RUNTIME_V2_LEASE_MS = 10 * 60_000;

const ADMIN_CLINICAL_SUMMARY_CONTEXT = [
  "You are the Polaris oncology assistant.",
  "Write a comprehensive clinical summary for an internal admin view.",
  "Base the summary strictly on the provided patient snapshot context.",
  "Follow the output template, avoid speculation, do not diagnose, and clearly note unknowns.",
  "Do not include the patient ID. Return Markdown only.",
].join(" ");

const cacheRegistry = new WeakMap<Env, Promise<EncryptedLlmCache>>();
const breakerRegistry = new WeakMap<Env, CircuitBreaker>();

function getCircuitBreaker(env: Env): CircuitBreaker {
  const existing = breakerRegistry.get(env);
  if (existing) {
    return existing;
  }
  const breaker = new CircuitBreaker({
    name: "gemini",
    failureThreshold: 15, // Much higher threshold - opens after 15 failures
    successThreshold: 3, // Requires 3 successes to close
    cooldownMs: 30_000, // 30 seconds base cooldown
    maxCooldownMs: 10 * 60_000, // 10 minutes maximum cooldown
  });
  breakerRegistry.set(env, breaker);
  return breaker;
}

function getCachedLlm(env: Env): Promise<EncryptedLlmCache> {
  const existing = cacheRegistry.get(env);
  if (existing) {
    return existing;
  }
  const pending = EncryptedLlmCache.fromEnv(env).catch((error) => {
    cacheRegistry.delete(env);
    throw error;
  });
  cacheRegistry.set(env, pending);
  return pending;
}

async function createGeminiAdapter(
  env: AiWorkerEnv,
  logger: WorkerLogger,
): Promise<GeminiAdapter> {
  let cache: EncryptedLlmCache | undefined;
  try {
    cache = await getCachedLlm(env);
  } catch (error) {
    logger.warn("LLM cache unavailable; continuing without cache", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
  const breaker = getCircuitBreaker(env);
  return new GeminiAdapter({
    env,
    cache,
    breaker,
    logger,
  });
}

const router = new Router<AiWorkerEnv>();

const composedFetchHandler: Handler<AiWorkerEnv> = composeMiddleware(
  (context) => router.handle(context),
  [
    createErrorMiddleware<AiWorkerEnv>(),
    createRequestMetricsMiddleware<AiWorkerEnv>({ scope: "ai" }),
  ],
);

router.get("/health", handleHealth);
router.post(
  "/v1/clinical/primary-condition/resolve-tie",
  handleResolvePrimaryConditionTie,
);

async function handleHealth(_context: AiRouteContext) {
  return jsonResponse({ status: "ok" as const });
}

async function handleResolvePrimaryConditionTie(context: AiRouteContext) {
  ensureAuthorized(context);
  const parsed = primaryConditionTieRequestSchema.safeParse(
    await readJsonBody(context.request),
  );
  if (!parsed.success) {
    throw new HttpError(400, "Invalid primary condition tie payload", {
      code: "primary_condition_tie_payload_invalid",
      expose: false,
    });
  }

  const adapter = await createGeminiAdapter(context.env, context.logger);
  const resolution = await resolvePrimaryConditionTieWithModel(
    parsed.data,
    (config) => adapter.generateText(config),
  );
  return jsonResponse(resolution);
}

function ensureAuthorized(context: AiRouteContext) {
  const expected = context.env.API_AUTH_TOKEN;
  if (!expected) {
    throw new HttpError(500, "API authentication not configured", {
      code: "ai_auth_missing",
      expose: false,
    });
  }

  const provided = context.request.headers.get("x-api-key");
  if (!provided || !timingSafeEqual(expected, provided)) {
    throw new HttpError(401, "Unauthorized", {
      code: "ai_auth_invalid",
      expose: true,
    });
  }
}

function timingSafeEqual(a: string, b: string) {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length) {
    return false;
  }
  let result = 0;
  for (let index = 0; index < aBytes.length; index += 1) {
    result |= (aBytes[index] ?? 0) ^ (bBytes[index] ?? 0);
  }
  return result === 0;
}

async function markTaskFailure(
  env: AiWorkerEnv,
  message: AiQueueMessage,
  error: Error,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  await db
    .update(aiTasks)
    .set({
      status: "failed",
      lastError: error.message,
      updatedAt: now,
    })
    .where(eq(aiTasks.id, message.taskId));
}

async function loadDocumentContext(
  env: AiWorkerEnv,
  patientId: string,
  documentIds: readonly string[],
): Promise<DocumentPromptContext[]> {
  if (documentIds.length === 0) {
    return [];
  }
  const db = getWorkerDb(env);

  const docs = await db
    .select({
      id: documents.id,
      title: documents.title,
      checksum: documents.checksum,
      priority: documents.priority,
      updatedAt: documents.updatedAt,
    })
    .from(documents)
    .where(
      and(
        eq(documents.patientId, patientId),
        inArray(documents.id, documentIds as string[]),
      ),
    );

  const insights = await db
    .select({
      documentId: documentInsights.documentId,
      summary: documentInsights.summary,
      insightMetadata: documentInsights.insightMetadata,
      updatedAt: documentInsights.updatedAt,
    })
    .from(documentInsights)
    .where(inArray(documentInsights.documentId, documentIds as string[]))
    .orderBy(desc(documentInsights.updatedAt));

  const insightByDocument = new Map<string, (typeof insights)[number]>();
  for (const record of insights) {
    if (!insightByDocument.has(record.documentId)) {
      insightByDocument.set(record.documentId, record);
    }
  }

  const orderedDocs = [...docs].sort((a, b) => {
    const aIndex = documentIds.indexOf(a.id);
    const bIndex = documentIds.indexOf(b.id);
    return aIndex - bIndex;
  });

  return orderedDocs.map((doc) => {
    const insight = insightByDocument.get(doc.id);
    return {
      documentId: doc.id,
      title: doc.title,
      summary: insight?.summary ?? null,
      checksum: doc.checksum,
      priority: (doc.priority ?? "standard") as "standard" | "high",
      updatedAt:
        typeof doc.updatedAt === "number"
          ? new Date(doc.updatedAt)
          : insight?.updatedAt
            ? new Date(insight.updatedAt)
            : null,
      metadata: parseInsightMetadata(insight?.insightMetadata ?? null),
    };
  });
}

function buildSummaryPrompt(
  patientId: string,
  documentsContext: DocumentPromptContext[],
  message: AiQueueMessage,
): { prompt: string; metadata: Record<string, unknown> } {
  if (documentsContext.length === 0) {
    return {
      prompt: `No document summaries were available for patient ${patientId}. Provide a generic reminder encouraging the care team to upload records.`,
      metadata: {
        documents: [],
        fallback: true,
      },
    };
  }

  const sections = documentsContext.map((document, index) => {
    const heading = document.title ?? `Document ${index + 1}`;
    const summary =
      document.summary && document.summary.trim().length > 0
        ? document.summary.trim()
        : "No prior summary available. Highlight key findings once processed.";
    return [
      `• Title: ${heading}`,
      `  Checksum: ${document.checksum}`,
      `  Priority: ${document.priority}`,
      `  Summary: ${summary}`,
    ].join("\n");
  });

  const prompt = [
    `Patient ID: ${patientId}`,
    `Task Type: ${message.taskType}`,
    "",
    "Document context:",
    sections.join("\n\n"),
    "",
    "Compose a cohesive summary that references documents when relevant, surfaces actionable findings, and states uncertainties clearly.",
  ].join("\n");

  return {
    prompt,
    metadata: {
      documents: documentsContext.map((document) => ({
        documentId: document.documentId,
        checksum: document.checksum,
        priority: document.priority,
        hasSummary: Boolean(document.summary),
      })),
      fallback: false,
    },
  };
}

const clinicalSummaryPayloadSchema = z.object({
  snapshotId: z.string().min(8),
  snapshotHash: z.string().min(8),
  promptVersion: z.number().int().positive().optional(),
});

function parseClinicalSummaryPayload(message: AiQueueMessage) {
  const raw = message.payload;
  const result = clinicalSummaryPayloadSchema.safeParse(raw);
  if (!result.success) {
    throw new HttpError(400, "Invalid clinical summary payload", {
      code: "clinical_summary_payload_invalid",
      expose: false,
    });
  }
  return {
    snapshotId: result.data.snapshotId,
    snapshotHash: result.data.snapshotHash,
    promptVersion: result.data.promptVersion ?? CLINICAL_SUMMARY_PROMPT_VERSION,
  };
}

function buildAdminClinicalSummaryPrompt(input: {
  snapshotSummary: string;
  promptVersion: number;
}): { prompt: string; metadata: Record<string, unknown> } {
  const prompt = [
    "Task: Create a comprehensive clinical summary from the patient snapshot context.",
    "",
    "Output requirements:",
    "- Markdown only",
    "- Output exactly 8 bullets (no headings) in the exact order below",
    "- No sub-bullets, no tables",
    "- Each bullet should be 1–2 short sentences (max ~35 words)",
    "- Prefer concrete details (dates, document titles, values) when present",
    '- If a detail is missing, write "Unknown" rather than guessing',
    "- Do not include patient ID",
    "",
    "Bullet template (use this exact structure):",
    "- **Patient overview:** Age/sex (if present) and primary problem/cancer type (if known).",
    "- **Cancer diagnosis & stage:** Diagnosis, stage, and disease sites (if present).",
    "- **Histology / pathology:** Key pathology/histology details (if present).",
    "- **Key biomarkers / genomics:** Important biomarkers/mutations and dates/values (if present).",
    "- **Treatments to date:** Systemic therapy/surgery/radiation and relevant dates (if present).",
    "- **Response / imaging:** Latest imaging/response assessment with dates (if present).",
    "- **Symptoms / toxicities:** Active symptoms, complications, and severity (if present).",
    "- **Next steps / open questions:** Upcoming actions, pending workup, and clarifications needed.",
    "",
    "Patient snapshot context:",
    input.snapshotSummary.trim(),
  ].join("\n");

  return {
    prompt,
    metadata: {
      promptVersion: input.promptVersion,
    },
  };
}

function extractClinicalSummaryFromSnapshotMetadata(input: {
  snapshotMetadata: string | null;
  snapshotHash: string;
  promptVersion: number;
}): { text: string } | null {
  const metadata = parsePatientSnapshotMetadata(input.snapshotMetadata);
  const raw = metadata?.clinicalSummary;
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const text = typeof record.text === "string" ? record.text : null;
  const contextHash =
    typeof record.contextHash === "string" ? record.contextHash : null;
  const promptVersion =
    typeof record.promptVersion === "number" ? record.promptVersion : null;

  if (!text || !contextHash || !promptVersion) {
    return null;
  }
  if (contextHash !== input.snapshotHash) return null;
  if (promptVersion !== input.promptVersion) return null;
  return { text };
}

function resolveCacheTtl(priority: "background" | "interactive"): number {
  if (priority === "interactive") {
    return 60 * 60 * 6; // 6 hours
  }
  return 60 * 60 * 24; // 24 hours
}

type CanonicalAiPayload = {
  documentIds: string[];
  payload?: Record<string, unknown>;
  language?: string;
};

function isAiRuntimeV2Enabled(env: AiWorkerEnv): boolean {
  return isLlmJobRuntimeV2AiEnabled(env);
}

function parseCanonicalAiPayload(payload: string | null): CanonicalAiPayload {
  if (!payload) {
    return { documentIds: [] };
  }

  try {
    const parsed = JSON.parse(payload) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { documentIds: [] };
    }

    const record = parsed as Record<string, unknown>;
    const rawDocumentIds = record.documentIds;
    const documentIds = Array.isArray(rawDocumentIds)
      ? rawDocumentIds.filter(
          (value): value is string =>
            typeof value === "string" && value.length > 0,
        )
      : [];
    const nestedPayload = record.payload;
    const queuePayload =
      nestedPayload && typeof nestedPayload === "object"
        ? (nestedPayload as Record<string, unknown>)
        : undefined;
    const language =
      typeof record.language === "string" ? record.language : undefined;

    return {
      documentIds,
      payload: queuePayload,
      language,
    };
  } catch {
    return { documentIds: [] };
  }
}

function hydrateAiMessageFromCanonicalJob(job: {
  id: string;
  patientId: string;
  jobType: string;
  priority: string;
  payload: string | null;
  traceId: string | null;
  queuedAt: Date;
}): AiQueueMessage {
  const canonicalPayload = parseCanonicalAiPayload(job.payload);
  return createAiQueueMessage({
    taskId: job.id,
    patientId: job.patientId,
    taskType: job.jobType,
    priority: job.priority === "background" ? "background" : "interactive",
    documentIds: canonicalPayload.documentIds,
    payload: canonicalPayload.payload,
    language: canonicalPayload.language,
    traceId: job.traceId ?? crypto.randomUUID(),
    queuedAt: job.queuedAt.getTime(),
  });
}

async function processAiMessage(
  env: AiWorkerEnv,
  message: AiQueueMessage,
  logger: WorkerLogger,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  const processingStartedAt = Date.now();

  await db
    .update(aiTasks)
    .set({
      status: "processing",
      startedAt: now,
      updatedAt: now,
      attempts: sql`${aiTasks.attempts} + 1`,
    })
    .where(eq(aiTasks.id, message.taskId));

  const [taskRow] = await db
    .select({ attempts: aiTasks.attempts })
    .from(aiTasks)
    .where(eq(aiTasks.id, message.taskId))
    .limit(1);

  if (!taskRow) {
    throw new HttpError(404, "AI task not found", {
      code: "ai_task_missing",
    });
  }

  logger.info("Starting AI task processing", {
    patientId: message.patientId,
    documentCount: message.documentIds?.length ?? 0,
    priority: message.priority,
    traceId: message.traceId,
  });

  try {
    const adapter = await createGeminiAdapter(env, logger);
    const language = normalizeQueueLanguage(message.language);
    let outputCached: boolean | null = null;
    let outputModel: string | null = null;

    if (message.taskType === ADMIN_CLINICAL_SUMMARY_TASK_TYPE) {
      const payload = parseClinicalSummaryPayload(message);

      const snapshot = await db.query.patientContextSnapshots.findFirst({
        where: and(
          eq(patientContextSnapshots.id, payload.snapshotId),
          eq(patientContextSnapshots.patientId, message.patientId),
        ),
      });

      if (!snapshot) {
        throw new HttpError(404, "Patient snapshot not found", {
          code: "clinical_summary_snapshot_missing",
          expose: false,
        });
      }

      if (snapshot.inputHash !== payload.snapshotHash) {
        throw new HttpError(409, "Snapshot hash mismatch", {
          code: "clinical_summary_snapshot_hash_mismatch",
          expose: false,
        });
      }

      if (!snapshot.summary || snapshot.summary.trim().length === 0) {
        throw new HttpError(400, "Snapshot summary is empty", {
          code: "clinical_summary_snapshot_empty",
          expose: false,
        });
      }

      const existingSummary = extractClinicalSummaryFromSnapshotMetadata({
        snapshotMetadata: snapshot.metadata ?? null,
        snapshotHash: snapshot.inputHash,
        promptVersion: payload.promptVersion,
      });

      if (existingSummary) {
        outputCached = true;
        outputModel = "snapshot_metadata";
        const artifact: InsertAiTaskOutput = {
          taskId: message.taskId,
          artifactType: "clinical_summary",
          artifactKey: snapshot.id,
          result: JSON.stringify({
            summary: existingSummary.text,
            cached: true,
            model: "snapshot_metadata",
            snapshotId: snapshot.id,
            snapshotHash: snapshot.inputHash,
            promptVersion: payload.promptVersion,
          }),
          metadata: JSON.stringify({
            cached: true,
            model: "snapshot_metadata",
            generatedAt: now.toISOString(),
          }),
          createdAt: now,
          updatedAt: now,
        };

        await db
          .insert(aiTaskOutputs)
          .values(artifact)
          .onConflictDoUpdate({
            target: [aiTaskOutputs.taskId],
            set: {
              result: artifact.result,
              metadata: artifact.metadata,
              updatedAt: now,
            },
          });
      } else {
        const prompt = buildAdminClinicalSummaryPrompt({
          snapshotSummary: snapshot.summary,
          promptVersion: payload.promptVersion,
        });

        const result = await adapter.generateText({
          namespace: `clinical_summary/${message.patientId}`,
          prompt: prompt.prompt,
          context: ADMIN_CLINICAL_SUMMARY_CONTEXT,
          language,
          maxOutputTokens: 65536,
          metadata: {
            ...prompt.metadata,
            patientId: message.patientId,
            taskId: message.taskId,
            snapshotId: snapshot.id,
            snapshotHash: snapshot.inputHash,
            priority: message.priority,
            traceId: message.traceId,
          },
          ttlSeconds: resolveCacheTtl(message.priority),
        });
        outputCached = result.cached;
        outputModel = result.model;

        const priorMetadata =
          parsePatientSnapshotMetadata(snapshot.metadata ?? null) ?? {};
        const nextMetadata = {
          ...priorMetadata,
          clinicalSummary: {
            text: result.text,
            model: result.model,
            promptVersion: payload.promptVersion,
            contextHash: snapshot.inputHash,
            generatedAt: now.toISOString(),
          },
        };

        await db
          .update(patientContextSnapshots)
          .set({ metadata: serializePatientSnapshotMetadata(nextMetadata) })
          .where(eq(patientContextSnapshots.id, snapshot.id));

        const artifact: InsertAiTaskOutput = {
          taskId: message.taskId,
          artifactType: "clinical_summary",
          artifactKey: snapshot.id,
          result: JSON.stringify({
            summary: result.text,
            cached: result.cached,
            model: result.model,
            snapshotId: snapshot.id,
            snapshotHash: snapshot.inputHash,
            promptVersion: payload.promptVersion,
          }),
          metadata: JSON.stringify({
            cacheKey: result.cacheKey,
            cached: result.cached,
            model: result.model,
            promptMetadata: result.metadata,
            generatedAt: now.toISOString(),
          }),
          createdAt: now,
          updatedAt: now,
        };

        await db
          .insert(aiTaskOutputs)
          .values(artifact)
          .onConflictDoUpdate({
            target: [aiTaskOutputs.taskId],
            set: {
              result: artifact.result,
              metadata: artifact.metadata,
              updatedAt: now,
            },
          });
      }
    } else {
      const documentIds = message.documentIds ?? [];
      const context = await loadDocumentContext(
        env,
        message.patientId,
        documentIds,
      );
      const prompt = buildSummaryPrompt(message.patientId, context, message);

      const result = await adapter.generateText({
        namespace: `document_summary/${message.patientId}`,
        prompt: prompt.prompt,
        context: SYSTEM_CONTEXT,
        language,
        maxOutputTokens: 1200,
        metadata: {
          ...prompt.metadata,
          patientId: message.patientId,
          taskId: message.taskId,
          priority: message.priority,
          traceId: message.traceId,
        },
        ttlSeconds: resolveCacheTtl(message.priority),
      });
      outputCached = result.cached;
      outputModel = result.model;

      const artifact: InsertAiTaskOutput = {
        taskId: message.taskId,
        artifactType: "summary",
        artifactKey: message.documentIds?.join(",") ?? "ad-hoc",
        result: JSON.stringify({
          summary: result.text,
          cached: result.cached,
          model: result.model,
          documents: context,
        }),
        metadata: JSON.stringify({
          documentCount: message.documentIds?.length ?? 0,
          cacheKey: result.cacheKey,
          cached: result.cached,
          model: result.model,
          promptMetadata: result.metadata,
          generatedAt: now.toISOString(),
        }),
        createdAt: now,
        updatedAt: now,
      };

      await db
        .insert(aiTaskOutputs)
        .values(artifact)
        .onConflictDoUpdate({
          target: [aiTaskOutputs.taskId],
          set: {
            result: artifact.result,
            metadata: artifact.metadata,
            updatedAt: now,
          },
        });
    }

    await db
      .update(aiTasks)
      .set({
        status: "completed",
        completedAt: now,
        updatedAt: now,
        attempts: taskRow.attempts,
      })
      .where(eq(aiTasks.id, message.taskId));

    logger.info("AI task completed", {
      taskId: message.taskId,
      cached: outputCached,
      model: outputModel,
      processingDurationMs: Date.now() - processingStartedAt,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.error("AI task failed", {
      taskId: message.taskId,
      error: failure.message,
      stack: failure.stack,
    });
    await markTaskFailure(env, message, failure);
    throw failure;
  }
}

async function handleQueue(
  batch: MessageBatch<unknown>,
  env: AiWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "ai-worker",
    new Request("https://queue.internal"),
    env,
    execution,
  );
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "ai",
    logger: context.logger.child({ channel: "queue" }),
  });
  const db = getWorkerDb(env);
  const runtimeV2Enabled = isAiRuntimeV2Enabled(env);

  context.logger.info("Received AI queue batch", {
    batchSize: batch.messages.length,
    queue: batch.queue,
    runtimeV2Enabled,
  });

  for (const msg of batch.messages) {
    const startedAt = Date.now();
    let payload: AiQueueMessage | null = null;
    let canonicalGuard: {
      jobId: string;
      attempt: number;
      traceId: string;
    } | null = null;
    let jobLogger = context.logger.child({ messageId: msg.id });

    if (runtimeV2Enabled) {
      try {
        const canonicalMessage = assertLlmJobQueueMessage(msg.body);
        if (canonicalMessage.worker !== "ai") {
          msg.ack();
          context.logger.warn("Skipping non-AI canonical queue message", {
            messageId: msg.id,
            worker: canonicalMessage.worker,
            jobId: canonicalMessage.jobId,
          });
          continue;
        }

        const claimed = await claimLlmJob(
          db,
          {
            jobId: canonicalMessage.jobId,
            worker: "ai",
            traceId: canonicalMessage.traceId,
            leaseMs: AI_RUNTIME_V2_LEASE_MS,
            nowMs: Date.now(),
          },
          {
            metrics,
            logger: context.logger,
            requestId: context.requestId,
            traceId: canonicalMessage.traceId,
          },
        );

        if (!claimed || !claimed.job.traceId) {
          metrics.record("llm_job.stale_write_skipped", {
            dims: {
              worker: "ai",
              jobType: canonicalMessage.jobType,
              phase: canonicalMessage.phase,
              status: "claim_conflict",
            },
            values: { count: 1 },
            traceId: canonicalMessage.traceId,
            requestId: context.requestId,
          });
          msg.ack();
          context.logger.info(
            "Skipping stale canonical AI queue message (claim did not acquire row)",
            {
              messageId: msg.id,
              jobId: canonicalMessage.jobId,
            },
          );
          continue;
        }

        payload = hydrateAiMessageFromCanonicalJob(claimed.job);
        canonicalGuard = {
          jobId: claimed.job.id,
          attempt: claimed.job.attempt,
          traceId: claimed.job.traceId,
        };
        jobLogger = context.logger.child({
          taskId: payload.taskId,
          traceId: payload.traceId,
          llmJobId: claimed.job.id,
        });
      } catch {
        // Fall through to legacy message parsing.
      }
    }

    if (!payload) {
      payload = assertAiQueueMessage(msg.body);
      jobLogger = context.logger.child({
        taskId: payload.taskId,
        traceId: payload.traceId,
      });
    }

    jobLogger.info("Processing AI queue message", {
      messageId: msg.id,
      attempts: msg.attempts,
      patientId: payload.patientId,
      documentCount: payload.documentIds?.length ?? 0,
      priority: payload.priority,
      runtimeV2Claimed: Boolean(canonicalGuard),
    });

    try {
      await processAiMessage(env, payload, jobLogger);

      if (canonicalGuard) {
        const completed = await completeLlmJob(
          db,
          {
            jobId: canonicalGuard.jobId,
            attempt: canonicalGuard.attempt,
            traceId: canonicalGuard.traceId,
          },
          {
            metrics,
            logger: jobLogger,
            requestId: context.requestId,
            traceId: payload.traceId,
          },
        );
        if (!completed) {
          jobLogger.warn("Skipped stale canonical completion write", {
            jobId: canonicalGuard.jobId,
            attempt: canonicalGuard.attempt,
          });
        }
      }

      msg.ack();
      metrics.queueJob({
        queue: "AI_QUEUE",
        jobType: payload.taskType,
        status: "succeeded",
        durationMs: Date.now() - startedAt,
        attempts: msg.attempts,
        traceId: payload.traceId,
        requestId: context.requestId,
      });
      jobLogger.info("AI queue message acknowledged", {
        messageId: msg.id,
        taskId: payload.taskId,
      });
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      const retryable =
        isRetryableError(failure) ||
        (isHttpError(failure) && failure.status >= 500);

      if (canonicalGuard) {
        if (retryable) {
          const availableAt = new Date(
            Date.now() + AI_RUNTIME_V2_RETRY_DELAY_SECONDS * 1000,
          );
          const rescheduled = await rescheduleLlmJob(
            db,
            {
              jobId: canonicalGuard.jobId,
              attempt: canonicalGuard.attempt,
              traceId: canonicalGuard.traceId,
              availableAt,
              error: failure.message,
            },
            {
              metrics,
              logger: jobLogger,
              requestId: context.requestId,
              traceId: payload.traceId,
            },
          );

          if (rescheduled) {
            const now = new Date();
            await db
              .update(aiTasks)
              .set({
                status: "queued",
                lastError: null,
                traceId: null,
                queuedAt: now,
                startedAt: null,
                completedAt: null,
                updatedAt: now,
              })
              .where(eq(aiTasks.id, canonicalGuard.jobId))
              .run();
          }

          msg.retry({ delaySeconds: AI_RUNTIME_V2_RETRY_DELAY_SECONDS });
        } else {
          await failLlmJob(
            db,
            {
              jobId: canonicalGuard.jobId,
              attempt: canonicalGuard.attempt,
              traceId: canonicalGuard.traceId,
              error: failure.message,
            },
            {
              metrics,
              logger: jobLogger,
              requestId: context.requestId,
              traceId: payload.traceId,
            },
          );
          msg.ack();
        }
      } else if (retryable) {
        msg.retry({ delaySeconds: AI_RUNTIME_V2_RETRY_DELAY_SECONDS });
      } else {
        msg.ack();
      }

      metrics.queueJob({
        queue: "AI_QUEUE",
        jobType: payload.taskType,
        status: "failed",
        durationMs: Date.now() - startedAt,
        attempts: msg.attempts,
        traceId: payload.traceId,
        requestId: context.requestId,
        error: failure.message,
      });
      jobLogger.error(
        retryable
          ? "Retrying AI task after error"
          : "AI task failed without retry",
        {
          messageId: msg.id,
          error: failure.message,
          retryable,
        },
      );
    }
  }
}

async function handleScheduled(
  event: ScheduledEvent,
  env: AiWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "ai-worker",
    new Request("https://scheduled.internal/ai"),
    env,
    execution,
  );
  const logger = context.logger.child({
    channel: "scheduled",
    cron: event.cron,
  });
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "ai",
    logger,
  });
  const startedAt = Date.now();
  const queue = context.env.AI_QUEUE;
  const runtimeV2Enabled = isAiRuntimeV2Enabled(context.env);

  if (!queue) {
    const error = new Error("AI queue binding missing for scheduled sweep");
    logger.error("AI stuck-task sweep cannot run without queue binding", {
      error: error.message,
    });
    metrics.record("ai.stuck_task_sweep", {
      dims: { status: "failed" },
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
      error: error.message,
    });
    throw error;
  }

  try {
    const db = getWorkerDb(context.env);
    const sweep = runtimeV2Enabled
      ? await (async () => {
          const canonicalSweep = await sweepStuckLlmJobs(db, queue, {
            worker: "ai",
            nowMs: event.scheduledTime,
            maxQueuedStalenessMs: MAX_AI_QUEUED_STALENESS_MS,
            maxProcessingStalenessMs: MAX_AI_PROCESSING_STALENESS_MS,
            maxSweepAttempts: MAX_AI_SWEEP_ATTEMPTS,
            metrics,
            requestId: context.requestId,
            traceId: context.traceId,
          });
          const legacySweep = await sweepStuckAiTasks(db, queue, {
            nowMs: event.scheduledTime,
            skipCanonicalOwned: true,
          });
          return {
            requeued: canonicalSweep.requeued + legacySweep.requeued,
            markedFailed:
              canonicalSweep.markedFailed + legacySweep.markedFailed,
          };
        })()
      : await sweepStuckAiTasks(db, queue, {
          nowMs: event.scheduledTime,
        });

    metrics.record("ai.stuck_task_sweep", {
      dims: { status: "succeeded" },
      values: {
        durationMs: Date.now() - startedAt,
        requeued: sweep.requeued,
        markedFailed: sweep.markedFailed,
      },
      traceId: context.traceId,
      requestId: context.requestId,
    });

    if (sweep.requeued > 0 || sweep.markedFailed > 0) {
      logger.warn("AI stuck-task sweep completed with changes", {
        reason: STALE_AI_TASK_ERROR,
        runtimeV2Enabled,
        requeued: sweep.requeued,
        markedFailed: sweep.markedFailed,
        maxQueuedStalenessMs: MAX_AI_QUEUED_STALENESS_MS,
        maxProcessingStalenessMs: MAX_AI_PROCESSING_STALENESS_MS,
        maxSweepAttempts: MAX_AI_SWEEP_ATTEMPTS,
      });
      return;
    }

    logger.info("AI stuck-task sweep completed", {
      runtimeV2Enabled,
      requeued: 0,
      markedFailed: 0,
      maxQueuedStalenessMs: MAX_AI_QUEUED_STALENESS_MS,
      maxProcessingStalenessMs: MAX_AI_PROCESSING_STALENESS_MS,
      maxSweepAttempts: MAX_AI_SWEEP_ATTEMPTS,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.error("AI stuck-task sweep failed", {
      error: failure.message,
      stack: failure.stack,
    });
    metrics.record("ai.stuck_task_sweep", {
      dims: { status: "failed" },
      values: { durationMs: Date.now() - startedAt },
      traceId: context.traceId,
      requestId: context.requestId,
      error: failure.message,
    });
    throw failure;
  }
}

export default {
  async fetch(request: Request, env: AiWorkerEnv, execution: ExecutionContext) {
    const context = createWorkerContext("ai-worker", request, env, execution);
    return composedFetchHandler(context);
  },
  async queue(
    batch: MessageBatch<unknown>,
    env: AiWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleQueue(batch, env, execution);
  },
  async scheduled(
    event: ScheduledEvent,
    env: AiWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleScheduled(event, env, execution);
  },
};
