import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { cleanupOrphanedReviewArtifacts } from "@workers/shared/publication-cleanup";
import { eq, sql } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  analysisLineage,
  documentAuditEntries,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientContextSnapshots,
  patientProfiles,
  timelineEvents,
  user,
} from "~/lib/database/schema";
import { loseAcknowledgement } from "./utils/lost-d1-ack";

vi.mock("~/lib/env.server", () => ({
  env: {
    ENVIRONMENT: "test",
    BETTER_AUTH_SECRET: "secret",
    BETTER_AUTH_URL: "http://localhost",
    APP_BASE_URL: "http://localhost",
    GOOGLE_CLIENT_ID: "client",
    GOOGLE_CLIENT_SECRET: "secret",
    GEMINI_API_KEY: "test-key",
    GEMINI_MODEL: "gemini-4-hydrogen",
    LLM_CACHE_ENCRYPTION_KEYS: "cache-key",
    LLM_CACHE_ACTIVE_KEY_VERSION: 1,
    LLM_CACHE_DEFAULT_TTL_SECONDS: 86400,
    ADMIN_USER_IDS: [],
    SESSION_MAX_AGE_SECONDS: 1200,
    SESSION_UPDATE_AGE_SECONDS: 600,
    SESSION_FRESH_AGE_SECONDS: 300,
    SESSION_COOKIE_CACHE_MAX_AGE_SECONDS: 300,
  },
}));

import { extractStructuredInsights } from "~/lib/documents/structured-extraction";
import {
  DocumentInsightError,
  updateDocumentMarkdown,
} from "~/lib/services/document-insights.server";
import { getPatientDocumentDetail } from "~/lib/services/patient-dashboard.server";
import { createTestContext } from "./utils/test-env";

vi.mock("~/lib/documents/structured-extraction", async () => {
  const actual = await vi.importActual<
    typeof import("~/lib/documents/structured-extraction")
  >("~/lib/documents/structured-extraction");
  return {
    ...actual,
    extractStructuredInsights: vi.fn().mockResolvedValue({
      clinicalImplications: "Manual implications",
      documentDate: "2024-01-01",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
      entities: {
        diagnoses: ["Stage II lung cancer"],
        treatments: [],
        medications: [],
      },
      labResults: [],
      biomarkers: [],
      timelineEvents: [
        {
          eventType: "test",
          eventDate: "2024-01-01",
          eventDateSource: "entry_date",
          eventDateConfidence: "high",
          eventDateNote: null,
          title: "Manual review event",
          description: "Generated from manual review",
        },
      ],
    }),
  };
});

const mockedExtractStructuredInsights = vi.mocked(extractStructuredInsights);

