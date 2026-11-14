import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  documentAnnotations,
  documentAuditEntries,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  user,
} from "~/lib/database/schema";
import {
  getPatientDocumentDetail,
  getPatientDocuments,
  getPatientDocumentText,
} from "~/lib/services/patient-dashboard/documents.server";

import { createTestContext } from "./utils/test-env";

describe("patient dashboard documents service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
      .__CLOUDFLARE_ENV__;
    context.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(documentAnnotations).run();
    await context.db.delete(documentAuditEntries).run();
    await context.db.delete(documentEntities).run();
    await context.db.delete(documentInsights).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
    await context.db.delete(user).run();
  });

  it("exposes the safe review reason in document lists without raw diagnostics", async () => {
    const { documentId, patientId } = await seedDocumentWithInsight({
      summary: "Summary",
    });
    await context.db
      .update(documentInsights)
      .set({
        insightMetadata: JSON.stringify({
          schemaVersion: 1,
          needsManualReview: true,
          manualReviewReason: "missing_clinical_dates",
          manualReviewDetail: "Internal diagnostic",
        }),
      })
      .where(eq(documentInsights.documentId, documentId));
    const records = await getPatientDocuments(patientId);
    expect(records[0]?.insight?.manualReviewReason).toBe(
      "missing_clinical_dates",
    );
    expect(JSON.stringify(records)).not.toContain("Internal diagnostic");
  });

  it("excludes archived sources from the active list while preserving history", async () => {
    const { documentId, patientId } = await seedDocumentWithInsight();
    await context.db
      .update(documents)
      .set({ status: "archived", archivedAt: new Date() })
      .where(eq(documents.id, documentId));
    expect(await getPatientDocuments(patientId)).toEqual([]);
    expect(
      await getPatientDocuments(patientId, { status: "archived" }),
    ).toHaveLength(1);
    expect(
      await getPatientDocumentDetail(patientId, documentId),
    ).not.toBeNull();
  });

  it("keeps full extracted text out of the default detail payload", async () => {
    const { documentId, patientId } = await seedDocumentWithInsight({
      clinicalImplications: "Clinical note",
      extractedText: "large extracted text ".repeat(6000),
      highlights: JSON.stringify(["highlight"]),
      markdown: "# Full markdown\n\nDetailed findings",
      summary: "Short summary",
      tokenCount: 25,
    });
    const largeExtractedText = "large extracted text ".repeat(6000);

    const detail = await getPatientDocumentDetail(patientId, documentId);

    expect(detail?.insight).toMatchObject({
      documentId,
      summary: "Short summary",
      clinicalImplications: "Clinical note",
      highlights: ["highlight"],
      tokenCount: 25,
    });
    expect(detail?.insight).not.toHaveProperty("extractedText");
    expect(detail?.insight).not.toHaveProperty("markdown");
    expect(JSON.stringify(detail)).not.toContain("# Full markdown");
    expect(JSON.stringify(detail)).not.toContain(
      largeExtractedText.slice(0, 80),
    );
  });

  it("parses document metadata in the detail payload", async () => {
    const { documentId, patientId } = await seedDocumentWithInsight({
      extractionMetadata: JSON.stringify({
        schemaVersion: 1,
        model: "gemini-4-hydrogen",
      }),
      insightMetadata: JSON.stringify({
        schemaVersion: 1,
        ingestStrategy: "gemini_pdf",
      }),
    });
    await context.db
      .update(documents)
      .set({
        metadata: JSON.stringify({
          schemaVersion: 1,
          originalFileName: "scan.pdf",
          uploadLinkId: "link-1",
        }),
      })
      .where(eq(documents.id, documentId));

    const detail = await getPatientDocumentDetail(patientId, documentId);

    expect(detail?.document.metadata).toMatchObject({
      schemaVersion: 1,
      originalFileName: "scan.pdf",
      uploadLinkId: "link-1",
    });
    expect(detail?.insight?.extractionMetadata).toMatchObject({
      schemaVersion: 1,
      model: "gemini-4-hydrogen",
    });
    expect(detail?.insight?.insightMetadata).toMatchObject({
      schemaVersion: 1,
      ingestStrategy: "gemini_pdf",
    });
  });

  it("returns document date provenance and display metadata in summary rows", async () => {
    const { documentId, patientId } = await seedDocumentWithInsight();
    await context.db
      .update(documents)
      .set({
        documentDate: "2026-03-09",
        documentDateSource: "upload_date",
        documentDateConfidence: "low",
        documentDateNote: "No body date; using upload date.",
      })
      .where(eq(documents.id, documentId));

    const summaries = await getPatientDocuments(patientId);

    expect(summaries[0]).toMatchObject({
      id: documentId,
      documentDate: "2026-03-09",
      documentDateSource: "upload_date",
      documentDateConfidence: "low",
      documentDateNote: "No body date; using upload date.",
      dateSource: "upload_date",
      dateConfidence: "low",
      dateNote: "No body date; using upload date.",
      dateLabel: "Date unknown",
      dateDetail: "Uploaded 2026-03-09",
    });
  });

  it("loads full text through the lazy document text selector", async () => {
    const { documentId, patientId } = await seedDocumentWithInsight({
      extractedText: "Plain text fallback",
      markdown: "# Full markdown",
    });

    const text = await getPatientDocumentText(patientId, documentId);

    expect(text).toEqual({
      documentId,
      markdown: "# Full markdown",
      extractedText: "Plain text fallback",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
  });

  it("loads lazy full text from R2 artifact references", async () => {
    const { documentId, jobId, patientId } = await seedDocumentWithInsight({
      extractedText: null,
      markdown: null,
    });
    const markdownStorageKey = `insights/${patientId}/${documentId}/${jobId}.md`;
    const extractedTextStorageKey = `insights/${patientId}/${documentId}/${jobId}.txt`;
    await context.db
      .update(documentInsights)
      .set({ markdownStorageKey, extractedTextStorageKey })
      .where(eq(documentInsights.jobId, jobId));
    await context.env.R2.put(markdownStorageKey, "# Artifact markdown");
    await context.env.R2.put(extractedTextStorageKey, "Artifact text");

    const text = await getPatientDocumentText(patientId, documentId);

    expect(text).toEqual({
      documentId,
      markdown: "# Artifact markdown",
      extractedText: "Artifact text",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
  });

  it("returns only the latest ten processing jobs in detail", async () => {
    const { documentId, patientId } = await seedDocumentWithInsight();

    for (let index = 0; index < 12; index += 1) {
      await context.db.insert(documentProcessingJobs).values({
        id: `extra-job-${index}`,
        documentId,
        patientId,
        jobType: "ingest",
        status: "queued",
        currentStage: "queued",
        priority: "standard",
        attempts: 0,
        maxAttempts: 5,
        traceId: null,
        lastError: null,
        payload: null,
        result: null,
        queuedAt: new Date(
          `2026-01-01T00:${String(index).padStart(2, "0")}:00Z`,
        ),
        startedAt: null,
        completedAt: null,
        updatedAt: new Date(
          `2026-01-01T00:${String(index).padStart(2, "0")}:00Z`,
        ),
      });
    }

    const detail = await getPatientDocumentDetail(patientId, documentId);

    expect(detail?.jobs).toHaveLength(10);
    expect(detail?.jobs[0]?.id).toBe("extra-job-11");
    expect(detail?.jobs.at(-1)?.id).toBe("extra-job-2");
  });

  async function seedDocumentWithInsight(
    insightOverrides: Partial<typeof documentInsights.$inferInsert> = {},
  ) {
    const now = new Date("2026-01-01T00:00:00Z");
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();

    await context.db.insert(user).values({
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

    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      title: "Report",
      documentType: "pathology",
      sourceType: "upload",
      storageKey: `documents/${documentId}.pdf`,
      checksum: randomUUID().replace(/-/g, ""),
      contentType: "application/pdf",
      sizeBytes: 1024,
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

    await context.db.insert(documentProcessingJobs).values({
      id: jobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "completed",
      currentStage: "completed",
      priority: "standard",
      attempts: 1,
      maxAttempts: 5,
      traceId: null,
      lastError: null,
      payload: null,
      result: null,
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      updatedAt: now,
    });

    await context.db.insert(documentInsights).values({
      jobId,
      documentId,
      patientId,
      summary: "Original summary",
      clinicalImplications: null,
      highlights: null,
      extractedText: "Original extracted text",
      markdown: "Original markdown",
      extractionMethod: "gemini_pdf",
      extractionMetadata: null,
      insightMetadata: null,
      tokenCount: 10,
      reviewedAt: null,
      reviewedBy: null,
      createdAt: now,
      updatedAt: now,
      ...insightOverrides,
    });

    return { documentId, jobId, patientId };
  }
});
