import { and, eq, type SQL, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { llmJobs } from "~/lib/database/schema";
import { ANALYSIS_OWNER_DEFINITIONS } from "./owner-terminalizers";
import type { LlmJobWorker } from "./types";

// Checked in the same statement that claims the job; an old queue message
// cannot start work after a patient correction supersedes its owning item.
export const eligibleCaseRefreshExecution = sql`(
  ${llmJobs.refreshItemId} IS NULL OR EXISTS (
    SELECT 1 FROM case_refresh_items i WHERE i.id = ${llmJobs.refreshItemId}
      AND i.status IN ('planned', 'admitted', 'queued', 'running', 'retrying')
      AND (i.canonical_job_id IS NULL OR i.canonical_job_id = ${llmJobs.id})
      AND (COALESCE(${llmJobs.idempotencyKey}, '') NOT GLOB 'case-refresh-item:*'
        OR ${llmJobs.idempotencyKey} = 'case-refresh-item:' || i.id ||
          CASE WHEN i.retry_generation > 1 THEN ':generation:' || i.retry_generation ELSE '' END)
  )
)`;

export async function cancelSupersededPendingJob(
  db: DrizzleD1Database<typeof schema>,
  jobId: string,
  identity?: SQL,
) {
  const [canceled] = await db
    .update(llmJobs)
    .set({
      status: "canceled",
      phase: "superseded",
      lastError: "source_superseded",
      completedAt: new Date(),
      updatedAt: new Date(),
      dispatchPendingAt: null,
    })
    .where(
      and(
        eq(llmJobs.id, jobId),
        identity,
        eq(llmJobs.status, "queued"),
        sql`NOT ${eligibleCaseRefreshExecution}`,
      ),
    )
    .returning();
  const job =
    canceled ??
    (await db.query.llmJobs.findFirst({
      where: and(
        eq(llmJobs.id, jobId),
        identity,
        eq(llmJobs.status, "canceled"),
        eq(llmJobs.lastError, "source_superseded"),
      ),
    }));
  if (job)
    await ANALYSIS_OWNER_DEFINITIONS[job.worker as LlmJobWorker].fail(
      db,
      job,
      "source_superseded",
    );
}
