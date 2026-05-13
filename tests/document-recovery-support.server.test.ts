import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  documentProcessingJobs,
  documentRecoveryBatches,
  documentRecoveryPages,
  documents,
  user,
} from "~/lib/database/schema";
import { getRecoveryBatchForSupport } from "~/lib/services/document-recovery-support.server";
import { deletePatientDocument } from "~/lib/services/document-storage.server";
import { createTestContext } from "./utils/test-env";

describe("document recovery support service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(documentRecoveryPages).run();
    await context.db.delete(documentRecoveryBatches).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
  });

  it("returns ordered source pages for support debugging", async () => {
    const seeded = await seedRecoveredDocument(context);

    const result = await getRecoveryBatchForSupport({
      patientId: seeded.patientId,
      documentId: seeded.documentId,
    });

    expect(result?.batch.id).toBe(seeded.batchId);
    expect(result?.pages.map((page) => page.pageNumber)).toEqual([1, 2]);
  });

  it("deletes hidden source page binaries when deleting recovered document", async () => {
    const seeded = await seedRecoveredDocument(context);

    await deletePatientDocument({
      patientId: seeded.patientId,
      documentId: seeded.documentId,
      env: context.env,
    });

    await expect(context.env.R2.head(seeded.pageKeys[0])).resolves.toBeNull();
    await expect(context.env.R2.head(seeded.pageKeys[1])).resolves.toBeNull();
  });
});

async function seedRecoveredDocument(
  context: Awaited<ReturnType<typeof createTestContext>>,
) {
  const patientId = randomUUID();
  const documentId = randomUUID();
  const batchId = randomUUID();
  const jobId = randomUUID();
  const now = new Date();
  const pageKeys: [string, string] = [
    `document-recovery/${patientId}/${batchId}/page-01.jpg`,
    `document-recovery/${patientId}/${batchId}/page-02.jpg`,
  ];
  const manifestKey = `recovered-reports/${patientId}/${batchId}/manifest.json`;

  await context.db.insert(user).values({
    id: patientId,
    name: "Recovery Support Patient",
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

  await context.env.R2.put(manifestKey, JSON.stringify({ pageCount: 2 }));
  for (const [index, storageKey] of pageKeys.entries()) {
    await context.env.R2.put(
      storageKey,
      Buffer.from([0xff, 0xd8, 0xff, index + 1]),
    );
  }

  await context.db.insert(documents).values({
    id: documentId,
    patientId,
    title: "Recovered report",
    documentType: "Recovered report",
    sourceType: "recovered_report",
    storageKey: manifestKey,
    checksum: "a".repeat(64),
    contentType: "application/vnd.polaris.recovered-report",
    sizeBytes: 12,
    language: "en",
    status: "ready",
    priority: "standard",
    version: 1,
    uploadedBy: patientId,
    uploadedAt: now,
    archivedAt: null,
    metadata: JSON.stringify({ recoveryBatchId: batchId, pageCount: 2 }),
    createdAt: now,
    updatedAt: now,
  });

  await context.db.insert(documentProcessingJobs).values({
    id: jobId,
    documentId,
    patientId,
    jobType: "recover_multipage_report",
    status: "completed",
    priority: "standard",
    attempts: 1,
    maxAttempts: 5,
    lastError: null,
    traceId: randomUUID(),
    payload: JSON.stringify({ batchId, pageCount: 2 }),
    queuedAt: now,
    startedAt: now,
    completedAt: now,
    updatedAt: now,
  });

  await context.db.insert(documentRecoveryBatches).values({
    id: batchId,
    patientId,
    recoveredDocumentId: documentId,
    uploadedBy: patientId,
    sourceType: "upload",
    status: "completed",
    pageCount: 2,
    language: "en",
    priority: "standard",
    paymentRecordId: null,
    lastError: null,
    recoveryMetadata: null,
    queuedAt: now,
    startedAt: now,
    completedAt: now,
    createdAt: now,
    updatedAt: now,
  });

  for (const pageNumber of [2, 1]) {
    const storageKey = pageNumber === 1 ? pageKeys[0] : pageKeys[1];
    await context.db.insert(documentRecoveryPages).values({
      id: randomUUID(),
      batchId,
      patientId,
      pageNumber,
      storageKey,
      checksum: `${pageNumber}`.repeat(64).slice(0, 64),
      contentType: "image/jpeg",
      sizeBytes: 4,
      originalFileName: `page-${pageNumber}.jpg`,
      qualityMetadata: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  return { patientId, documentId, batchId, pageKeys };
}
