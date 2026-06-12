import type { getWorkerDb } from "@workers/shared/database";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { documentProcessingJobs, documents } from "~/lib/database/schema";
import {
  DOCUMENT_STATUS_TRANSITIONS,
  type DocumentStatus,
  type DocumentStatusWrite,
} from "~/lib/documents/status-machine";

type WorkerDb = ReturnType<typeof getWorkerDb>;

export async function getLatestDocumentJobId(
  db: WorkerDb,
  documentId: string,
): Promise<string | null> {
  const [latestJob] = await db
    .select({
      id: documentProcessingJobs.id,
    })
    .from(documentProcessingJobs)
    .where(eq(documentProcessingJobs.documentId, documentId))
    .orderBy(desc(documentProcessingJobs.queuedAt), desc(sql`rowid`))
    .limit(1);

  return latestJob?.id ?? null;
}

export async function isLatestJobForDocument(
  db: WorkerDb,
  documentId: string,
  jobId: string,
): Promise<boolean> {
  const latestJobId = await getLatestDocumentJobId(db, documentId);

  return !latestJobId || latestJobId === jobId;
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
          join document_processing_jobs current_job
            on current_job.id = ${input.jobId}
          where newer_job.document_id = ${input.documentId}
            and current_job.document_id = ${input.documentId}
            and (
              newer_job.queued_at > current_job.queued_at
              or (
                newer_job.queued_at = current_job.queued_at
                and newer_job.rowid > current_job.rowid
              )
            )
        )`,
      ),
    )
    .returning({ id: documents.id });

  return updated.length > 0;
}

export async function writeLatestDocumentType(
  db: WorkerDb,
  input: {
    documentId: string;
    jobId: string;
    documentType: string;
    now: Date;
  },
): Promise<boolean> {
  const updated = await db
    .update(documents)
    .set({
      documentType: input.documentType,
      updatedAt: input.now,
    })
    .where(
      and(
        eq(documents.id, input.documentId),
        sql`exists (
          select 1
          from document_processing_jobs current_job
          where current_job.id = ${input.jobId}
            and current_job.document_id = ${input.documentId}
        )`,
        sql`not exists (
          select 1
          from document_processing_jobs newer_job
          join document_processing_jobs current_job
            on current_job.id = ${input.jobId}
          where newer_job.document_id = ${input.documentId}
            and current_job.document_id = ${input.documentId}
            and (
              newer_job.queued_at > current_job.queued_at
              or (
                newer_job.queued_at = current_job.queued_at
                and newer_job.rowid > current_job.rowid
              )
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
