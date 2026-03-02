import { finalizeJobPayment } from "@workers/shared/payment";
import { and, eq, inArray, lt } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { guidelineJobs, secondOpinionReports } from "~/lib/database/schema";
import { MAX_JOB_LATENCY_MS } from "./retry";

export const STALE_SECOND_OPINION_ERROR =
  "Second opinion job marked as failed by stale-job sweeper";

export async function sweepStaleSecondOpinionJobs(
  db: DrizzleD1Database<typeof schema>,
  options: {
    nowMs?: number;
    maxLatencyMs?: number;
  } = {},
): Promise<{
  sweptJobs: number;
  reportsMarkedFailed: number;
}> {
  const nowMs = options.nowMs ?? Date.now();
  const maxLatencyMs = options.maxLatencyMs ?? MAX_JOB_LATENCY_MS;
  const now = new Date(nowMs);
  const staleThreshold = new Date(nowMs - maxLatencyMs);

  const staleJobs = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.type, "second-opinion"),
        inArray(guidelineJobs.status, ["queued", "processing"]),
        lt(guidelineJobs.queuedAt, staleThreshold),
      ),
    );

  let sweptJobs = 0;
  let reportsMarkedFailed = 0;

  for (const job of staleJobs) {
    const updated = await db
      .update(guidelineJobs)
      .set({
        status: "failed",
        lastError: `${STALE_SECOND_OPINION_ERROR} (exceeded latency window)`,
        nextAttemptAt: null,
        completedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(guidelineJobs.id, job.id),
          inArray(guidelineJobs.status, ["queued", "processing"]),
        ),
      )
      .returning({ id: guidelineJobs.id });

    if (updated.length === 0) {
      continue;
    }
    sweptJobs += 1;

    if (job.guidelineId && job.contextHash && job.questionHash) {
      const updatedReports = await db
        .update(secondOpinionReports)
        .set({
          status: "failed",
          updatedAt: now,
        })
        .where(
          and(
            eq(secondOpinionReports.patientId, job.patientId),
            eq(secondOpinionReports.guidelineId, job.guidelineId),
            eq(secondOpinionReports.contextHash, job.contextHash),
            eq(secondOpinionReports.questionHash, job.questionHash),
            eq(secondOpinionReports.language, job.language),
            inArray(secondOpinionReports.status, ["pending", "failed"]),
          ),
        )
        .returning({ id: secondOpinionReports.id });
      reportsMarkedFailed += updatedReports.length;
    }

    await finalizeJobPayment(db, job.id, "second_opinion", false);
  }

  return { sweptJobs, reportsMarkedFailed };
}
