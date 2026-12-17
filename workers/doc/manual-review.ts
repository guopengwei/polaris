import type { Env } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import type { DocumentQueueMessage } from "@workers/shared/queues";
import { and, eq } from "drizzle-orm";

import { getActiveReleaseSet } from "~/lib/case-refresh/release";
import {
  clinicalReviewTasks,
  documentProcessingJobs,
  releaseContracts,
} from "~/lib/database/schema";
import { type DocumentAttempt, scopeDocumentAttempt } from "./attempt";
import { getLatestDocumentJobId, writeLatestDocumentStatus } from "./status";

export async function markJobNeedsManualReview(
  env: Env,
  message: DocumentQueueMessage,
  reason: string,
  owner: DocumentAttempt,
  markSuperseded: (
    message: DocumentQueueMessage,
    newerJobId: string,
  ) => Promise<void>,
): Promise<boolean> {
  let db = scopeDocumentAttempt(getWorkerDb(env), owner, true, "processing");
  const now = new Date();
  const statusUpdated =
    owner.workflowGeneration !== undefined ||
    (await writeLatestDocumentStatus(db, {
      documentId: message.documentId,
      jobId: message.jobId,
      status: "manual_review",
      expectedAttempt: owner.expectedAttempt,
      now,
    }));
  if (!statusUpdated) {
    const latestJobId =
      (await getLatestDocumentJobId(db, message.documentId)) ?? "unknown";
    if (latestJobId !== message.jobId)
      await markSuperseded(message, latestJobId);
    return false;
  }
  if (!owner.workflowGeneration && owner.expectedDocumentRevision !== undefined)
    owner.expectedDocumentRevision += 1;
  db = scopeDocumentAttempt(getWorkerDb(env), owner);
  const changed = await db
    .update(documentProcessingJobs)
    .set({
      status: "needs_manual_review",
      queueLeaseExpiresAt: null,
      lastError: reason,
      completedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(documentProcessingJobs.id, message.jobId),
        eq(documentProcessingJobs.status, "processing"),
      ),
    )
    .returning({ id: documentProcessingJobs.id });
  if (!changed.length) return false;
  if (owner.workflowGeneration && owner.expectedDocumentRevision !== undefined)
    owner.expectedDocumentRevision++;
  db = scopeDocumentAttempt(getWorkerDb(env), owner);

  return ensureDocumentReviewTask(db, message, reason, now);
}

export async function ensureDocumentReviewTask(
  db: ReturnType<typeof getWorkerDb>,
  message: Pick<DocumentQueueMessage, "patientId" | "documentId" | "jobId">,
  reason: string,
  now: Date,
) {
  const activeRelease = await getActiveReleaseSet(db);
  if (!activeRelease) return true;
  const policy = await db.query.releaseContracts.findFirst({
    columns: { policyVersion: true },
    where: eq(releaseContracts.releaseSetId, activeRelease.release.id),
  });
  if (!policy) return true;
  await db
    .insert(clinicalReviewTasks)
    .values({
      id: crypto.randomUUID(),
      patientId: message.patientId,
      kind: "document_review",
      sourceDocumentId: message.documentId,
      reasonCode: reason,
      status: "open",
      inputFingerprint: message.jobId,
      policyVersion: policy.policyVersion,
      evidenceReferences: JSON.stringify([message.documentId]),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
  return true;
}
