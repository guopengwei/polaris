import type { getWorkerDb } from "@workers/shared/database";
import { finalizeJobPayment } from "@workers/shared/payment";
import { and, eq, gt, gte, isNull, lt, lte, or, sql } from "drizzle-orm";
import { documentProcessingJobs } from "~/lib/database/schema";
import { type DocumentAttempt, documentAttemptFence } from "./attempt";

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

const QUEUE_LEASE_MS = 120_000;
const QUEUE_HEARTBEAT_MS = 30_000;
const LEGACY_CLAIM_MS = 30 * 60_000;
const INTERRUPTED_STAGE = "processing_interrupted";

/** Jobs claimed by the previous Worker have only a start time. */
export function expiredDocumentQueueClaim(now: Date) {
  const jobs = documentProcessingJobs;
  return and(
    eq(jobs.status, "processing"),
    or(
      lte(jobs.queueLeaseExpiresAt, now),
      and(
        isNull(jobs.queueLeaseExpiresAt),
        or(
          isNull(jobs.startedAt),
          lte(jobs.startedAt, new Date(now.getTime() - LEGACY_CLAIM_MS)),
        ),
      ),
    ),
  );
}

export function startDocumentQueueHeartbeat(
  db: WorkerDb,
  owner: DocumentAttempt,
  logger: JobClaimLogger,
) {
  let renewal: Promise<unknown> | undefined;
  const timer = setInterval(() => {
    if (renewal) return;
    const now = new Date();
    renewal = db
      .update(documentProcessingJobs)
      .set({ queueLeaseExpiresAt: new Date(now.getTime() + QUEUE_LEASE_MS) })
      .where(
        and(
          eq(documentProcessingJobs.id, owner.jobId),
          gt(documentProcessingJobs.queueLeaseExpiresAt, now),
          documentAttemptFence(owner, true, "processing"),
        ),
      )
      .run()
      .catch(() => logger.warn("Document queue lease renewal failed"))
      .finally(() => {
        renewal = undefined;
      });
  }, QUEUE_HEARTBEAT_MS);
  return async () => {
    clearInterval(timer);
    await renewal;
  };
}

export async function claimDocumentJobForProcessing(
  db: WorkerDb,
  input: { jobId: string },
  deliveryAttempts: number,
  now: Date,
  logger: JobClaimLogger,
): Promise<DocumentJobClaimResult> {
  const [claimedJob] = await db
    .update(documentProcessingJobs)
    .set({
      status: "processing",
      currentStage: "content_ingestion",
      startedAt: now,
      updatedAt: now,
      queueLeaseExpiresAt: new Date(now.getTime() + QUEUE_LEASE_MS),
      attempts: sql`${documentProcessingJobs.attempts} + 1`,
    })
    .where(
      and(
        eq(documentProcessingJobs.id, input.jobId),
        eq(documentProcessingJobs.executionEngine, "queue"),
        lt(documentProcessingJobs.attempts, documentProcessingJobs.maxAttempts),
        or(
          eq(documentProcessingJobs.status, "queued"),
          expiredDocumentQueueClaim(now),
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
      attempts: documentProcessingJobs.attempts,
      maxAttempts: documentProcessingJobs.maxAttempts,
      startedAt: documentProcessingJobs.startedAt,
      queueLeaseExpiresAt: documentProcessingJobs.queueLeaseExpiresAt,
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

  if (
    existingJob.status === "canceled" ||
    (existingJob.status === "failed" &&
      existingJob.currentStage === INTERRUPTED_STAGE)
  ) {
    await finalizeJobPayment(db, input.jobId, "document_ingestion", false);
    return { claimed: false };
  }

  if (existingJob.status === "processing") {
    const leaseExpiresAt =
      existingJob.queueLeaseExpiresAt ??
      (existingJob.startedAt
        ? new Date(existingJob.startedAt.getTime() + LEGACY_CLAIM_MS)
        : now);
    if (leaseExpiresAt > now) {
      logger.info("Deferring delivery for active document job", {
        currentStage: existingJob.currentStage,
        deliveryAttempts,
      });
      throw new DocumentJobClaimDeferredError(
        existingJob.status,
        leaseExpiresAt,
      );
    }
  }

  if (
    (existingJob.status === "queued" || existingJob.status === "processing") &&
    existingJob.attempts >= existingJob.maxAttempts
  ) {
    // Migration 0100 publishes the failed document and recovery batch with this claim.
    const jobs = documentProcessingJobs;
    const [closed] = await db
      .update(jobs)
      .set({
        status: "failed",
        currentStage: INTERRUPTED_STAGE,
        lastError: "Document processing was interrupted on its final attempt.",
        queueLeaseExpiresAt: null,
        completedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(jobs.id, input.jobId),
          eq(jobs.executionEngine, "queue"),
          eq(jobs.attempts, existingJob.attempts),
          gte(jobs.attempts, jobs.maxAttempts),
          or(eq(jobs.status, "queued"), expiredDocumentQueueClaim(now)),
        ),
      )
      .returning({ id: jobs.id });
    if (closed) {
      logger.warn("Document processing interrupted on its final attempt", {
        attempts: existingJob.attempts,
      });
      await finalizeJobPayment(db, input.jobId, "document_ingestion", false);
    }
    return { claimed: false };
  }

  logger.info("Skipping document job not claimable for this delivery", {
    status: existingJob.status,
    currentStage: existingJob.currentStage,
    deliveryAttempts,
  });
  return { claimed: false };
}
