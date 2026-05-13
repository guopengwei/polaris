import { randomUUID } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  documentRecoveryBatches,
  documents,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

describe("patient dashboard recovered report summaries", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let getPatientDocuments: typeof import("~/lib/services/patient-dashboard.server").getPatientDocuments;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/patient-dashboard.server");
    getPatientDocuments = module.getPatientDocuments;
  });

  beforeEach(async () => {
    await context.db.delete(documentRecoveryBatches).run();
    await context.db.delete(documents).run();
  });

  it("includes recovered report source and page count", async () => {
    const patientId = randomUUID();
    const documentId = randomUUID();
    const batchId = randomUUID();
    const now = new Date();

    await context.db.insert(user).values({
      id: patientId,
      name: "Recovered Report Patient",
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
      title: "Recovered pathology report",
      documentType: "Pathology report",
      sourceType: "recovered_report",
      storageKey: `recovered-reports/${patientId}/${batchId}/manifest.json`,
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

    const summaries = await getPatientDocuments(patientId);

    expect(summaries).toHaveLength(1);
    expect(summaries[0]?.sourceType).toBe("recovered_report");
    expect(summaries[0]?.pageCount).toBe(2);
  });
});
