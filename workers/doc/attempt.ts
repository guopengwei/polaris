import type { getWorkerDb } from "@workers/shared/database";
import { and, eq, sql } from "drizzle-orm";
import { fenceDatabaseWrites } from "~/lib/database/fenced-writes";
import { documentProcessingJobs } from "~/lib/database/schema";
import { writeLatestDocumentStatus } from "./status";

type WorkerDb = ReturnType<typeof getWorkerDb>;
export type DocumentAttempt = {
  jobId: string;
  documentId: string;
  patientId: string;
  workflowGeneration?: number;
  expectedAttempt: number;
  expectedDocumentRevision?: number;
};

export function documentAttemptFence(
  input: DocumentAttempt,
  latest = true,
  status?: (typeof documentProcessingJobs.$inferSelect)["status"],
) {
  return sql`EXISTS (
    SELECT 1 FROM document_processing_jobs owner
    JOIN documents d ON d.id = owner.document_id
    WHERE owner.id = ${input.jobId} AND owner.document_id = ${input.documentId}
      AND owner.patient_id = ${input.patientId} AND d.patient_id = ${input.patientId}
      ${input.expectedDocumentRevision === undefined ? sql`` : sql`AND d.status_version = ${input.expectedDocumentRevision}`}
      ${status ? sql`AND owner.status = ${status}` : sql``}
      ${input.workflowGeneration === undefined ? sql`` : sql`AND owner.execution_engine='workflow' AND owner.execution_generation=${input.workflowGeneration}`}
      AND owner.attempts = ${input.expectedAttempt} AND d.status <> 'archived'
      ${
        latest
          ? sql`AND owner.id = (SELECT newest.id FROM document_processing_jobs newest
        WHERE newest.document_id = d.id ORDER BY newest.queued_at DESC, newest.rowid DESC LIMIT 1)`
          : sql``
      }
  )`;
}

export function scopeDocumentAttempt(
  db: WorkerDb,
  input: DocumentAttempt,
  latest = true,
  status?: (typeof documentProcessingJobs.$inferSelect)["status"],
): WorkerDb {
  return fenceDatabaseWrites(db, documentAttemptFence(input, latest, status));
}

/** Carries the failed owner through queue handling; never retry/refund a successor. */
export class DocumentAttemptFailure extends Error {
  constructor(
    public readonly failure: Error,
    public readonly owner: DocumentAttempt,
  ) {
    super(failure.message, { cause: failure });
    this.name = "DocumentAttemptFailure";
  }
}

export async function markDocumentAttemptFailed(
  db: WorkerDb,
  input: DocumentAttempt,
  failure: Error,
): Promise<boolean> {
  const owned = scopeDocumentAttempt(db, input);
  const now = new Date();
  const changed = await owned
    .update(documentProcessingJobs)
    .set({
      status: "failed",
      queueLeaseExpiresAt: null,
      completedAt: now,
      lastError: failure.message,
      updatedAt: now,
    })
    .where(
      and(
        eq(documentProcessingJobs.id, input.jobId),
        eq(documentProcessingJobs.status, "processing"),
      ),
    )
    .returning({ id: documentProcessingJobs.id });
  if (!changed.length) return false;
  const statusChanged = await writeLatestDocumentStatus(owned, {
    ...input,
    status: "failed",
    now,
  });
  if (statusChanged && input.expectedDocumentRevision !== undefined)
    input.expectedDocumentRevision += 1;
  return true;
}
