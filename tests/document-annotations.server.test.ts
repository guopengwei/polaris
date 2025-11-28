import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  documentAnnotations,
  documentAuditEntries,
  documents,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

describe("document annotations service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let createDocumentAnnotation: typeof import("~/lib/services/document-annotations.server").createDocumentAnnotation;
  let DocumentAnnotationError: typeof import("~/lib/services/document-annotations.server").DocumentAnnotationError;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/document-annotations.server");
    createDocumentAnnotation = module.createDocumentAnnotation;
    DocumentAnnotationError = module.DocumentAnnotationError;
  });

  beforeEach(async () => {
    const { db } = context;
    await db.delete(documentAnnotations).run();
    await db.delete(documentAuditEntries).run();
    await db.delete(documents).run();
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  async function seedDocument() {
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
      title: "Pathology report",
      documentType: "note",
      sourceType: "upload",
      storageKey: `docs/${documentId}.pdf`,
      checksum: randomUUID().replace(/-/g, ""),
      contentType: "application/pdf",
      sizeBytes: 2048,
      language: "en",
      status: "ready",
      priority: "standard",
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      archivedAt: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    return { patientId, documentId };
  }

  it("creates annotation and records audit entry", async () => {
    const { db } = context;
    const { documentId, patientId } = await seedDocument();

    const annotation = await createDocumentAnnotation({
      patientId,
      documentId,
      authorId: patientId,
      body: "Schedule follow-up MRI",
      excerpt: "Recommended re-scan in 3 months",
    });

    expect(annotation.body).toBe("Schedule follow-up MRI");
    expect(annotation.excerpt).toBe("Recommended re-scan in 3 months");

    const stored = await db
      .select()
      .from(documentAnnotations)
      .where(eq(documentAnnotations.id, annotation.id));
    expect(stored).toHaveLength(1);

    const auditEntries = await db
      .select()
      .from(documentAuditEntries)
      .where(eq(documentAuditEntries.documentId, documentId));
    expect(auditEntries.at(0)?.action).toBe("annotation_added");
  });

  it("rejects empty annotations", async () => {
    const { documentId, patientId } = await seedDocument();

    await expect(
      createDocumentAnnotation({
        patientId,
        documentId,
        authorId: patientId,
        body: "   ",
      }),
    ).rejects.toBeInstanceOf(DocumentAnnotationError);
  });
});
