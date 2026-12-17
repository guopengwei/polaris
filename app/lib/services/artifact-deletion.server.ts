import { and, asc, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  artifactDeletionItems,
  artifactDeletionJobs,
  documentAttachments,
  documentInsights,
  documentProcessingJobs,
  documentRecoveryBatches,
  documentRecoveryPages,
  documentStageCandidates,
  documentStageReceipts,
  documents,
  documentUploadAttempts,
  user,
} from "~/lib/database/schema";
import { inventoryAccountPrefix } from "./report-pdf-ownership.server";

const PROCESSING_STALE_MS = 15 * 60 * 1000;

export type DocumentArtifactReference = {
  artifactType:
    | "stage-checkpoint"
    | "original-upload"
    | "upload-attempt"
    | "extracted-text"
    | "markdown"
    | "recovery-page"
    | "attachment";
  artifactKey: string;
};

export class ArtifactDeletionPendingError extends Error {
  constructor(readonly jobId: string) {
    super("artifact-deletion-pending");
    this.name = "ArtifactDeletionPendingError";
  }
}

export async function collectDocumentArtifactReferences(
  db: DrizzleD1Database<typeof schema>,
  documentId: string,
): Promise<DocumentArtifactReference[]> {
  const [
    documentRows,
    uploadRows,
    insightRows,
    recoveryRows,
    attachmentRows,
    stageRows,
  ] = await Promise.all([
    db
      .select({ artifactKey: documents.storageKey })
      .from(documents)
      .where(eq(documents.id, documentId)),
    db
      .select({ artifactKey: documentUploadAttempts.storageKey })
      .from(documentUploadAttempts)
      .where(eq(documentUploadAttempts.documentId, documentId)),
    db
      .select({
        extractedText: documentInsights.extractedTextStorageKey,
        markdown: documentInsights.markdownStorageKey,
      })
      .from(documentInsights)
      .where(eq(documentInsights.documentId, documentId)),
    db
      .select({ artifactKey: documentRecoveryPages.storageKey })
      .from(documentRecoveryPages)
      .innerJoin(
        documentRecoveryBatches,
        eq(documentRecoveryPages.batchId, documentRecoveryBatches.id),
      )
      .where(eq(documentRecoveryBatches.recoveredDocumentId, documentId)),
    db
      .select({ artifactKey: documentAttachments.storageKey })
      .from(documentAttachments)
      .where(eq(documentAttachments.documentId, documentId)),
    db
      .select({ artifactKey: documentStageReceipts.outputKey })
      .from(documentStageReceipts)
      .innerJoin(
        documentProcessingJobs,
        eq(documentProcessingJobs.id, documentStageReceipts.jobId),
      )
      .where(eq(documentProcessingJobs.documentId, documentId)),
  ]);

  const references: DocumentArtifactReference[] = [];
  const add = (
    artifactType: DocumentArtifactReference["artifactType"],
    artifactKey: string | null,
  ) => {
    if (artifactKey?.trim()) references.push({ artifactType, artifactKey });
  };
  for (const row of documentRows) add("original-upload", row.artifactKey);
  for (const row of uploadRows) add("upload-attempt", row.artifactKey);
  for (const row of insightRows) {
    add("extracted-text", row.extractedText);
    add("markdown", row.markdown);
  }
  for (const row of recoveryRows) add("recovery-page", row.artifactKey);
  for (const row of stageRows) add("stage-checkpoint", row.artifactKey);
  for (const row of attachmentRows) add("attachment", row.artifactKey);

  return Array.from(
    new Map(
      references.map((reference) => [reference.artifactKey, reference]),
    ).values(),
  );
}

