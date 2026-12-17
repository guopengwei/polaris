import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  artifactDeletionItems,
  artifactDeletionJobs,
  documentAttachments,
  documentInsights,
  documentProcessingJobs,
  documentRecoveryBatches,
  documentRecoveryPages,
  documents,
  documentUploadAttempts,
} from "~/lib/database/schema";
import {
  collectDocumentArtifactReferences,
  commitDocumentArtifactDeletion,
  prepareDocumentArtifactDeletion,
  processArtifactDeletionJob,
} from "~/lib/services/artifact-deletion.server";
import { createTestContext } from "./utils/test-env";

describe("durable document artifact deletion", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let documentId: string;
  let patientId: string;

  beforeEach(async () => {
    context = await createTestContext();
    const [document] = await context.db.select().from(documents).limit(1);
    if (!document) throw new Error("seed document missing");
    documentId = document.id;
    patientId = document.patientId;
    const now = new Date("2026-08-24T12:00:00.000Z");
    await context.db.insert(documentProcessingJobs).values({
      id: "delete-job-source",
      documentId,
      patientId,
      jobType: "extract",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId: "delete-job-source",
      documentId,
      patientId,
      extractedTextStorageKey: "artifacts/extracted.txt",
      markdownStorageKey: "artifacts/insight.md",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentUploadAttempts).values({
      id: "delete-upload-attempt",
      patientId,
      actorId: patientId,
      idempotencyKey: "delete-test",
      documentId,
      storageKey: "artifacts/upload-attempt.pdf",
      status: "recovered",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentRecoveryBatches).values({
      id: "delete-recovery-batch",
      patientId,
      recoveredDocumentId: documentId,
      sourceType: "upload",
      status: "completed",
      pageCount: 1,
      language: "en",
      priority: "standard",
      queuedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentRecoveryPages).values({
      id: "delete-recovery-page",
      batchId: "delete-recovery-batch",
      patientId,
      pageNumber: 1,
      storageKey: "artifacts/recovery-page.png",
      checksum: "checksum",
      contentType: "image/png",
      sizeBytes: 10,
      originalFileName: "page.png",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentAttachments).values({
      id: "delete-attachment",
      documentId,
      patientId,
      uploadedBy: patientId,
      fileName: "attachment.txt",
      fileSize: 10,
      mimeType: "text/plain",
      storageKey: "artifacts/attachment.txt",
      createdAt: now,
    });
  });

  afterEach(() => context.dispose());

  it("collects all document-owned artifact families before D1 deletion", async () => {
    const references = await collectDocumentArtifactReferences(
      context.db,
      documentId,
    );
    expect(
      new Set(references.map((reference) => reference.artifactType)),
    ).toEqual(
      new Set([
        "original-upload",
        "upload-attempt",
        "extracted-text",
        "markdown",
        "recovery-page",
        "attachment",
      ]),
    );
  });

  it("never processes preparing work while the document exists", async () => {
    const jobId = await prepareDocumentArtifactDeletion(context.db, documentId);
    const deleteObject = vi.fn();
    expect(
      await processArtifactDeletionJob({
        db: context.db,
        r2: { list: context.env.R2.list, delete: deleteObject },
        jobId,
      }),
    ).toBe("skipped");
    expect(deleteObject).not.toHaveBeenCalled();
  });

  it("repairs a crash between job and item registration", async () => {
    await prepareDocumentArtifactDeletion(context.db, documentId);
    const existing = await context.db.query.artifactDeletionJobs.findFirst({
      where: eq(artifactDeletionJobs.sourceId, documentId),
    });
    if (!existing) throw new Error("preparing deletion job missing");
    await context.db
      .delete(artifactDeletionItems)
      .where(eq(artifactDeletionItems.jobId, existing.id));

    expect(await prepareDocumentArtifactDeletion(context.db, documentId)).toBe(
      existing.id,
    );
    const repairedItems = await context.db
      .select()
      .from(artifactDeletionItems)
      .where(eq(artifactDeletionItems.jobId, existing.id));
    expect(new Set(repairedItems.map((item) => item.artifactType))).toEqual(
      new Set([
        "original-upload",
        "upload-attempt",
        "extracted-text",
        "markdown",
        "recovery-page",
        "attachment",
      ]),
    );
  });

  it("recovers a crash after document deletion but before pending", async () => {
    const jobId = await prepareDocumentArtifactDeletion(context.db, documentId);
    await context.db.delete(documents).where(eq(documents.id, documentId));
    expect(
      await processArtifactDeletionJob({
        db: context.db,
        r2: { list: context.env.R2.list, delete: vi.fn() },
        jobId,
      }),
    ).toBe("completed");
  });

  it("reclaims a stale processing job after a worker crash", async () => {
    const jobId = await prepareDocumentArtifactDeletion(context.db, documentId);
    await context.db.delete(documents).where(eq(documents.id, documentId));
    await context.db
      .update(artifactDeletionJobs)
      .set({
        status: "processing",
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      })
      .where(eq(artifactDeletionJobs.id, jobId));
    expect(
      await processArtifactDeletionJob({
        db: context.db,
        r2: { list: context.env.R2.list, delete: vi.fn() },
        jobId,
        now: new Date("2026-01-02T00:00:00.000Z"),
      }),
    ).toBe("completed");
  });

  it("retains failed keys and completes them idempotently on cleanup retry", async () => {
    const jobId = await prepareDocumentArtifactDeletion(context.db, documentId);
    await commitDocumentArtifactDeletion(context.db, {
      jobId,
      documentId,
      patientId,
    });
    const failingDelete = vi.fn(async (key: string) => {
      throw new Error(`injected R2 failure: ${key}`);
    });
    expect(
      await processArtifactDeletionJob({
        db: context.db,
        r2: { list: context.env.R2.list, delete: failingDelete },
        jobId,
      }),
    ).toBe("pending");
    const failedItems = await context.db
      .select()
      .from(artifactDeletionItems)
      .where(eq(artifactDeletionItems.status, "failed"));
    expect(new Set(failedItems.map((item) => item.artifactType))).toEqual(
      new Set([
        "original-upload",
        "upload-attempt",
        "extracted-text",
        "markdown",
        "recovery-page",
        "attachment",
      ]),
    );
    expect(await context.db.query.documents.findFirst()).toBeUndefined();

    expect(
      await processArtifactDeletionJob({
        db: context.db,
        r2: { list: context.env.R2.list, delete: vi.fn() },
        jobId,
        now: new Date("2030-01-01T00:00:00.000Z"),
      }),
    ).toBe("completed");
    const job = await context.db.query.artifactDeletionJobs.findFirst({
      where: eq(artifactDeletionJobs.id, jobId),
    });
    expect(job?.status).toBe("completed");
  });
});
