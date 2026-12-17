import { queryInBatches } from "@workers/shared/llm-jobs/utils";
import { finalizeJobPayment } from "@workers/shared/payment";
import { and, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  aiTasks,
  llmJobs,
  molecularTumorBoardReports,
} from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";
import { releaseFailedAnalysisReportUpgradeJob } from "~/lib/services/analysis-report-upgrade.server";
import { recoverInterruptedMtbStarts } from "~/lib/services/molecular-tumor-board-start.server";

const diagnostics = createLogger("molecular-tumor-board-sweeper");

const MOLECULAR_TUMOR_BOARD_TASK_TYPE = "molecular_tumor_board";
const ACTIVE_STATUSES = ["queued", "processing"] as const;

export const MAX_MTB_QUEUED_STALENESS_MS = 5 * 60_000;
export const MAX_MTB_SWEEP_GRACE_MS = 5 * 60_000;
export const MAX_MTB_SWEEP_ATTEMPTS = 3;
export const DEFAULT_MAX_MTB_PROCESSING_SECONDS = 45 * 60;
export const DEFAULT_MAX_MTB_TOTAL_SECONDS = 6 * 60 * 60;

export const STALE_MOLECULAR_TUMOR_BOARD_TASK_ERROR =
  "Molecular tumor board task marked as failed by stuck-job sweeper";

const INVALID_MTB_TASK_PAYLOAD_ERROR =
  "Molecular tumor board task marked as failed by stuck-job sweeper (invalid payload)";

type SweepOptions = {
  nowMs?: number;
  maxQueuedStalenessMs?: number;
  maxProcessingStalenessMs?: number;
  maxTotalStalenessMs?: number;
  maxSweepAttempts?: number;
  skipCanonicalOwned?: boolean;
};

type ParsedTaskPayload = Record<string, unknown>;
type ParsedTaskPayloadResult =
  | { ok: true; payload: ParsedTaskPayload }
  | { ok: false; error: string };

type StuckTaskRow = {
  id: string;
  patientId: string;
  status: "queued" | "processing";
  payload: string | null;
  queuedAt: Date;
  startedAt: Date | null;
  updatedAt: Date;
  reportStatus: "queued" | "processing" | "completed" | "failed" | null;
};

function isActiveReportStatus(
  status: StuckTaskRow["reportStatus"],
): status is "queued" | "processing" {
  return status === "queued" || status === "processing";
}

function parseTaskPayload(
  taskId: string,
  payload: string | null,
): ParsedTaskPayloadResult {
  if (!payload) {
    diagnostics.warn("MTB task payload missing during sweep", { taskId });
    return { ok: false, error: INVALID_MTB_TASK_PAYLOAD_ERROR };
  }

  try {
    const parsed = JSON.parse(payload) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      diagnostics.warn("MTB task payload must be a JSON object during sweep", {
        taskId,
      });
      return { ok: false, error: INVALID_MTB_TASK_PAYLOAD_ERROR };
    }

    const record = parsed as ParsedTaskPayload;
    const sourceDocuments = record.sourceDocuments;
    if (
      !sourceDocuments ||
      typeof sourceDocuments !== "object" ||
      Array.isArray(sourceDocuments)
    ) {
      diagnostics.warn(
        "MTB task payload missing sourceDocuments during sweep",
        {
          taskId,
        },
      );
      return { ok: false, error: INVALID_MTB_TASK_PAYLOAD_ERROR };
    }

    const pathologyDocumentId = (sourceDocuments as Record<string, unknown>)
      .pathologyDocumentId;
    const genomicsDocumentId = (sourceDocuments as Record<string, unknown>)
      .genomicsDocumentId;

    if (
      typeof pathologyDocumentId !== "string" ||
      pathologyDocumentId.length === 0 ||
      typeof genomicsDocumentId !== "string" ||
      genomicsDocumentId.length === 0
    ) {
      diagnostics.warn(
        "MTB task payload sourceDocuments are incomplete during sweep",
        { taskId },
      );
      return { ok: false, error: INVALID_MTB_TASK_PAYLOAD_ERROR };
    }

    return { ok: true, payload: record };
  } catch {
    diagnostics.warn("Failed to parse MTB task payload during sweep", {
      taskId,
    });
    return { ok: false, error: INVALID_MTB_TASK_PAYLOAD_ERROR };
  }
}

