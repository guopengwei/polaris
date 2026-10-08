import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  documentAuditEntries,
  documentProcessingJobs,
  documents,
  user,
} from "~/lib/database/schema";
import type {
  DocumentActionError as DocumentActionErrorType,
  DocumentQueueEnv,
} from "~/lib/services/document-actions.server";

import { createTestContext } from "./utils/test-env";

describe("document actions", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let updateDocumentPriority: typeof import("~/lib/services/document-actions.server").updateDocumentPriority;
  let enqueueDocumentRetry: typeof import("~/lib/services/document-actions.server").enqueueDocumentRetry;
  let DocumentActionError: typeof DocumentActionErrorType;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/document-actions.server");
    updateDocumentPriority = module.updateDocumentPriority;
    enqueueDocumentRetry = module.enqueueDocumentRetry;
    DocumentActionError = module.DocumentActionError;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    const { db } = context;
    await db.delete(documentAuditEntries).run();
    await db.delete(documentProcessingJobs).run();
    await db.delete(documents).run();
  });

  async function seedDocument({
    priority = "standard",
    status = "pending",
  }: {
    priority?: "standard" | "high";
    status?: (typeof documents.$inferSelect)["status"];
  } = {}) {
    const { db } = context;
    const patientId = randomUUID();
    const documentId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      name: "Patient",
      email: `${patientId}@example.com`,
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(documents).values({
      id: documentId,
      patientId,
      title: "MRI report",
      documentType: "report",
      sourceType: "upload",
      storageKey: `docs/${documentId}.pdf`,
      checksum: randomUUID().replace(/-/g, ""),
      contentType: "application/pdf",
      sizeBytes: 1024,
      language: "en",
      status,
      priority,
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      archivedAt: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    return { documentId, patientId, now };
  }

  it("updates document priority and propagates to queued jobs", async () => {
    const { db } = context;
    const { documentId, patientId, now } = await seedDocument({
      priority: "standard",
      status: "ready",
    });

    const jobId = randomUUID();
    await db.insert(documentProcessingJobs).values({
      id: jobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "queued",
      priority: "standard",
      attempts: 0,
      maxAttempts: 5,
      lastError: null,
      traceId: randomUUID(),
      payload: JSON.stringify({
        checksum: "abc",
        contentType: "application/pdf",
      }),
      queuedAt: now,
      updatedAt: now,
      startedAt: null,
      completedAt: null,
    });

    await updateDocumentPriority(patientId, documentId, "high", patientId);

    const updatedDocument = await db.query.documents.findFirst({
      where: eq(documents.id, documentId),
    });
    const updatedJob = await db.query.documentProcessingJobs.findFirst({
      where: eq(documentProcessingJobs.id, jobId),
    });
    const auditEntries = await db
      .select()
      .from(documentAuditEntries)
      .where(eq(documentAuditEntries.documentId, documentId));

    expect(updatedDocument?.priority).toBe("high");
    expect(updatedJob?.priority).toBe("high");
    expect(auditEntries).toHaveLength(1);
    expect(auditEntries[0]?.action).toBe("priority_update");
  });

  it("throws when setting the same priority", async () => {
    const { documentId, patientId } = await seedDocument({
      priority: "standard",
    });

    await expect(
      updateDocumentPriority(patientId, documentId, "standard", patientId),
    ).rejects.toBeInstanceOf(DocumentActionError);
  });

  it("enqueues manual retry and creates audit trail entry", async () => {
    const { db, queues } = context;
    const { documentId, patientId } = await seedDocument({
      status: "failed",
      priority: "high",
    });

    await enqueueDocumentRetry({
      patientId,
      documentId,
      actorId: patientId,
      env: context.env as DocumentQueueEnv,
    });

    const jobs = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.documentId, documentId));
    const statuses = jobs.map((job) => job.status);
    const doc = await db.query.documents.findFirst({
      where: eq(documents.id, documentId),
    });
    const auditEntries = await db
      .select()
      .from(documentAuditEntries)
      .where(eq(documentAuditEntries.documentId, documentId));
    const queueMessages = queues.document.drain();

    expect(jobs).toHaveLength(1);
    expect(statuses).toEqual(["queued"]);
    expect(doc?.status).toBe("pending");
    expect(doc?.statusVersion).toBe(1);
    expect(auditEntries.at(0)?.action).toBe("manual_retry_queued");
    expect(queueMessages).toHaveLength(1);
    expect((queueMessages[0] as { documentId: string }).documentId).toBe(
      documentId,
    );
    expect((queueMessages[0] as { priority: string }).priority).toBe("high");
    expect((queueMessages[0] as { language: string }).language).toBe("en");
  });

  it("reprocesses documents in a new language and persists the override", async () => {
    const { db, queues } = context;
    const { documentId, patientId } = await seedDocument({
      status: "failed",
      priority: "standard",
    });

    await enqueueDocumentRetry({
      patientId,
      documentId,
      actorId: patientId,
      env: context.env as DocumentQueueEnv,
      languageOverride: "fr",
    });

    const updatedDocument = await db.query.documents.findFirst({
      where: eq(documents.id, documentId),
    });
    const auditEntries = await db
      .select()
      .from(documentAuditEntries)
      .where(eq(documentAuditEntries.documentId, documentId));
    const queueMessages = queues.document.drain();

    expect(updatedDocument?.language).toBe("fr");
    expect(updatedDocument?.status).toBe("pending");
    expect(updatedDocument?.statusVersion).toBe(1);
    expect(auditEntries.at(0)?.notes).toContain("language: fr");
    expect(queueMessages).toHaveLength(1);
    expect((queueMessages[0] as { language: string }).language).toBe("fr");
  });

  it("throws a descriptive error when the document queue is missing", async () => {
    const { documentId, patientId } = await seedDocument();

    await expect(
      enqueueDocumentRetry({
        patientId,
        documentId,
        actorId: patientId,
        env: {} as DocumentQueueEnv,
      }),
    ).rejects.toBeInstanceOf(DocumentActionError);
  });
});
