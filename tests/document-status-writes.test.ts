import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { documentProcessingJobs, documents, user } from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

describe("document status writes", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let writeLatestDocumentStatus: typeof import("@workers/doc/status").writeLatestDocumentStatus;
  let isLatestJobForDocument: typeof import("@workers/doc/status").isLatestJobForDocument;
  let getLatestDocumentJobId: typeof import("@workers/doc/status").getLatestDocumentJobId;

  beforeAll(async () => {
    context = await createTestContext();
    ({
      getLatestDocumentJobId,
      isLatestJobForDocument,
      writeLatestDocumentStatus,
    } = await import("@workers/doc/status"));
  });

  afterAll(() => {
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
    await context.db.delete(user).run();
  });

  it("updates only when the job is latest and increments status version", async () => {
    const { db } = context;
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const now = new Date("2026-06-11T12:00:00.000Z");

    await seedDocumentJob({
      patientId,
      documentId,
      jobId,
      queuedAt: now,
    });

    const updated = await writeLatestDocumentStatus(db, {
      documentId,
      jobId,
      status: "processing",
      now,
    });

    expect(updated).toBe(true);

    const [document] = await db
      .select({
        status: documents.status,
        statusVersion: documents.statusVersion,
      })
      .from(documents)
      .where(eq(documents.id, documentId));

    expect(document).toEqual({
      status: "processing",
      statusVersion: 1,
    });
  });

  it("does not let an older job write after a newer job exists", async () => {
    const { db } = context;
    const patientId = randomUUID();
    const documentId = randomUUID();
    const olderJobId = randomUUID();
    const newerJobId = randomUUID();
    const now = new Date("2026-06-11T12:00:00.000Z");

    await seedDocumentJob({
      patientId,
      documentId,
      jobId: olderJobId,
      queuedAt: now,
    });
    await db.insert(documentProcessingJobs).values({
      id: newerJobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "queued",
      priority: "standard",
      attempts: 0,
      maxAttempts: 5,
      lastError: null,
      traceId: randomUUID(),
      payload: null,
      queuedAt: new Date(now.getTime() + 1_000),
      startedAt: null,
      completedAt: null,
      updatedAt: now,
    });

    const updated = await writeLatestDocumentStatus(db, {
      documentId,
      jobId: olderJobId,
      status: "ready",
      now,
    });

    expect(updated).toBe(false);

    const [document] = await db
      .select({
        status: documents.status,
        statusVersion: documents.statusVersion,
      })
      .from(documents)
      .where(eq(documents.id, documentId));

    expect(document).toEqual({
      status: "pending",
      statusVersion: 0,
    });
  });

  it("uses insertion order as a deterministic latest tie-breaker", async () => {
    const { db } = context;
    const patientId = randomUUID();
    const documentId = randomUUID();
    const olderJobId = randomUUID();
    const newerJobId = randomUUID();
    const now = new Date("2026-06-11T12:00:00.000Z");

    await seedDocumentJob({
      patientId,
      documentId,
      jobId: olderJobId,
      queuedAt: now,
    });
    await db
      .update(documents)
      .set({ status: "processing", statusVersion: 1, updatedAt: now })
      .where(eq(documents.id, documentId));
    await db.insert(documentProcessingJobs).values({
      id: newerJobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "queued",
      priority: "standard",
      attempts: 0,
      maxAttempts: 5,
      lastError: null,
      traceId: randomUUID(),
      payload: null,
      queuedAt: now,
      startedAt: null,
      completedAt: null,
      updatedAt: now,
    });

    await expect(
      isLatestJobForDocument(db, documentId, olderJobId),
    ).resolves.toBe(false);
    await expect(
      isLatestJobForDocument(db, documentId, newerJobId),
    ).resolves.toBe(true);
    await expect(getLatestDocumentJobId(db, documentId)).resolves.toBe(
      newerJobId,
    );

    const staleWrite = await writeLatestDocumentStatus(db, {
      documentId,
      jobId: olderJobId,
      status: "ready",
      now,
    });

    expect(staleWrite).toBe(false);

    const [afterStaleWrite] = await db
      .select({
        status: documents.status,
        statusVersion: documents.statusVersion,
      })
      .from(documents)
      .where(eq(documents.id, documentId));

    expect(afterStaleWrite).toEqual({
      status: "processing",
      statusVersion: 1,
    });

    const latestWrite = await writeLatestDocumentStatus(db, {
      documentId,
      jobId: newerJobId,
      status: "ready",
      now,
    });

    expect(latestWrite).toBe(true);
  });

  async function seedDocumentJob({
    patientId,
    documentId,
    jobId,
    queuedAt,
  }: {
    patientId: string;
    documentId: string;
    jobId: string;
    queuedAt: Date;
  }) {
    const now = new Date("2026-06-11T12:00:00.000Z");
    await context.db.insert(user).values({
      id: patientId,
      name: "Test Patient",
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
    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      title: "Test document",
      documentType: "application/pdf",
      sourceType: "upload",
      storageKey: `docs/${documentId}.pdf`,
      checksum: randomUUID().replaceAll("-", ""),
      contentType: "application/pdf",
      sizeBytes: 128,
      language: "en",
      status: "pending",
      priority: "standard",
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      archivedAt: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentProcessingJobs).values({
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
      payload: null,
      queuedAt,
      startedAt: null,
      completedAt: null,
      updatedAt: now,
    });
  }
});