function readSweepAttempts(payload: ParsedTaskPayload): number {
  const raw = payload.sweepAttempts;
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
    return Math.trunc(raw);
  }
  return 0;
}

async function markTaskAndReportFailed(
  db: DrizzleD1Database<typeof schema>,
  task: StuckTaskRow,
  error: string,
  now: Date,
) {
  const updated = await db
    .update(aiTasks)
    .set({
      status: "failed",
      lastError: error,
      completedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(aiTasks.id, task.id),
        eq(aiTasks.patientId, task.patientId),
        eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
        eq(aiTasks.status, task.status),
        eq(aiTasks.updatedAt, task.updatedAt),
      ),
    )
    .returning({ id: aiTasks.id });

  if (updated.length === 0) {
    return false;
  }

  await db
    .update(molecularTumorBoardReports)
    .set({
      status: "failed",
      lastError: error,
      completedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(molecularTumorBoardReports.id, task.id),
        eq(molecularTumorBoardReports.patientId, task.patientId),
        inArray(molecularTumorBoardReports.status, ACTIVE_STATUSES),
      ),
    )
    .run();

  await finalizeJobPayment(db, task.id, "molecular_tumor_board", false);
  await releaseFailedAnalysisReportUpgradeJob({
    database: db,
    engine: "molecular_tumor_board",
    jobId: task.id,
    error,
  });
  return true;
}

