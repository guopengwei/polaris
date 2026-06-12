import { File as NodeFile } from "node:buffer";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  documentProcessingJobs,
  documentRecoveryBatches,
  documentRecoveryPages,
  documents,
  jobPaymentRecords,
  user,
} from "~/lib/database/schema";
import {
  DocumentRecoveryUploadError,
  uploadRecoveredReport,
} from "~/lib/services/document-recovery.server";
import { createTestContext } from "./utils/test-env";

describe("document recovery upload service", () => {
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
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(documentRecoveryPages).run();
    await context.db.delete(documentRecoveryBatches).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
    context.queues.document.drain();
  });

  it("creates one visible recovered document and hidden ordered pages", async () => {
    const patientId = await seedPatient(context.db);
    const pages = [
      createJpegFile("page-1.jpg", "one"),
      createJpegFile("page-2.jpg", "two"),
      createJpegFile("page-3.jpg", "three"),
    ];

    const result = await uploadRecoveredReport({
      patientId,
      actorId: patientId,
      env: context.env,
      pages,
      title: "Recovered pathology report",
      language: "en",
      uiLanguage: "en",
    });

    const document = await context.db.query.documents.findFirst({
      where: eq(documents.id, result.documentId),
    });
    expect(document?.sourceType).toBe("recovered_report");
    expect(document?.status).toBe("pending");
    expect(JSON.parse(document?.metadata ?? "{}")).toMatchObject({
      schemaVersion: 1,
      recoveryBatchId: result.batchId,
      pageCount: 3,
    });

    const batch = await context.db.query.documentRecoveryBatches.findFirst({
      where: eq(documentRecoveryBatches.id, result.batchId),
    });
    expect(batch?.recoveredDocumentId).toBe(result.documentId);
    expect(batch?.pageCount).toBe(3);

    const pageRows = await context.db
      .select()
      .from(documentRecoveryPages)
      .where(eq(documentRecoveryPages.batchId, result.batchId));
    expect(pageRows.map((page) => page.pageNumber)).toEqual([1, 2, 3]);

    const [queued] = context.queues.document.drain() as Array<{
      type: string;
      batchId: string;
      recoveredDocumentId: string;
      pageCount: number;
    }>;
    expect(queued).toMatchObject({
      type: "multipage_recovery",
      batchId: result.batchId,
      recoveredDocumentId: result.documentId,
      pageCount: 3,
    });
  });

  it("rejects more than 15 pages before charging", async () => {
    const patientId = await seedPatient(context.db);
    const pages = Array.from({ length: 16 }, (_, index) =>
      createJpegFile(`page-${index + 1}.jpg`, `payload-${index + 1}`),
    );

    await expect(
      uploadRecoveredReport({
        patientId,
        actorId: patientId,
        env: context.env,
        pages,
      }),
    ).rejects.toBeInstanceOf(DocumentRecoveryUploadError);

    const paymentRows = await context.db.select().from(jobPaymentRecords);
    expect(paymentRows).toHaveLength(0);
  });

  it("rejects duplicate pages before charging", async () => {
    const patientId = await seedPatient(context.db);
    const first = createJpegFile("page-1.jpg", "same");
    const duplicate = createJpegFile("page-2.jpg", "same");

    await expect(
      uploadRecoveredReport({
        patientId,
        actorId: patientId,
        env: context.env,
        pages: [first, duplicate],
      }),
    ).rejects.toBeInstanceOf(DocumentRecoveryUploadError);

    const paymentRows = await context.db.select().from(jobPaymentRecords);
    expect(paymentRows).toHaveLength(0);
  });
});

async function seedPatient(
  db: Awaited<ReturnType<typeof createTestContext>>["db"],
) {
  const now = new Date();
  const id = randomUUID();
  await db.insert(user).values({
    id,
    name: "Recovery Patient",
    email: `${id}@example.com`,
    emailVerified: true,
    image: null,
    role: "patient",
    banned: false,
    banReason: null,
    banExpires: null,
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

function createJpegFile(name: string, payload: string) {
  const bytes = new Uint8Array([
    0xff,
    0xd8,
    0xff,
    ...new TextEncoder().encode(payload),
  ]);
  return new NodeFile([bytes], name, { type: "image/jpeg" }) as unknown as File;
}
