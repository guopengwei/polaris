import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  documentInsights,
  documentProcessingJobs,
  documents,
  user,
} from "~/lib/database/schema";
import {
  DocumentInsightError,
  updateDocumentMarkdown,
} from "~/lib/services/document-insights.server";
import { createTestContext } from "./utils/test-env";

describe("document insights service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(documentInsights).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
  });

  it("updates markdown, chunk metadata, and review fields", async () => {
    const { documentId, patientId, jobId } = await seedDocument();
    await updateDocumentMarkdown({
      documentId,
      patientId,
      actorId: patientId,
      markdown: "# Heading\nSome updated insights.",
      summary: "Assistant Quick Take: updated summary.",
    });

    const updated = await context.db.query.documentInsights.findFirst({
      where: eq(documentInsights.documentId, documentId),
    });
    expect(updated?.markdown).toContain("Heading");
    expect(updated?.extractionMethod).toBe("manual_review");
    expect(updated?.summary).toBe("Assistant Quick Take: updated summary.");
    expect(updated?.reviewedBy).toBe(patientId);
    expect(updated?.reviewedAt).toBeTruthy();
    expect(updated?.tokenCount).toBeGreaterThan(0);

    const metadata = safeParseJson<Record<string, unknown>>(
      updated?.insightMetadata ?? "",
    );
    expect(metadata?.manualOverride).toBe(true);
    expect(metadata?.chunkCount).toBeGreaterThan(0);

    const extractionMetadata = safeParseJson<Record<string, unknown>>(
      updated?.extractionMetadata ?? "",
    );
    expect(extractionMetadata?.manualOverride).toBe(true);
    expect(extractionMetadata?.reviewerId).toBe(patientId);
    expect(extractionMetadata?.reviewedAt).toBeTruthy();

    // Ensure underlying record was updated (primary key is jobId)
    expect(updated?.jobId).toBe(jobId);
  });

  it("throws when markdown is empty", async () => {
    const { documentId, patientId } = await seedDocument();
    await expect(
      updateDocumentMarkdown({
        documentId,
        patientId,
        actorId: patientId,
        markdown: "   ",
      }),
    ).rejects.toBeInstanceOf(DocumentInsightError);
  });

  it("throws when insight is missing", async () => {
    const { patientId, documentId } = await seedDocument({
      createInsight: false,
    });
    await expect(
      updateDocumentMarkdown({
        documentId,
        patientId,
        actorId: patientId,
        markdown: "content",
      }),
    ).rejects.toBeInstanceOf(DocumentInsightError);
  });

  async function seedDocument({
    createInsight = true,
  }: {
    createInsight?: boolean;
  } = {}) {
    const now = new Date();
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
      title: "Scan",
      documentType: "application/pdf",
      sourceType: "upload",
      storageKey: `docs/${documentId}.pdf`,
      checksum: randomUUID().replace(/-/g, ""),
      contentType: "application/pdf",
      sizeBytes: 2048,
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
      priority: "standard",
      attempts: 1,
      maxAttempts: 5,
      lastError: null,
      traceId: randomUUID(),
      payload: JSON.stringify({
        checksum: randomUUID().replace(/-/g, ""),
        contentType: "application/pdf",
      }),
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      updatedAt: now,
    });

    if (createInsight) {
      await context.db.insert(documentInsights).values({
        jobId,
        documentId,
        patientId,
        summary: "Original summary",
        highlights: null,
        extractedText: "Original text",
        markdown: "Original text",
        extractionMethod: "gemini_pdf",
        extractionMetadata: JSON.stringify({ model: "gemini" }),
        insightMetadata: JSON.stringify({
          chunkCount: 1,
          chunkManifest: [],
          textual: true,
        }),
        tokenCount: 10,
        createdAt: now,
        updatedAt: now,
      });
    }

    return { patientId, documentId, jobId };
  }
});

function safeParseJson<T>(value: string): T | null {
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}
