import { queryInBatches } from "@workers/shared/llm-jobs/utils";
import {
  createAiQueueMessage,
  enqueueAiMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { and, eq, inArray, isNull, lt, or } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { aiTasks, llmJobs, user } from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";

const diagnostics = createLogger("ai-sweeper");

export const MAX_AI_QUEUED_STALENESS_MS = 5 * 60_000;
export const MAX_AI_PROCESSING_STALENESS_MS = 10 * 60_000;
export const MAX_AI_SWEEP_ATTEMPTS = 3;

export const STALE_AI_TASK_ERROR =
  "AI task marked as failed by stuck-job sweeper";

const SWEEPABLE_AI_TASK_TYPES = [
  "document_summary",
  "admin_clinical_summary",
] as const;

type SweepOptions = {
  nowMs?: number;
  maxQueuedStalenessMs?: number;
  maxProcessingStalenessMs?: number;
  maxSweepAttempts?: number;
  skipCanonicalOwned?: boolean;
};

type ParsedTaskPayload = Record<string, unknown>;
type ParsedTaskPayloadResult =
  | { ok: true; payload: ParsedTaskPayload }
  | { ok: false; error: string };

const INVALID_AI_TASK_PAYLOAD_ERROR =
  "AI task marked as failed by stuck-job sweeper (invalid payload)";

function parseTaskPayload(
  taskId: string,
  payload: string | null,
): ParsedTaskPayloadResult {
  if (!payload) {
    return { ok: true, payload: {} };
  }

  try {
    const parsed = JSON.parse(payload) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return { ok: true, payload: parsed as ParsedTaskPayload };
    }

    diagnostics.warn("AI task payload must be a JSON object during sweep", {
      taskId,
    });
    return { ok: false, error: INVALID_AI_TASK_PAYLOAD_ERROR };
  } catch {
    diagnostics.warn("Failed to parse AI task payload during sweep", {
      taskId,
    });
    return { ok: false, error: INVALID_AI_TASK_PAYLOAD_ERROR };
  }
}

function readSweepAttempts(payload: ParsedTaskPayload): number {
  const raw = payload.sweepAttempts;
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
    return Math.trunc(raw);
  }
  return 0;
}

function readDocumentIds(payload: ParsedTaskPayload): string[] {
  const raw = payload.documentIds;
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw.filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
}

async function resolveTaskLanguage(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
) {
  const [patient] = await db
    .select({ preferredLanguage: user.preferredLanguage })
    .from(user)
    .where(eq(user.id, patientId))
    .limit(1);

  return normalizeQueueLanguage(patient?.preferredLanguage);
}

