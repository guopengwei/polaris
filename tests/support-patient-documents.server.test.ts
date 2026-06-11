import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { documentAuditEntries, documents, user } from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

describe("support patient documents service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let updateSupportDocumentStatus: typeof import("~/lib/services/support-patient-documents.server").updateSupportDocumentStatus;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    ({ updateSupportDocumentStatus } = await import(
      "~/lib/services/support-patient-documents.server"
    ));
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(documentAuditEntries).run();
    await context.db.delete(documents).run();
    await context.db.delete(user).run();
  });

  it("updates support document status with versioned audit state", async () => {
    const patientId = randomUUID();
    const actorId = randomUUID();
    const documentId = randomUUID();
    const now = new Date("2026-06-11T12:00:00.000Z");

    await context.db.insert(user).values([
      {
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
      },
      {
        id: actorId,
        name: "Support",
        email: `${actorId}@example.com`,
        emailVerified: true,
        image: null,
        role: "admin",
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      title: "Review document",
      documentType: "application/pdf",
      sourceType: "upload",
      storageKey: `docs/${documentId}.pdf`,
      checksum: randomUUID().replaceAll("-", ""),
      contentType: "application/pdf",
      sizeBytes: 1024,
      language: "en",
      status: "manual_review",
      priority: "standard",
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      archivedAt: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    await updateSupportDocumentStatus({
      patientId,
      documentId,
      actorId,
      status: "ready",
    });

    const updatedDocument = await context.db.query.documents.findFirst({
      where: eq(documents.id, documentId),
    });
    const auditEntries = await context.db
      .select()
      .from(documentAuditEntries)
      .where(eq(documentAuditEntries.documentId, documentId));

    expect(updatedDocument?.status).toBe("ready");
    expect(updatedDocument?.statusVersion).toBe(1);
    expect(auditEntries).toHaveLength(1);
    expect(auditEntries[0]?.action).toBe("status_ready");
  });
});
