import { getWorkerDb } from "@workers/shared/database";
import { finalizeJobPayment } from "@workers/shared/payment";
import { and, asc, eq } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { documentProcessingJobs } from "~/lib/database/schema";
import type { LanguageCode } from "~/lib/i18n/types";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";

type WorkerDb = ReturnType<typeof getWorkerDb>;

type SnapshotRefreshLogger = {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
};

const SNAPSHOT_REFRESH_PENDING_STAGE = "snapshot_refresh_pending";
const SNAPSHOT_REFRESH_SWEEP_LIMIT = 25;

export async function refreshPatientSnapshotAfterExtraction(input: {
  db: WorkerDb;
  /** Claim-scoped writes for job bookkeeping; snapshot publication owns its own CAS. */
  jobDb?: WorkerDb;
  patientId: string;
  jobId: string;
  logger: SnapshotRefreshLogger;
  language?: LanguageCode;
  queue?: Queue;
}): Promise<void> {
  const jobDb = input.jobDb ?? input.db;
  try {
    await refreshAndEmitSnapshotChange({ ...input, forceEmit: true });
    await jobDb
      .update(documentProcessingJobs)
      .set({ currentStage: "completed", updatedAt: new Date() })
      .where(
        and(
          eq(documentProcessingJobs.id, input.jobId),
          eq(documentProcessingJobs.status, "completed"),
          eq(
            documentProcessingJobs.currentStage,
            SNAPSHOT_REFRESH_PENDING_STAGE,
          ),
        ),
      );
    return;
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    try {
      await jobDb
        .update(documentProcessingJobs)
        .set({
          currentStage: SNAPSHOT_REFRESH_PENDING_STAGE,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(documentProcessingJobs.id, input.jobId),
            eq(documentProcessingJobs.status, "completed"),
          ),
        );
    } catch (markerError) {
      input.logger.warn("Patient snapshot refresh retry marker failed", {
        error:
          markerError instanceof Error
            ? markerError.message
            : String(markerError),
      });
    }
    input.logger.warn("Patient snapshot refresh deferred", {
      error: failure.message,
    });
  }
}

export async function repairPendingPatientSnapshots(
  env: Env,
  logger: SnapshotRefreshLogger,
): Promise<{ scanned: number; repaired: number; failed: number }> {
  const db = getWorkerDb(env);
  const jobs = await db
    .select({
      jobId: documentProcessingJobs.id,
      patientId: documentProcessingJobs.patientId,
    })
    .from(documentProcessingJobs)
    .where(
      and(
        eq(documentProcessingJobs.status, "completed"),
        eq(documentProcessingJobs.currentStage, SNAPSHOT_REFRESH_PENDING_STAGE),
      ),
    )
    .orderBy(asc(documentProcessingJobs.updatedAt))
    .limit(SNAPSHOT_REFRESH_SWEEP_LIMIT);

  const result = { scanned: jobs.length, repaired: 0, failed: 0 };
  for (const job of jobs) {
    try {
      await finalizeJobPayment(db, job.jobId, "document_ingestion", true);
      await refreshAndEmitSnapshotChange({
        db,
        patientId: job.patientId,
        jobId: job.jobId,
        logger,
        queue: env.CASE_REFRESH_QUEUE,
        forceEmit: true,
      });
      await db
        .update(documentProcessingJobs)
        .set({ currentStage: "completed", updatedAt: new Date() })
        .where(
          and(
            eq(documentProcessingJobs.id, job.jobId),
            eq(
              documentProcessingJobs.currentStage,
              SNAPSHOT_REFRESH_PENDING_STAGE,
            ),
          ),
        );
      result.repaired += 1;
    } catch (error) {
      result.failed += 1;
      logger.warn("Pending patient snapshot refresh failed", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return result;
}

async function refreshAndEmitSnapshotChange(input: {
  db: WorkerDb;
  patientId: string;
  jobId: string;
  logger: SnapshotRefreshLogger;
  language?: LanguageCode;
  queue?: Queue;
  forceEmit?: boolean;
}): Promise<void> {
  const before = await getLatestPatientSnapshot(input.db, input.patientId);
  const result = await updatePatientContextSnapshot(input.db, input.patientId, {
    language: input.language,
    logger: input.logger,
  });
  if (!result.snapshotId || (!result.updated && !input.forceEmit)) {
    return;
  }
  if (!input.queue) throw new Error("case_refresh_queue_missing");
  const eventId = await sha256Hex(
    `snapshot-changed:${input.jobId}:${result.snapshotId}`,
  );
  await input.queue.send({
    version: 1,
    type: "snapshot_changed",
    eventId,
    patientId: input.patientId,
    previousSnapshotId:
      before?.id === result.snapshotId ? null : (before?.id ?? null),
    currentSnapshotId: result.snapshotId,
    changedInsightIds: [input.jobId],
    occurredAt: Date.now(),
  });
}