export async function sweepStuckAiTasks(
  db: DrizzleD1Database<typeof schema>,
  queue: Queue,
  options: SweepOptions = {},
): Promise<{
  requeued: number;
  markedFailed: number;
}> {
  const nowMs = options.nowMs ?? Date.now();
  const now = new Date(nowMs);
  const maxQueuedStalenessMs =
    options.maxQueuedStalenessMs ?? MAX_AI_QUEUED_STALENESS_MS;
  const maxProcessingStalenessMs =
    options.maxProcessingStalenessMs ?? MAX_AI_PROCESSING_STALENESS_MS;
  const maxSweepAttempts = options.maxSweepAttempts ?? MAX_AI_SWEEP_ATTEMPTS;
  const staleQueuedThreshold = new Date(nowMs - maxQueuedStalenessMs);
  const staleProcessingThreshold = new Date(nowMs - maxProcessingStalenessMs);

  const stuckTasks = await db
    .select({
      id: aiTasks.id,
      patientId: aiTasks.patientId,
      taskType: aiTasks.taskType,
      status: aiTasks.status,
      priority: aiTasks.priority,
      payload: aiTasks.payload,
      traceId: aiTasks.traceId,
      queuedAt: aiTasks.queuedAt,
      startedAt: aiTasks.startedAt,
      updatedAt: aiTasks.updatedAt,
    })
    .from(aiTasks)
    .where(
      and(
        inArray(aiTasks.taskType, SWEEPABLE_AI_TASK_TYPES),
        or(
          and(
            eq(aiTasks.status, "queued"),
            isNull(aiTasks.startedAt),
            lt(aiTasks.queuedAt, staleQueuedThreshold),
          ),
          and(
            eq(aiTasks.status, "processing"),
            lt(aiTasks.startedAt, staleProcessingThreshold),
          ),
        ),
      ),
    );

  const canonicalOwnedTaskIds = new Set<string>();
  // A canonical Summary outbox can outlive the flag setting that created it.
  const possibleCanonical = options.skipCanonicalOwned
    ? stuckTasks
    : stuckTasks.filter((task) => task.taskType === "admin_clinical_summary");
  if (possibleCanonical.length > 0) {
    const rows = await queryInBatches(
      possibleCanonical.map((task) => task.id),
      (batch) =>
        db
          .select({ id: llmJobs.id })
          .from(llmJobs)
          .where(and(eq(llmJobs.worker, "ai"), inArray(llmJobs.id, batch))),
    );
    for (const row of rows) {
      canonicalOwnedTaskIds.add(row.id);
    }
  }

  let requeued = 0;
  let markedFailed = 0;

  for (const task of stuckTasks) {
    if (canonicalOwnedTaskIds.has(task.id)) {
      continue;
    }

    const parsedPayload = parseTaskPayload(task.id, task.payload);
    if (!parsedPayload.ok) {
      const updated = await db
        .update(aiTasks)
        .set({
          status: "failed",
          lastError: parsedPayload.error,
          completedAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(aiTasks.id, task.id),
            eq(aiTasks.status, task.status),
            eq(aiTasks.updatedAt, task.updatedAt),
          ),
        )
        .returning({ id: aiTasks.id });

      if (updated.length > 0) {
        markedFailed += 1;
      }
      continue;
    }

    const payload = parsedPayload.payload;
    const sweepAttempts = readSweepAttempts(payload);

    if (sweepAttempts >= maxSweepAttempts) {
      const updated = await db
        .update(aiTasks)
        .set({
          status: "failed",
          lastError: `${STALE_AI_TASK_ERROR} (exceeded sweep retry cap)`,
          completedAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(aiTasks.id, task.id),
            eq(aiTasks.status, task.status),
            eq(aiTasks.updatedAt, task.updatedAt),
          ),
        )
        .returning({ id: aiTasks.id });

      if (updated.length > 0) {
        markedFailed += 1;
      }
      continue;
    }

    const nextPayload = {
      ...payload,
      sweepAttempts: sweepAttempts + 1,
    };
    const claimTime = new Date();

    const claimed = await db
      .update(aiTasks)
      .set({
        status: "queued",
        lastError: null,
        payload: JSON.stringify(nextPayload),
        startedAt: null,
        completedAt: null,
        updatedAt: claimTime,
      })
      .where(
        and(
          eq(aiTasks.id, task.id),
          eq(aiTasks.status, task.status),
          eq(aiTasks.updatedAt, task.updatedAt),
        ),
      )
      .returning({ id: aiTasks.id });

    if (claimed.length === 0) {
      continue;
    }

    const message = createAiQueueMessage({
      taskId: task.id,
      patientId: task.patientId,
      taskType: task.taskType,
      priority: task.priority,
      documentIds: readDocumentIds(nextPayload),
      payload: nextPayload,
      traceId: task.traceId ?? undefined,
      queuedAt: nowMs,
      language:
        task.taskType === "admin_clinical_summary" &&
        typeof payload.language === "string"
          ? normalizeQueueLanguage(payload.language)
          : await resolveTaskLanguage(db, task.patientId),
    });

    try {
      await enqueueAiMessage(queue, message);
      await db
        .update(aiTasks)
        .set({
          queuedAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(aiTasks.id, task.id),
            eq(aiTasks.status, "queued"),
            eq(aiTasks.updatedAt, claimTime),
          ),
        )
        .run();
      requeued += 1;
    } catch (error) {
      diagnostics.error(
        "Failed to re-enqueue swept AI task",
        {
          taskId: task.id,
        },
        error,
      );
    }
  }

  return { requeued, markedFailed };
}
