import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  documentAuditEntries,
  documentProcessingJobs,
  documents,
  user,
} from "~/lib/database/schema";
import type * as DocumentStorageModule from "~/lib/services/document-storage.server";

import { createTestContext } from "./utils/test-env";

describe("document storage service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let uploadPatientDocument: typeof DocumentStorageModule.uploadPatientDocument;
  let updatePatientDocumentMetadata: typeof DocumentStorageModule.updatePatientDocumentMetadata;
  let deletePatientDocument: typeof DocumentStorageModule.deletePatientDocument;
  let DocumentStorageError: typeof DocumentStorageModule.DocumentStorageError;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/document-storage.server");
    uploadPatientDocument = module.uploadPatientDocument;
    updatePatientDocumentMetadata = module.updatePatientDocumentMetadata;
    deletePatientDocument = module.deletePatientDocument;
    DocumentStorageError = module.DocumentStorageError;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    const { db, queues } = context;
    await db.delete(documentAuditEntries).run();
    await db.delete(documentProcessingJobs).run();
    await db.delete(documents).run();
    queues.document.drain();
  });

  it("uploads document, stores binary, and enqueues processing job", async () => {
    const { env, db, queues } = context;
    const patientId = await seedPatient();
    const file = createPdfFile("scan.pdf");

    const result = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file,
      title: "MRI report",
    });

    expect(result.documentId).toBeDefined();
    const storedDocument = await db.query.documents.findFirst({
      where: (fields, { eq }) => eq(fields.id, result.documentId),
    });
    expect(storedDocument).toBeDefined();
    const queuedJobs = queues.document.drain();
    expect(queuedJobs).toHaveLength(1);
    // biome-ignore lint/style/noNonNullAssertion: checked by toBeDefined above
    const r2Object = await env.R2.head(storedDocument!.storageKey);
    expect(r2Object).not.toBeNull();
  });

  it("prevents duplicate uploads using file checksum", async () => {
    const { env } = context;
    const patientId = await seedPatient();
    const file = createPdfFile("report.pdf");
    await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file,
    });

    await expect(
      uploadPatientDocument({
        patientId,
        actorId: patientId,
        env,
        file,
      }),
    ).rejects.toBeInstanceOf(DocumentStorageError);
  });

  it("updates metadata and records audit entry", async () => {
    const { env, db } = context;
    const patientId = await seedPatient();
    const file = createPdfFile("initial.pdf");
    const { documentId } = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file,
    });

    await updatePatientDocumentMetadata({
      patientId,
      documentId,
      actorId: patientId,
      title: "Updated title",
      documentType: "lab_result",
    });

    const updated = await db.query.documents.findFirst({
      where: (fields, { eq }) => eq(fields.id, documentId),
    });
    expect(updated?.title).toBe("Updated title");
    expect(updated?.documentType).toBe("lab_result");
    const auditEntries = await db
      .select()
      .from(documentAuditEntries)
      .where(eq(documentAuditEntries.documentId, documentId));
    expect(
      auditEntries.some((entry) => entry.action === "metadata_update"),
    ).toBe(true);
  });

  it("deletes document and removes binary", async () => {
    const { env, db } = context;
    const patientId = await seedPatient();
    const file = createPdfFile("delete.pdf");
    const { documentId } = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file,
    });
    const stored = await db.query.documents.findFirst({
      where: (fields, { eq }) => eq(fields.id, documentId),
    });
    expect(stored).toBeDefined();

    await deletePatientDocument({ patientId, documentId, env });
    const deleted = await db.query.documents.findFirst({
      where: (fields, { eq }) => eq(fields.id, documentId),
    });
    expect(deleted ?? null).toBeNull();
    // biome-ignore lint/style/noNonNullAssertion: checked by toBeDefined above
    const binary = await env.R2.head(stored!.storageKey);
    expect(binary).toBeNull();
  });

  async function seedPatient() {
    const { db } = context;
    const patientId = randomUUID();
    const now = new Date();
    await db.insert(user).values({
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
    return patientId;
  }

  function createPdfFile(filename: string): File {
    const header = new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3,
      0xcf, 0xd3, 0x0a,
    ]);
    const body = Buffer.from("Polaris document body");
    const bytes = new Uint8Array(header.length + body.length);
    bytes.set(header, 0);
    bytes.set(body, header.length);
    return new TestFile(bytes, filename, "application/pdf") as unknown as File;
  }
});

class TestFile {
  constructor(
    private readonly bytes: Uint8Array,
    public readonly name: string,
    public readonly type: string,
  ) {}

  get size() {
    return this.bytes.byteLength;
  }

  async arrayBuffer() {
    return this.bytes.slice().buffer;
  }

  slice(start: number, end: number) {
    return new TestFile(this.bytes.subarray(start, end), this.name, this.type);
  }
}
