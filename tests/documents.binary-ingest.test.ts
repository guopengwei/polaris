import { createHash, randomUUID } from "node:crypto";
import {
  type AiQueueMessage,
  createDocumentQueueMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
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
  documentInsights,
  documentProcessingJobs,
  documents,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

const geminiMock = vi.fn();
const structuredExtractionMock = vi.fn();

class MockGeminiError extends Error {}

vi.mock("@workers/doc/gemini", () => ({
  generateGeminiMarkdown: geminiMock,
  GeminiExtractionError: MockGeminiError,
}));

vi.mock("~/lib/documents/structured-extraction", () => ({
  extractStructuredInsights: structuredExtractionMock,
}));

describe("document worker binary ingest", () => {
  const binaryHeader = "%PDF-1.4\n%âãÏÓ\n";

  let context: Awaited<ReturnType<typeof createTestContext>>;
  let docWorker: typeof import("@workers/doc").default;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    docWorker = (await import("@workers/doc")).default;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(documentInsights).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
    context.queues.ai.drain();
    geminiMock.mockReset();
    structuredExtractionMock.mockReset();
    structuredExtractionMock.mockResolvedValue({
      clinicalImplications: null,
      entities: { diagnoses: [], treatments: [], medications: [] },
      biomarkers: [],
      timelineEvents: [],
    });
  });

  it("ingests PDF uploads via Gemini and stores markdown insights", async () => {
    const { env, db } = context;
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const storageKey = `docs/${documentId}.pdf`;
    const payload = Buffer.from(binaryHeader, "utf8");
    const checksum = createHash("sha256").update(payload).digest("hex");
    const now = new Date();

    await env.R2.put(storageKey, payload);

    geminiMock.mockResolvedValueOnce({
      markdown: "# Report\nStable disease noted.",
      summary: "Patient remains stable with current therapy.",
      rawResponse: { id: "mock-response" },
      model: "gemini-3-pro-preview",
      latencyMs: 845,
    });

    const userRecord: typeof user.$inferInsert = {
      id: patientId,
      name: "Test User",
      email: `${patientId}@example.com`,
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(user).values(userRecord);

    await db.insert(documents).values({
      id: documentId,
      patientId,
      title: "Uploaded scan",
      documentType: "application/pdf",
      sourceType: "upload",
      storageKey,
      checksum,

      contentType: "application/pdf",
      sizeBytes: payload.byteLength,
      language: "en",
      status: "pending",
      priority: "standard",
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      archivedAt: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(documentProcessingJobs).values({
      id: jobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "queued",
      priority: "standard",
      attempts: 0,
      maxAttempts: 5,
      lastError: null,
      traceId: randomUUID(),
      payload: JSON.stringify({
        checksum,

        contentType: "application/pdf",
        ingestStrategy: "gemini_pdf",
      }),
      queuedAt: now,
      updatedAt: now,
      startedAt: null,
      completedAt: null,
    });

    const message = createDocumentQueueMessage({
      jobId,
      documentId,
      patientId,
      storageKey,
      checksum,
      checksumAlgorithm: "sha256",

      contentType: "application/pdf",
      sizeBytes: payload.byteLength,
      ingestStrategy: "gemini_pdf",
      priority: "standard",
    });

    const batch: MessageBatch<typeof message> = {
      queue: "documents",
      messages: [
        {
          id: randomUUID(),
          timestamp: new Date(),
          attempts: 0,
          body: message,
          ack() {},
          retry() {},
        },
      ],
      ackAll() {},
      retryAll() {},
    };

    await docWorker.queue(batch, env, {
      waitUntil() {},
      passThroughOnException() {},
      props: {},
    });

    const [updatedDocument] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, documentId))
      .limit(1);

    expect(updatedDocument?.status).toBe("ready");

    const [jobRecord] = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.id, jobId))
      .limit(1);
    expect(jobRecord?.status).toBe("completed");

    const [insight] = await db
      .select()
      .from(documentInsights)
      .where(eq(documentInsights.documentId, documentId))
      .limit(1);

    expect(insight).toBeDefined();
    expect(insight?.summary).toBe(
      "Patient remains stable with current therapy.",
    );
    expect(insight?.markdown).toContain("# Report");
    expect(insight?.extractionMethod).toBe("gemini_pdf");

    const metadata = insight?.insightMetadata
      ? (JSON.parse(insight.insightMetadata) as Record<string, unknown>)
      : {};
    expect(metadata).toMatchObject({
      contentType: "application/pdf",
      textual: true,
      ingestStrategy: "gemini_pdf",
      needsManualReview: false,
    });
    const extractionMetadata = insight?.extractionMetadata
      ? (JSON.parse(insight.extractionMetadata) as Record<string, unknown>)
      : {};
    expect(extractionMetadata).toMatchObject({
      model: "gemini-3-pro-preview",
      latencyMs: 845,
      ingestStrategy: "gemini_pdf",
    });

    expect(geminiMock).toHaveBeenCalledWith(
      expect.objectContaining({
        ingestStrategy: "gemini_pdf",
      }),
    );

    const aiMessages = context.queues.ai.drain() as AiQueueMessage[];
    expect(aiMessages).toHaveLength(1);
    const [aiMessage] = aiMessages;
    expect(aiMessage?.priority).toBe("background");
    expect(aiMessage?.metadata).toMatchObject({
      chunkCount: expect.any(Number),
    });
  });

  it("processes image uploads with the gemini_image strategy and retains priority", async () => {
    const { env, db } = context;
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const storageKey = `docs/${documentId}.png`;
    const payload = Buffer.from("png-binary", "utf8");
    const checksum = createHash("sha256").update(payload).digest("hex");
    const now = new Date();

    await env.R2.put(storageKey, payload);

    geminiMock.mockResolvedValueOnce({
      markdown: "## Imaging\nNo concerning findings.",
      summary: "Scans show no progression.",
      rawResponse: { id: "img-response" },
      model: "gemini-3-pro-preview",
      latencyMs: 632,
    });

    await db.insert(user).values({
      id: patientId,
      name: "High Priority Patient",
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
      title: "Skin lesion photo",
      documentType: "image/png",
      sourceType: "upload",
      storageKey,
      checksum,

      contentType: "image/png",
      sizeBytes: payload.byteLength,
      status: "pending",
      priority: "high",
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      archivedAt: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(documentProcessingJobs).values({
      id: jobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "queued",
      priority: "high",
      attempts: 0,
      maxAttempts: 5,
      lastError: null,
      traceId: randomUUID(),
      payload: JSON.stringify({
        checksum,

        contentType: "image/png",
        ingestStrategy: "gemini_image",
      }),
      queuedAt: now,
      updatedAt: now,
      startedAt: null,
      completedAt: null,
    });

    const message = createDocumentQueueMessage({
      jobId,
      documentId,
      patientId,
      storageKey,
      checksum,
      checksumAlgorithm: "sha256",

      contentType: "image/png",
      sizeBytes: payload.byteLength,
      ingestStrategy: "gemini_image",
      priority: "high",
    });

    const batch: MessageBatch<typeof message> = {
      queue: "documents",
      messages: [
        {
          id: randomUUID(),
          timestamp: new Date(),
          attempts: 0,
          body: message,
          ack() {},
          retry() {},
        },
      ],
      ackAll() {},
      retryAll() {},
    };

    await docWorker.queue(batch, env, {
      waitUntil() {},
      passThroughOnException() {},
      props: {},
    });

    const [updatedJob] = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.id, jobId))
      .limit(1);

    expect(updatedJob?.priority).toBe("high");
    expect(updatedJob?.status).toBe("completed");

    const [insight] = await db
      .select()
      .from(documentInsights)
      .where(eq(documentInsights.documentId, documentId))
      .limit(1);
    expect(insight?.extractionMethod).toBe("gemini_image");
    expect(insight?.summary).toBe("Scans show no progression.");
    expect(geminiMock).toHaveBeenCalledWith(
      expect.objectContaining({
        ingestStrategy: "gemini_image",
      }),
    );
  });

  it("marks jobs for manual review when Gemini extraction fails", async () => {
    const { env, db } = context;
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const storageKey = `docs/${documentId}.pdf`;
    const payload = Buffer.from(binaryHeader, "utf8");
    const checksum = createHash("sha256").update(payload).digest("hex");
    const now = new Date();

    await env.R2.put(storageKey, payload);
    geminiMock.mockRejectedValueOnce(new MockGeminiError("rate limited"));

    await db.insert(user).values({
      id: patientId,
      name: "Manual Review Patient",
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
      title: "Deferred document",
      documentType: "application/pdf",
      sourceType: "upload",
      storageKey,
      checksum,

      contentType: "application/pdf",
      sizeBytes: payload.byteLength,
      language: "en",
      status: "pending",
      priority: "standard",
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      archivedAt: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(documentProcessingJobs).values({
      id: jobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "queued",
      priority: "standard",
      attempts: 0,
      maxAttempts: 5,
      lastError: null,
      traceId: randomUUID(),
      payload: JSON.stringify({
        checksum,

        contentType: "application/pdf",
        ingestStrategy: "gemini_pdf",
      }),
      queuedAt: now,
      updatedAt: now,
      startedAt: null,
      completedAt: null,
    });

    const message = createDocumentQueueMessage({
      jobId,
      documentId,
      patientId,
      storageKey,
      checksum,
      checksumAlgorithm: "sha256",

      contentType: "application/pdf",
      sizeBytes: payload.byteLength,
      ingestStrategy: "gemini_pdf",
      priority: "standard",
    });

    const batch: MessageBatch<typeof message> = {
      queue: "documents",
      messages: [
        {
          id: randomUUID(),
          timestamp: new Date(),
          attempts: 0,
          body: message,
          ack() {},
          retry() {},
        },
      ],
      ackAll() {},
      retryAll() {},
    };

    await docWorker.queue(batch, env, {
      waitUntil() {},
      passThroughOnException() {},
      props: {},
    });

    const [jobRecord] = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.id, jobId))
      .limit(1);
    expect(jobRecord?.status).toBe("needs_manual_review");

    const [docRecord] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, documentId))
      .limit(1);
    expect(docRecord?.status).toBe("failed");

    const [insight] = await db
      .select()
      .from(documentInsights)
      .where(eq(documentInsights.documentId, documentId))
      .limit(1);
    expect(insight?.markdown).toBeNull();

    const metadata = insight?.insightMetadata
      ? (JSON.parse(insight.insightMetadata) as Record<string, unknown>)
      : {};
    expect(metadata).toMatchObject({
      needsManualReview: true,
      textual: false,
    });

    const extractionMetadata = insight?.extractionMetadata
      ? (JSON.parse(insight.extractionMetadata) as Record<string, unknown>)
      : {};
    expect(extractionMetadata).toMatchObject({
      error: "rate limited",
      ingestStrategy: "gemini_pdf",
    });

    const aiMessages = context.queues.ai.drain() as AiQueueMessage[];
    expect(aiMessages).toHaveLength(0);
  });
});
