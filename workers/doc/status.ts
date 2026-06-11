import type { getWorkerDb } from "@workers/shared/database";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { documentProcessingJobs, documents } from "~/lib/database/schema";
import {
  DOCUMENT_STATUS_TRANSITIONS,
  type DocumentStatus,
  type DocumentStatusWrite,
} from "~/lib/documents/status-machine";

type WorkerDb = ReturnType<typeof getWorkerDb>;

export async function isLatestJobForDocument(
  db: WorkerDb,
  documentId: string,
  jobId: string,
): Promise<boolean> {
  const [latestJob] = await db
    .select({
      id: documentProcessingJobs.id,
      queuedAt: documentProcessingJobs.queuedAt,
    })
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.documentId, documentId))
    .orderBy(desc(documentProcessingJobs.queuedAt))
    .limit(1);

  return !latestJob?.id || latestJob.id === jobId;
}

export async function writeLatestDocumentStatus(
  db: WorkerDb,
  input: DocumentStatusWrite,
): Promise<boolean> {
  const legalCurrentStatuses = getLegalCurrentStatuses(input.status);
  if (legalCurrentStatuses.length === 0) {
    return false;
  }

  const updated = await db
    .update(documents)
    .set({
      status: input.status,
      statusVersion: sql`${documents.statusVersion} + 1`,
      updatedAt: input.now,
    })
    .where(
      and(
        eq(documents.id, input.documentId),
        inArray(documents.status, legalCurrentStatuses),
        sql`exists (
          select 1
          from document_processing_jobs current_job
          where current_job.id = ${input.jobId}
            and current_job.document_id = ${input.documentId}
        )`,
        sql`not exists (
          select 1
          from document_processing_jobs newer_job
          where newer_job.document_id = ${input.documentId}
            and newer_job.queued_at > (
              select current_job.queued_at
              from document_processing_jobs current_job
              where current_job.id = ${input.jobId}
            )
        )`,
      ),
    )
    .returning({ id: documents.id });

  return updated.length > 0;
}

function getLegalCurrentStatuses(
  targetStatus: DocumentStatus,
): DocumentStatus[] {
  return Object.entries(DOCUMENT_STATUS_TRANSITIONS).flatMap(
    ([from, transitions]) =>
      (transitions as readonly DocumentStatus[]).includes(targetStatus)
        ? [from as DocumentStatus]
        : [],
  );
}
