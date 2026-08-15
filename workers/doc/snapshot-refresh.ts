import { getWorkerDb } from "@workers/shared/database";
import { and, asc, eq } from "drizzle-orm";
import { documentProcessingJobs } from "~/lib/database/schema";
import type { LanguageCode } from "~/lib/i18n/types";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";

type WorkerDb = ReturnType<typeof getWorkerDb>;

type SnapshotRefreshLogger = {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
};

const SNAPSHOT_REFRESH_PENDING_STAGE = "snapshot_refresh_pending";
const SNAPSHOT_REFRESH_SWEEP_LIMIT = 25;

export async function refreshPatientSnapshotAfterExtraction(input: {
  db: WorkerDb;
  patientId: string;
  jobId: string;
  logger: SnapshotRefreshLogger;
  language?: LanguageCode;
}): Promise<void> {
  try {
    await updatePatientContextSnapshot(input.db, input.patientId, {
      language: input.language,
      logger: input.logger,
    });
    return;
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    try {
      await input.db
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
      await updatePatientContextSnapshot(db, job.patientId, { logger });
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