describe("document insights service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext();
    context.env.GEMINI_API_KEY = "test-key";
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
    mockedExtractStructuredInsights.mockClear();
    await context.db.delete(analysisLineage).run();
    await context.db.delete(documentInsights).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
    await context.db.delete(timelineEvents).run();
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(documentAuditEntries).run();
  });

  it("reconciles lost publication acknowledgements and collects only unreferenced review generations", async () => {
    const { documentId, patientId } = await seedDocument();
    const ack = loseAcknowledgement(
      context.env.DB,
      /update "document_insights" set .*"artifact_metadata"/iu,
    );
    try {
      await updateDocumentMarkdown({
        documentId,
        patientId,
        actorId: patientId,
        markdown: "# reviewed",
      });
      expect(ack.lost).toHaveBeenCalledOnce();
    } finally {
      ack.restore();
    }
    const published = await context.db.query.documentInsights.findFirst({
      where: eq(documentInsights.documentId, documentId),
      orderBy: [sql`rowid DESC`],
    });
    const markdown = published?.markdownStorageKey ?? "";
    const text = published?.extractedTextStorageKey ?? "";
    const orphan = markdown.replace(
      /review-[^/]+\.md$/u,
      `review-${randomUUID()}.md`,
    );
    expect(markdown).not.toBe(orphan);
    await context.env.R2.put(orphan, "old draft");
    await cleanupOrphanedReviewArtifacts({
      db: context.env.DB,
      r2: context.env.R2,
      kv: context.env.APP_KV,
      now: new Date(Date.now() + 48 * 60 * 60_000),
    });
    expect(await context.env.R2.head(orphan)).toBeNull();
    expect(await (await context.env.R2.get(markdown))?.text()).toBe(
      "# reviewed",
    );
    expect(await (await context.env.R2.get(text))?.text()).toBe("# reviewed");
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
      orderBy: [sql`rowid DESC`],
    });
    expect(updated?.markdown).toBeNull();
    expect(updated?.extractedText).toBeNull();
    expect(updated?.markdownStorageKey).toMatch(
      new RegExp(
        `^insights/${patientId}/${documentId}/${updated?.jobId}/.+\\.md$`,
      ),
    );
    expect(updated?.extractedTextStorageKey).toMatch(
      new RegExp(
        `^insights/${patientId}/${documentId}/${updated?.jobId}/.+\\.txt$`,
      ),
    );
    await expect(
      (await context.env.R2.get(updated?.markdownStorageKey ?? ""))?.text(),
    ).resolves.toContain("Heading");
    await expect(
      (
        await context.env.R2.get(updated?.extractedTextStorageKey ?? "")
      )?.text(),
    ).resolves.toContain("Heading");
    expect(updated?.extractionMethod).toBe("manual_review");
    expect(updated?.summary).toBe("Assistant Quick Take: updated summary.");
    expect(updated?.clinicalImplications).toBe("Manual implications");
    expect(updated?.reviewedBy).toBe(patientId);
    expect(updated?.reviewedAt).toBeTruthy();
    expect(updated?.tokenCount).toBeGreaterThan(0);

    const metadata = safeParseJson<Record<string, unknown>>(
      updated?.insightMetadata ?? "",
    );
    expect(metadata?.schemaVersion).toBe(1);
    expect(metadata?.manualOverride).toBe(true);
    expect(metadata?.chunkCount).toBeGreaterThan(0);

    const extractionMetadata = safeParseJson<Record<string, unknown>>(
      updated?.extractionMetadata ?? "",
    );
    expect(extractionMetadata?.schemaVersion).toBe(1);
    expect(extractionMetadata?.manualOverride).toBe(true);
    expect(extractionMetadata?.reviewerId).toBe(patientId);
    expect(extractionMetadata?.reviewedAt).toBeTruthy();

    // The original extraction is immutable.
    expect(updated?.jobId).not.toBe(jobId);

    const profile = await context.db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, patientId),
    });
    expect(profile).toBeUndefined();
  });

  it("passes a clear title date fallback during manual review extraction", async () => {
    const uploadedAt = new Date("2025-04-20T09:30:00.000Z");
    const { documentId, patientId } = await seedDocument({
      documentOverrides: {
        title: "Lab Results 2025-04-07.pdf",
        uploadedAt,
      },
    });

    await updateDocumentMarkdown({
      documentId,
      patientId,
      actorId: patientId,
      markdown: "# Reviewed labs\nHemoglobin 9.8 g/dL.",
    });

    expect(mockedExtractStructuredInsights).toHaveBeenCalledWith(
      expect.objectContaining({
        documentTitle: "Lab Results 2025-04-07.pdf",
        fallbackDate: {
          value: "2025-04-07",
          source: "title_date",
        },
      }),
    );
  });

  it("does not fabricate a clinical date from the upload timestamp", async () => {
    const uploadedAt = new Date("2025-04-20T09:30:00.000Z");
    const { documentId, patientId } = await seedDocument({
      documentOverrides: {
        title: "Lab Results.pdf",
        uploadedAt,
      },
    });

    await updateDocumentMarkdown({
      documentId,
      patientId,
      actorId: patientId,
      markdown: "# Reviewed labs\nHemoglobin 9.8 g/dL.",
    });

    expect(mockedExtractStructuredInsights).toHaveBeenCalledWith(
      expect.objectContaining({
        documentTitle: "Lab Results.pdf",
        fallbackDate: null,
      }),
    );
  });

  it("returns impacted analysis runs when manual review edits an insight used downstream", async () => {
    const { documentId, patientId, jobId } = await seedDocument();
    await context.db.insert(analysisLineage).values({
      id: randomUUID(),
      patientId,
      analysisType: "guideline_analysis",
      analysisRunId: "guideline-run-1",
      contextHash: "snapshot-hash-1",
      documentId,
      documentInsightId: jobId,
      sourceJobId: jobId,
      createdAt: new Date(),
    });

    const result = await updateDocumentMarkdown({
      documentId,
      patientId,
      actorId: patientId,
      markdown: "# Edited insight\nNew downstream-impacting content.",
    });

    expect(result.impactedAnalyses).toEqual([
      expect.objectContaining({
        analysisType: "guideline_analysis",
        analysisRunId: "guideline-run-1",
        contextHash: "snapshot-hash-1",
        documentIds: [documentId],
        documentInsightIds: [jobId],
      }),
    ]);
    expect(result.impactedAnalysisCount).toBe(1);
  });

  it("uses the latest same-timestamp insight when reporting manual review impact", async () => {
    const { documentId, patientId, jobId: latestJobId } = await seedDocument();
    const updatedAt = new Date("2026-06-12T00:00:00.000Z");
    const latestCreatedAt = new Date("2026-06-12T00:00:01.000Z");
    const staleJobId = "aa-stale-same-timestamp-job";
    await context.db
      .update(documentProcessingJobs)
      .set({
        queuedAt: updatedAt,
        startedAt: updatedAt,
        completedAt: updatedAt,
        updatedAt,
      })
      .where(eq(documentProcessingJobs.id, latestJobId));
    await context.db
      .update(documentInsights)
      .set({
        createdAt: latestCreatedAt,
        updatedAt,
      })
      .where(eq(documentInsights.jobId, latestJobId));
    await context.db.insert(documentProcessingJobs).values({
      id: staleJobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "completed",
      currentStage: "completed",
      priority: "standard",
      attempts: 1,
      maxAttempts: 5,
      lastError: null,
      traceId: randomUUID(),
      payload: JSON.stringify({
        checksum: randomUUID().replace(/-/g, ""),
        contentType: "application/pdf",
      }),
      queuedAt: updatedAt,
      startedAt: updatedAt,
      completedAt: updatedAt,
      updatedAt,
    });
    await context.db.insert(documentInsights).values({
      jobId: staleJobId,
      documentId,
      patientId,
      summary: "Stale same-timestamp summary",
      highlights: null,
      extractedText: "Stale text",
      markdown: "Stale text",
      extractionMethod: "gemini_pdf",
      extractionMetadata: JSON.stringify({ model: "gemini" }),
      insightMetadata: JSON.stringify({
        chunkCount: 1,
        chunkManifest: [],
        textual: true,
      }),
      tokenCount: 10,
      createdAt: updatedAt,
      updatedAt,
    });
    await context.db.insert(analysisLineage).values({
      id: randomUUID(),
      patientId,
      analysisType: "second_opinion",
      analysisRunId: "second-opinion-run-1",
      contextHash: "snapshot-hash-2",
      documentId,
      documentInsightId: latestJobId,
      sourceJobId: latestJobId,
      createdAt: updatedAt,
    });

    const result = await updateDocumentMarkdown({
      documentId,
      patientId,
      actorId: patientId,
      markdown: "# Edited latest insight\nSame timestamp tie-break content.",
    });

    expect(result.impactedAnalyses).toEqual([
      expect.objectContaining({
        analysisType: "second_opinion",
        analysisRunId: "second-opinion-run-1",
        documentIds: [documentId],
        documentInsightIds: [latestJobId],
      }),
    ]);
    const staleInsight = await context.db.query.documentInsights.findFirst({
      where: eq(documentInsights.jobId, staleJobId),
    });
    expect(staleInsight?.reviewedAt).toBeNull();
  });

  it("does not report lineage created after manual review starts", async () => {
    const { documentId, patientId, jobId } = await seedDocument();
    mockedExtractStructuredInsights.mockImplementationOnce(async () => {
      await context.db.insert(analysisLineage).values({
        id: randomUUID(),
        patientId,
        analysisType: "deep_search_report",
        analysisRunId: "deep-search-after-edit-start",
        contextHash: "snapshot-after-edit-start",
        documentId,
        documentInsightId: jobId,
        sourceJobId: jobId,
        createdAt: new Date(),
      });
      return {
        clinicalImplications: "Manual implications",
        documentDate: "2024-01-01",
        documentDateSource: "document_date",
        documentDateConfidence: "high",
        documentDateNote: null,
        entities: {
          diagnoses: ["Stage II lung cancer"],
          treatments: [],
          medications: [],
        },
        labResults: [],
        biomarkers: [],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2024-01-01",
            eventDateSource: "entry_date",
            eventDateConfidence: "high",
            eventDateNote: null,
            title: "Manual review event",
            description: "Generated from manual review",
          },
        ],
        dateReview: {
          omittedLabResultsMissingDate: 0,
          omittedTimelineEventsMissingDate: 0,
        },
      };
    });

    const result = await updateDocumentMarkdown({
      documentId,
      patientId,
      actorId: patientId,
      markdown: "# Edited insight\nContent used after review starts.",
    });

    expect(result.impactedAnalyses).toEqual([]);
    expect(result.impactedAnalysisCount).toBe(0);
  });

  it("preserves committed artifacts when a manual review retry fails during R2 writes", async () => {
    const { documentId, patientId, jobId } = await seedDocument({
      insightOverrides: {
        markdown: null,
        extractedText: null,
        markdownStorageKey: null,
        extractedTextStorageKey: null,
        artifactMetadata: JSON.stringify({ schemaVersion: 1, storage: "r2" }),
      },
    });
    const committedMarkdownKey = `insights/${patientId}/${documentId}/${jobId}.md`;
    const committedExtractedTextKey = `insights/${patientId}/${documentId}/${jobId}.txt`;
    await context.env.R2.put(committedMarkdownKey, "Committed markdown");
    await context.env.R2.put(committedExtractedTextKey, "Committed text");
    await context.db
      .update(documentInsights)
      .set({
        markdownStorageKey: committedMarkdownKey,
        extractedTextStorageKey: committedExtractedTextKey,
      })
      .where(eq(documentInsights.jobId, jobId));

    const originalPut = context.env.R2.put.bind(context.env.R2);
    const putSpy = vi
      .spyOn(context.env.R2, "put")
      .mockImplementation(async (key, value, options) => {
        if (String(key).endsWith(".txt")) {
          throw new Error("R2 write failed");
        }
        return (await originalPut(key, value, options)) as R2Object;
      });

    try {
      await expect(
        updateDocumentMarkdown({
          documentId,
          patientId,
          actorId: patientId,
          markdown: "# Retry markdown",
        }),
      ).rejects.toThrow("R2 write failed");
    } finally {
      putSpy.mockRestore();
    }

    const unchanged = await context.db.query.documentInsights.findFirst({
      where: eq(documentInsights.jobId, jobId),
    });
    expect(unchanged?.markdownStorageKey).toBe(committedMarkdownKey);
    expect(unchanged?.extractedTextStorageKey).toBe(committedExtractedTextKey);
    await expect(
      (await context.env.R2.get(committedMarkdownKey))?.text(),
    ).resolves.toBe("Committed markdown");
    await expect(
      (await context.env.R2.get(committedExtractedTextKey))?.text(),
    ).resolves.toBe("Committed text");
  });

  it("preserves original artifacts after publishing a corrected revision", async () => {
    const { documentId, patientId, jobId } = await seedDocument({
      insightOverrides: {
        markdown: null,
        extractedText: null,
        markdownStorageKey: null,
        extractedTextStorageKey: null,
        artifactMetadata: JSON.stringify({ schemaVersion: 1, storage: "r2" }),
      },
    });
    const committedMarkdownKey = `insights/${patientId}/${documentId}/${jobId}.md`;
    const committedExtractedTextKey = `insights/${patientId}/${documentId}/${jobId}.txt`;
    await context.env.R2.put(committedMarkdownKey, "Committed markdown");
    await context.env.R2.put(committedExtractedTextKey, "Committed text");
    await context.db
      .update(documentInsights)
      .set({
        markdownStorageKey: committedMarkdownKey,
        extractedTextStorageKey: committedExtractedTextKey,
      })
      .where(eq(documentInsights.jobId, jobId));

    await updateDocumentMarkdown({
      documentId,
      patientId,
      actorId: patientId,
      markdown: "# Replacement markdown",
    });

    const updated = await context.db.query.documentInsights.findFirst({
      where: eq(documentInsights.documentId, documentId),
      orderBy: [sql`rowid DESC`],
    });
    expect(updated?.markdownStorageKey).not.toBe(committedMarkdownKey);
    expect(updated?.extractedTextStorageKey).not.toBe(
      committedExtractedTextKey,
    );
    await expect(
      context.env.R2.head(committedMarkdownKey),
    ).resolves.not.toBeNull();
    await expect(
      context.env.R2.head(committedExtractedTextKey),
    ).resolves.not.toBeNull();
    await expect(
      (await context.env.R2.get(updated?.markdownStorageKey ?? ""))?.text(),
    ).resolves.toContain("Replacement markdown");
  });

  it("completes manual review workflow and refreshes context", async () => {
    const { documentId, patientId, jobId } = await seedDocument();
    await context.db
      .update(documents)
      .set({ status: "failed" })
      .where(eq(documents.id, documentId));
    await context.db
      .update(documentProcessingJobs)
      .set({
        status: "needs_manual_review",
        currentStage: "content_ingestion",
      })
      .where(eq(documentProcessingJobs.id, jobId));

    await updateDocumentMarkdown({
      documentId,
      patientId,
      actorId: patientId,
      markdown: "## Reviewed findings\nManual summary content.",
    });

    const refreshedDocument = await context.db.query.documents.findFirst({
      where: eq(documents.id, documentId),
    });
    expect(refreshedDocument?.status).toBe("ready");
    expect(refreshedDocument?.statusVersion).toBe(2);

    const jobRecord = await context.db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.documentId, documentId))
      .orderBy(sql`rowid DESC`)
      .limit(1);
    expect(jobRecord[0]?.status).toBe("completed");
    expect(jobRecord[0]?.currentStage).toBe("completed");
    expect(jobRecord[0]?.lastError).toBeNull();

    const auditEntries = await context.db
      .select()
      .from(documentAuditEntries)
      .where(eq(documentAuditEntries.documentId, documentId));
    expect(
      auditEntries.some((entry) => entry.action === "manual_review_completed"),
    ).toBe(true);

    const events = await context.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));
    expect(events.length).toBeGreaterThan(0);

    const snapshots = await context.db
      .select()
      .from(patientContextSnapshots)
      .where(eq(patientContextSnapshots.patientId, patientId));
    expect(snapshots).toHaveLength(1);
    expect(snapshots[0]?.documentCount).toBe(1);
    expect(snapshots[0]?.summary).toContain("Manual implications");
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

  it("creates a manual insight when extraction is missing", async () => {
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
    ).resolves.toMatchObject({ impactedAnalysisCount: 0 });
  });

  it("retains the original extraction but leaves a failed correction as a draft", async () => {
    const { patientId, documentId, jobId } = await seedDocument({
      insightOverrides: { clinicalImplications: "Original implications" },
    });
    mockedExtractStructuredInsights.mockRejectedValueOnce(
      new Error("Gemini unavailable"),
    );
    await expect(
      updateDocumentMarkdown({
        documentId,
        patientId,
        actorId: patientId,
        markdown: "Corrected source: prior finding withdrawn.",
      }),
    ).rejects.toBeInstanceOf(DocumentInsightError);
    expect(
      await context.db.query.documentInsights.findFirst({
        where: eq(documentInsights.jobId, jobId),
      }),
    ).toMatchObject({
      clinicalImplications: "Original implications",
      reviewedAt: null,
    });
    const detail = await getPatientDocumentDetail(patientId, documentId);
    expect(detail?.document.status).toBe("manual_review");
    const draft = await context.db.query.documentInsights.findFirst({
      where: eq(documentInsights.documentId, documentId),
      orderBy: [sql`rowid DESC`],
    });
    expect(draft?.jobId).not.toBe(jobId);
    expect(draft?.clinicalImplications).toBeNull();
    expect(draft?.markdownStorageKey).toBeTruthy();
  });

  async function seedDocument({
    createInsight = true,
    documentOverrides,
    insightOverrides,
  }: {
    createInsight?: boolean;
    documentOverrides?: Partial<typeof documents.$inferInsert>;
    insightOverrides?: Partial<typeof documentInsights.$inferInsert>;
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
      ...documentOverrides,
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
        ...insightOverrides,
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