export async function prepareDocumentArtifactDeletion(
  db: DrizzleD1Database<typeof schema>,
  documentId: string,
): Promise<string> {
  const references = await collectDocumentArtifactReferences(db, documentId);
  const candidateJobId = crypto.randomUUID();
  const now = new Date();
  await db
    .insert(artifactDeletionJobs)
    .values({
      id: candidateJobId,
      sourceType: "document",
      sourceId: documentId,
      status: "preparing",
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing({
      target: [artifactDeletionJobs.sourceType, artifactDeletionJobs.sourceId],
    });
  const job = await db.query.artifactDeletionJobs.findFirst({
    where: and(
      eq(artifactDeletionJobs.sourceType, "document"),
      eq(artifactDeletionJobs.sourceId, documentId),
    ),
  });
  if (!job) throw new Error("artifact-deletion-job-registration-failed");

  // A manifest row binds eight parameters including the default attempt count.
  for (let offset = 0; offset < references.length; offset += 12) {
    await db
      .insert(artifactDeletionItems)
      .values(
        references.slice(offset, offset + 12).map((reference) => ({
          id: crypto.randomUUID(),
          jobId: job.id,
          artifactType: reference.artifactType,
          artifactKey: reference.artifactKey,
          status: "pending" as const,
          createdAt: now,
          updatedAt: now,
        })),
      )
      .onConflictDoNothing({
        target: [
          artifactDeletionItems.jobId,
          artifactDeletionItems.artifactKey,
        ],
      });
  }
  return job.id;
}

export async function commitDocumentArtifactDeletion(
  db: DrizzleD1Database<typeof schema>,
  input: { jobId: string; documentId: string; patientId: string },
): Promise<void> {
  await db
    .delete(documents)
    .where(
      and(
        eq(documents.id, input.documentId),
        eq(documents.patientId, input.patientId),
      ),
    );
  const documentStillExists = await db.query.documents.findFirst({
    columns: { id: true },
    where: eq(documents.id, input.documentId),
  });
  if (documentStillExists) throw new Error("document-deletion-guard-failed");
  await db
    .update(artifactDeletionJobs)
    .set({ status: "pending", nextAttemptAt: null, updatedAt: new Date() })
    .where(
      and(
        eq(artifactDeletionJobs.id, input.jobId),
        eq(artifactDeletionJobs.status, "preparing"),
      ),
    );
}

/** Candidates survive source deletion until every in-flight R2 write has ended. */
export async function cleanDocumentStageCandidates(
  db: DrizzleD1Database<typeof schema>,
  r2: Pick<R2Bucket, "delete">,
  now = new Date(),
  source?: { sourceType: string; sourceId: string },
) {
  const scope = source
    ? eq(
        source.sourceType === "account"
          ? documentStageCandidates.patientId
          : documentStageCandidates.documentId,
        source.sourceId,
      )
    : undefined;
  const rows = await db
    .select()
    .from(documentStageCandidates)
    .where(and(scope, lte(documentStageCandidates.cleanupAfter, now)))
    .orderBy(asc(documentStageCandidates.cleanupAfter))
    .limit(25);
  for (const row of rows) {
    try {
      await r2.delete(row.outputKey);
      await db
        .delete(documentStageCandidates)
        .where(eq(documentStageCandidates.outputKey, row.outputKey));
    } catch {
      await db
        .update(documentStageCandidates)
        .set({ cleanupAfter: new Date(now.getTime() + 60_000) })
        .where(eq(documentStageCandidates.outputKey, row.outputKey));
    }
  }
  if (!source) return null;
  const [next] = await db
    .select({ at: documentStageCandidates.cleanupAfter })
    .from(documentStageCandidates)
    .where(scope)
    .orderBy(asc(documentStageCandidates.cleanupAfter))
    .limit(1);
  return next?.at ?? null;
}

export async function processArtifactDeletionJob(input: {
  db: DrizzleD1Database<typeof schema>;
  r2: Pick<R2Bucket, "delete" | "list">;
  jobId: string;
  now?: Date;
  notify?: (error: Error, jobId: string) => Promise<void> | void;
}): Promise<"completed" | "pending" | "skipped"> {
  const now = input.now ?? new Date();
  const processingStaleBefore = new Date(now.getTime() - PROCESSING_STALE_MS);
  const job = await input.db.query.artifactDeletionJobs.findFirst({
    where: eq(artifactDeletionJobs.id, input.jobId),
  });
  if (!job || job.status === "completed") return "skipped";
  if (job.sourceType === "account") {
    const source = await input.db.query.user.findFirst({
      columns: { id: true },
      where: eq(user.id, job.sourceId),
    });
    if (source) return "skipped";
  }
  if (job.status === "preparing") {
    const source = await input.db.query.documents.findFirst({
      columns: { id: true },
      where: eq(documents.id, job.sourceId),
    });
    if (source) return "skipped";
    await input.db
      .update(artifactDeletionJobs)
      .set({ status: "pending", updatedAt: now })
      .where(
        and(
          eq(artifactDeletionJobs.id, job.id),
          eq(artifactDeletionJobs.status, "preparing"),
        ),
      );
  }

  const [claimed] = await input.db
    .update(artifactDeletionJobs)
    .set({
      status: "processing",
      attempts: sql`${artifactDeletionJobs.attempts} + 1`,
      updatedAt: now,
    })
    .where(
      and(
        eq(artifactDeletionJobs.id, job.id),
        or(
          inArray(artifactDeletionJobs.status, ["pending", "failed"]),
          and(
            eq(artifactDeletionJobs.status, "processing"),
            lte(artifactDeletionJobs.updatedAt, processingStaleBefore),
          ),
        ),
        or(
          isNull(artifactDeletionJobs.nextAttemptAt),
          lte(artifactDeletionJobs.nextAttemptAt, now),
        ),
      ),
    )
    .returning();
  if (!claimed) return "skipped";

  const nextStageCleanup = await cleanDocumentStageCandidates(
    input.db,
    input.r2,
    now,
    job,
  );
  const failures: Error[] = [];
  let remainingPrefixPages = false;
  try {
    for (const family of ["reports", "documents"] as const) {
      const more = await inventoryAccountPrefix(
        input.db,
        input.r2,
        job,
        now,
        family,
      );
      remainingPrefixPages ||= more;
    }
  } catch {
    failures.push(new Error("report-inventory-incomplete"));
  }
  const items = await input.db.query.artifactDeletionItems.findMany({
    where: and(
      eq(artifactDeletionItems.jobId, job.id),
      inArray(artifactDeletionItems.status, ["pending", "failed"]),
    ),
  });
  for (const item of items) {
    try {
      if (item.artifactType === "stage-checkpoint-prefix") {
        const page = await input.r2.list({
          prefix: item.artifactKey,
          limit: 250,
        });
        if (page.objects.length)
          await input.r2.delete(page.objects.map((object) => object.key));
        if (page.truncated) {
          remainingPrefixPages = true;
          continue;
        }
      } else {
        await input.r2.delete(item.artifactKey);
      }
      await input.db
        .update(artifactDeletionItems)
        .set({
          status: "completed",
          attempts: item.attempts + 1,
          lastError: null,
          completedAt: now,
          updatedAt: now,
        })
        .where(eq(artifactDeletionItems.id, item.id));
    } catch {
      const error = new Error("artifact-delete-failed");
      failures.push(error);
      await input.db
        .update(artifactDeletionItems)
        .set({
          status: "failed",
          attempts: item.attempts + 1,
          lastError: error.message,
          updatedAt: now,
        })
        .where(eq(artifactDeletionItems.id, item.id));
    }
  }

  if (
    job.sourceType === "account" &&
    !remainingPrefixPages &&
    !failures.length
  ) {
    try {
      for (const family of ["documents", "reports"]) {
        const verification = await input.r2.list({
          prefix: `${family}/${job.sourceId}/`,
          limit: 1,
        });
        remainingPrefixPages ||=
          verification.truncated || verification.objects.length > 0;
      }
    } catch {
      failures.push(new Error("original-inventory-incomplete"));
    }
  }
  const stillClaimed = and(
    eq(artifactDeletionJobs.id, job.id),
    eq(artifactDeletionJobs.status, "processing"),
    eq(artifactDeletionJobs.attempts, claimed.attempts),
  );
  if ((nextStageCleanup || remainingPrefixPages) && failures.length === 0) {
    await input.db
      .update(artifactDeletionJobs)
      .set({
        status: "pending",
        nextAttemptAt: nextStageCleanup,
        updatedAt: now,
      })
      .where(stillClaimed);
    return "pending";
  }
  if (failures.length > 0) {
    const error = new Error(
      failures.map((failure) => failure.message).join("; "),
    );
    const delayMinutes = Math.min(24 * 60, 2 ** Math.min(claimed.attempts, 10));
    await input.db
      .update(artifactDeletionJobs)
      .set({
        status: "failed",
        lastError: error.message,
        nextAttemptAt: new Date(now.getTime() + delayMinutes * 60_000),
        updatedAt: now,
      })
      .where(stillClaimed);
    await input.notify?.(error, job.id);
    return "pending";
  }

  const [completed] = await input.db
    .update(artifactDeletionJobs)
    .set({
      status: "completed",
      lastError: null,
      nextAttemptAt: null,
      completedAt: now,
      updatedAt: now,
    })
    .where(stillClaimed)
    .returning({ id: artifactDeletionJobs.id });
  return completed ? "completed" : "pending";
}

export async function listDueArtifactDeletionJobIds(
  db: DrizzleD1Database<typeof schema>,
  now = new Date(),
): Promise<string[]> {
  const processingStaleBefore = new Date(now.getTime() - PROCESSING_STALE_MS);
  const jobs = await db
    .select({ id: artifactDeletionJobs.id })
    .from(artifactDeletionJobs)
    .where(
      or(
        and(
          inArray(artifactDeletionJobs.status, [
            "preparing",
            "pending",
            "failed",
          ]),
          or(
            isNull(artifactDeletionJobs.nextAttemptAt),
            lte(artifactDeletionJobs.nextAttemptAt, now),
          ),
        ),
        and(
          eq(artifactDeletionJobs.status, "processing"),
          lte(artifactDeletionJobs.updatedAt, processingStaleBefore),
        ),
      ),
    );
  return jobs.map((job) => job.id);
}
