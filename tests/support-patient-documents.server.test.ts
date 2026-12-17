import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  documentAuditEntries,
  documentInsights,
  documentProcessingJobs,
  documents,
  user,
} from "~/lib/database/schema";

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
      expectedVersion: 0,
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
    await context.db
      .update(documents)
      .set({ status: "archived", statusVersion: 2 })
      .where(eq(documents.id, documentId));
    for (const expectedVersion of [1, 2])
      await expect(
        updateSupportDocumentStatus({
          patientId,
          documentId,
          actorId,
          expectedVersion,
          status: "ready",
        }),
      ).rejects.toThrow("document_changed");
    expect(
      await context.db.query.documents.findFirst({
        where: eq(documents.id, documentId),
      }),
    ).toMatchObject({ status: "archived", statusVersion: 2 });
  });
  it("requires the displayed insight to belong to the latest job and expected revision", async () => {
    const { reviewSupportDocumentSummary, getSupportPatientDocumentDetail } =
      await import("~/lib/services/support-patient-documents.server");
    const patientId = "preview-patient";
    const reviewerId = "reviewer";
    const documentId = "preview-record";
    const then = new Date("2026-09-01T00:00:00Z");
    await context.db.insert(user).values([
      {
        id: patientId,
        name: "Patient",
        email: "p@test.invalid",
        role: "patient",
        emailVerified: true,
        createdAt: then,
        updatedAt: then,
      },
      {
        id: reviewerId,
        name: "Doctor",
        email: "doctor@test.invalid",
        role: "caregiver_oncologist",
        emailVerified: true,
        isProfessional: true,
        createdAt: then,
        updatedAt: then,
      },
    ]);
    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      storageKey: "record.pdf",
      checksum: "preview",
      contentType: "application/pdf",
      sizeBytes: 100,
      status: "ready",
      createdAt: then,
      updatedAt: then,
      uploadedAt: then,
    });
    for (const id of ["job-old", "job-new"])
      await context.db.insert(documentProcessingJobs).values({
        id,
        patientId,
        documentId,
        jobType: "extraction",
        status: "completed",
        queuedAt: then,
        updatedAt: then,
      });
    await context.db.insert(documentInsights).values({
      jobId: "job-old",
      documentId,
      patientId,
      summary: "Old summary",
      createdAt: then,
      updatedAt: then,
    });
    const preview = await getSupportPatientDocumentDetail(
      patientId,
      documentId,
    );
    expect(preview?.insight?.jobId).toBe("job-old");
    expect(preview?.jobs[0]?.id).toBe("job-new");
    const review = (
      jobId: string,
      expectedVersion: number,
      expectedInsightRevision: string,
    ) =>
      reviewSupportDocumentSummary({
        jobId,
        documentId,
        patientId,
        expectedVersion,
        expectedInsightRevision,
        reviewerId,
      });
    await expect(
      review("job-old", 0, preview?.insight?.reviewRevision ?? ""),
    ).rejects.toThrow("document_changed");
    await context.db.insert(documentInsights).values({
      jobId: "job-new",
      documentId,
      patientId,
      summary: "New summary",
      createdAt: then,
      updatedAt: then,
    });
    const revision = async () =>
      (await getSupportPatientDocumentDetail(patientId, documentId))?.insight
        ?.reviewRevision ?? "";
    const before = await revision();
    await expect(review("job-new", 1, before)).rejects.toThrow(
      "document_changed",
    );
    await context.db
      .update(documentInsights)
      .set({ summary: "Replaced in same second", updatedAt: then })
      .where(eq(documentInsights.jobId, "job-new"));
    await expect(review("job-new", 0, before)).rejects.toThrow(
      "document_changed",
    );
    const latest = await revision();
    await review("job-new", 0, latest);
    await expect(review("job-new", 0, latest)).rejects.toThrow(
      "document_changed",
    );
    const reviewed = (
      await getSupportPatientDocumentDetail(patientId, documentId)
    )?.insight;
    expect(reviewed?.insightMetadata?.summaryReview).toMatchObject({
      reviewerId,
      jobId: "job-new",
      scope: "summary_and_highlights",
      revision: latest,
    });
    expect(reviewed?.insightMetadata?.clinicalVerification).toBeUndefined();
    expect(reviewed?.reviewedBy).toBeNull();
    expect(reviewed?.reviewedAt).toBeNull();
    expect(
      (await context.db.select().from(documentAuditEntries)).map(
        (row) => row.action,
      ),
    ).toEqual(["summary_reviewed"]);
    await context.db
      .update(documentProcessingJobs)
      .set({ status: "processing", attempts: 1 })
      .where(eq(documentProcessingJobs.id, "job-new"));
    const { publishDocumentInsight } = await import(
      "@workers/doc/insight-publication"
    );
    expect(
      await publishDocumentInsight(
        context.env,
        { jobId: "job-new", documentId, patientId, expectedAttempt: 1 },
        { summary: "New publication" },
      ),
    ).toBe(true);
    expect(
      (await getSupportPatientDocumentDetail(patientId, documentId))?.insight,
    ).toMatchObject({
      summary: "New publication",
      reviewedAt: null,
      reviewedBy: null,
    });
    await expect(review("job-new", 0, latest)).rejects.toThrow(
      "document_changed",
    );
  });
  it("pages all support documents with stable tie ordering and patient-scoped cursors", async () => {
    const patientId = "pagination-patient";
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      name: "Patient",
      email: "pagination@example.test",
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    for (let i = 0; i < 23; i++)
      await context.db.insert(documents).values({
        id: `document-${String(i).padStart(2, "0")}`,
        patientId,
        title: `Record ${i}`,
        documentType: "application/pdf",
        sourceType: "upload",
        storageKey: `record-${i}.pdf`,
        checksum: `checksum-${i}`,
        contentType: "application/pdf",
        sizeBytes: 100,
        language: "en",
        status: "ready",
        uploadedBy: patientId,
        uploadedAt: now,
        createdAt: now,
        updatedAt: now,
      });
    const { getPatientDocuments } = await import(
      "~/lib/services/patient-dashboard/documents.server"
    );
    const first = await getPatientDocuments(patientId, { limit: 20 });
    const second = await getPatientDocuments(patientId, {
      limit: 20,
      after: first.at(-1)?.id,
    });
    expect(first).toHaveLength(20);
    expect(second).toHaveLength(3);
    expect(new Set([...first, ...second].map((row) => row.id)).size).toBe(23);
    expect(second.at(-1)?.id).toBe("document-00");
    expect(
      await getPatientDocuments("another-patient", {
        limit: 20,
        after: first[0]?.id,
      }),
    ).toEqual([]);
  });
});