export async function sweepStuckMolecularTumorBoardTasks(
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
    options.maxQueuedStalenessMs ?? MAX_MTB_QUEUED_STALENESS_MS;
  const maxProcessingStalenessMs =
    options.maxProcessingStalenessMs ??
    DEFAULT_MAX_MTB_PROCESSING_SECONDS * 1000 + MAX_MTB_SWEEP_GRACE_MS;
  const maxTotalStalenessMs =
    options.maxTotalStalenessMs ??
    DEFAULT_MAX_MTB_TOTAL_SECONDS * 1000 + MAX_MTB_SWEEP_GRACE_MS;
  const maxSweepAttempts = options.maxSweepAttempts ?? MAX_MTB_SWEEP_ATTEMPTS;

  const staleQueuedThreshold = new Date(nowMs - maxQueuedStalenessMs);
  const staleProcessingThreshold = new Date(nowMs - maxProcessingStalenessMs);
  const staleTotalThreshold = new Date(nowMs - maxTotalStalenessMs);

  await recoverInterruptedMtbStarts(db, now);
  const stuckTasks = await db
    .select({
      id: aiTasks.id,
      patientId: aiTasks.patientId,
      status: aiTasks.status,
      payload: aiTasks.payload,
      queuedAt: aiTasks.queuedAt,
      startedAt: aiTasks.startedAt,
      updatedAt: aiTasks.updatedAt,
      reportStatus: molecularTumorBoardReports.status,
    })
    .from(aiTasks)
    .leftJoin(
      molecularTumorBoardReports,
      and(
        eq(molecularTumorBoardReports.id, aiTasks.id),
        eq(molecularTumorBoardReports.patientId, aiTasks.patientId),
      ),
    )
    .where(
      and(
        eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
        sql`COALESCE(${aiTasks.idempotencyKey}, '') NOT GLOB 'case-refresh-item:*'`,
        sql`COALESCE(${molecularTumorBoardReports.generationKey}, '') NOT GLOB 'case-refresh-item:*'`,
        sql`COALESCE(${aiTasks.mtbStartState}, 'legacy') = 'legacy'`,
        or(
          and(
            eq(aiTasks.status, "queued"),
            isNull(aiTasks.startedAt),
            lt(aiTasks.queuedAt, staleQueuedThreshold),
          ),
          and(
            eq(aiTasks.status, "processing"),
            or(
              lt(aiTasks.startedAt, staleProcessingThreshold),
              lt(aiTasks.queuedAt, staleTotalThreshold),
            ),
          ),
        ),
      ),
    );

  const canonicalOwnedTaskIds = new Set<string>();
  if (options.skipCanonicalOwned && stuckTasks.length > 0) {
    const rows = await queryInBatches(
      stuckTasks.map((task) => task.id),
      (batch) =>
        db
          .select({ id: llmJobs.id })
          .from(llmJobs)
          .where(
            and(
              eq(llmJobs.worker, "molecular-tumor-board"),
              inArray(llmJobs.id, batch),
            ),
          ),
    );
    for (const row of rows) {
      canonicalOwnedTaskIds.add(row.id);
    }
  }

  let requeued = 0;
  let markedFailed = 0;

  for (const task of stuckTasks as StuckTaskRow[]) {
    if (canonicalOwnedTaskIds.has(task.id)) {
      continue;
    }

    if (!isActiveReportStatus(task.reportStatus)) {
      const marked = await markTaskAndReportFailed(
        db,
        task,
        `${STALE_MOLECULAR_TUMOR_BOARD_TASK_ERROR} (missing active report row)`,
        now,
      );
      if (marked) {
        markedFailed += 1;
      }
      continue;
    }

    const parsedPayload = parseTaskPayload(task.id, task.payload);
    if (!parsedPayload.ok) {
      const marked = await markTaskAndReportFailed(
        db,
        task,
        parsedPayload.error,
        now,
      );
      if (marked) {
        markedFailed += 1;
      }
      continue;
    }

    const payload = parsedPayload.payload;
    const sweepAttempts = readSweepAttempts(payload);
    if (sweepAttempts >= maxSweepAttempts) {
      const marked = await markTaskAndReportFailed(
        db,
        task,
        `${STALE_MOLECULAR_TUMOR_BOARD_TASK_ERROR} (exceeded sweep retry cap)`,
        now,
      );
      if (marked) {
        markedFailed += 1;
      }
      continue;
    }

    const nextPayload: ParsedTaskPayload = {
      ...payload,
      sweepAttempts: sweepAttempts + 1,
    };
    const claimTime = new Date();

    const claimedTask = await db
      .update(aiTasks)
      .set({
        status: "queued",
        attempts: 0,
        lastError: null,
        traceId: null,
        payload: JSON.stringify(nextPayload),
        startedAt: null,
        completedAt: null,
        updatedAt: claimTime,
      })
      .where(
        and(
          eq(aiTasks.id, task.id),
          eq(aiTasks.patientId, task.patientId),
          eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
          eq(aiTasks.status, task.status),
          eq(aiTasks.updatedAt, task.updatedAt),
        ),
      )
      .returning({ id: aiTasks.id });

    if (claimedTask.length === 0) {
      continue;
    }

    await db
      .update(molecularTumorBoardReports)
      .set({
        status: "queued",
        lastError: null,
        startedAt: null,
        completedAt: null,
        updatedAt: claimTime,
      })
      .where(
        and(
          eq(molecularTumorBoardReports.id, task.id),
          eq(molecularTumorBoardReports.patientId, task.patientId),
          inArray(molecularTumorBoardReports.status, ACTIVE_STATUSES),
        ),
      )
      .run();

    const message = {
      taskId: task.id,
      patientId: task.patientId,
      language:
        typeof nextPayload.language === "string"
          ? nextPayload.language
          : undefined,
      action: "start" as const,
    };

    try {
      await queue.send(message);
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
        "Failed to re-enqueue swept MTB task",
        {
          taskId: task.id,
        },
        error,
      );
    }
  }

  return { requeued, markedFailed };
}
