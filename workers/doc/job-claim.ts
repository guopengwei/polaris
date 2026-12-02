import type { getWorkerDb } from "@workers/shared/database";
import { finalizeJobPayment } from "@workers/shared/payment";
import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { documentProcessingJobs } from "~/lib/database/schema";

type WorkerDb = ReturnType<typeof getWorkerDb>;

type JobClaimLogger = {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
};

export type DocumentJobClaimResult =
  | { claimed: true; attempts: number }
  | { claimed: false };

export class DocumentJobClaimDeferredError extends Error {
  constructor(
    public readonly currentStatus: string,
    public readonly leaseExpiresAt: Date,
  ) {
    super(`Document job is ${currentStatus}; retry delivery later`);
    this.name = "DocumentJobClaimDeferredError";
  }
}

const DOCUMENT_PROCESSING_CLAIM_STALE_MS = 30 * 60_000;

export async function claimDocumentJobForProcessing(
  db: WorkerDb,
  input: { jobId: string },
  deliveryAttempts: number,
  now: Date,
  logger: JobClaimLogger,
): Promise<DocumentJobClaimResult> {
  const staleProcessingCutoff = new Date(
    now.getTime() - DOCUMENT_PROCESSING_CLAIM_STALE_MS,
  );
  const [claimedJob] = await db
    .update(documentProcessingJobs)
    .set({
      status: "processing",
      currentStage: "content_ingestion",
      startedAt: now,
      updatedAt: now,
      attempts: sql`${documentProcessingJobs.attempts} + 1`,
    })
    .where(
      and(
        eq(documentProcessingJobs.id, input.jobId),
        eq(documentProcessingJobs.executionEngine, "queue"),
        or(
          eq(documentProcessingJobs.status, "queued"),
          and(
            eq(documentProcessingJobs.status, "processing"),
            or(
              isNull(documentProcessingJobs.startedAt),
              lt(documentProcessingJobs.startedAt, staleProcessingCutoff),
            ),
          ),
        ),
      ),
    )
    .returning({ attempts: documentProcessingJobs.attempts });

  if (claimedJob) {
    return { claimed: true, attempts: claimedJob.attempts };
  }

  const [existingJob] = await db
    .select({
      engine: documentProcessingJobs.executionEngine,
      status: documentProcessingJobs.status,
      currentStage: documentProcessingJobs.currentStage,
      startedAt: documentProcessingJobs.startedAt,
    })
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.id, input.jobId))
    .limit(1);

  if (!existingJob) {
    logger.warn("Skipping missing document job");
    return { claimed: false };
  }

  if (existingJob.engine !== "queue") return { claimed: false };
  if (existingJob.status === "completed") {
    const superseded = existingJob.currentStage === "superseded";
    await finalizeJobPayment(
      db,
      input.jobId,
      "document_ingestion",
      !superseded,
    );
    logger.info("Skipping already-completed document job", {
      currentStage: existingJob.currentStage,
      superseded,
    });
    return { claimed: false };
  }

  if (existingJob.status === "needs_manual_review") {
    await finalizeJobPayment(db, input.jobId, "document_ingestion", true);
    logger.info("Skipping document job already marked for manual review");
    return { claimed: false };
  }

  if (existingJob.status === "canceled") {
    await finalizeJobPayment(db, input.jobId, "document_ingestion", false);
    logger.info("Skipping canceled document job");
    return { claimed: false };
  }

  if (existingJob.status === "processing") {
    const leaseExpiresAt = new Date(
      (existingJob.startedAt?.getTime() ?? now.getTime()) +
        DOCUMENT_PROCESSING_CLAIM_STALE_MS,
    );
    logger.info("Deferring delivery for active document job", {
      currentStage: existingJob.currentStage,
      deliveryAttempts,
    });
    throw new DocumentJobClaimDeferredError(existingJob.status, leaseExpiresAt);
  }

  logger.info("Skipping document job not claimable for this delivery", {
    status: existingJob.status,
    currentStage: existingJob.currentStage,
    deliveryAttempts,
  });
  return { claimed: false };
}
