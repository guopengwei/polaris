import { createHash, randomUUID } from "node:crypto";
import {
  type AiQueueMessage,
  createDocumentQueueMessage,
  type DocumentQueueMessage,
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
  aiTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
  llmJobs,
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
    await context.db.delete(aiTasks).run();
    await context.db.delete(llmJobs).run();
    await context.db.delete(documentInsights).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
    context.queues.ai.drain();
    context.metrics.drain();
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_AI?: string }
    ).LLM_JOB_RUNTIME_V2_AI = "false";
    geminiMock.mockReset();
    structuredExtractionMock.mockReset();
    structuredExtractionMock.mockResolvedValue({
      clinicalImplications: null,
      documentDate: null,
      entities: { diagnoses: [], treatments: [], medications: [] },
      labResults: [],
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
    const now = new Date();
    const payload = Buffer.from(binaryHeader, "utf8");
    const checksum = createHash("sha256").update(payload).digest("hex");

    await env.R2.put(storageKey, payload);

    geminiMock.mockResolvedValueOnce({
      markdown: "# Report\nStable disease noted.",
      summary: "Patient remains stable with current therapy.",
      rawResponse: { id: "mock-response" },
      model: "gemini-3.5-flash",
      latencyMs: 845,
      documentType: "Pathology report",
      documentTypeSource: "inline",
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
      metadata: {
        metrics: {
          backlogCount: 1,
          backlogBytes: 0,
        },
      },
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
    expect(updatedDocument?.documentType).toBe("Pathology report");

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
      model: "gemini-3.5-flash",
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
      model: "gemini-3.5-flash",
      latencyMs: 632,
      documentType: "Radiology report",
      documentTypeSource: "inline",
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
      metadata: {
        metrics: {
          backlogCount: 1,
          backlogBytes: 0,
        },
      },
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

  it("limits concurrent Gemini extractions when a burst of documents arrives", async () => {
    const { env, db } = context;
    const mutableEnv = env as unknown as Record<string, unknown>;
    mutableEnv.DOC_WORKER_CONCURRENCY = "2";
    const patientId = randomUUID();
    const now = new Date();
    const userRecord: typeof user.$inferInsert = {
      id: patientId,
      name: "Concurrent Patient",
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

    const documentsToProcess: Array<{
      documentId: string;
      jobId: string;
      message: DocumentQueueMessage;
    }> = [];

    for (let index = 0; index < 5; index += 1) {
      const documentId = randomUUID();
      const jobId = randomUUID();
      const storageKey = `docs/${documentId}-${index}.pdf`;
      const payloadBuffer = Buffer.from(`${binaryHeader}${index}`, "utf8");
      const checksum = createHash("sha256").update(payloadBuffer).digest("hex");
      await env.R2.put(storageKey, payloadBuffer);

      await db.insert(documents).values({
        id: documentId,
        patientId,
        title: `Upload ${index + 1}`,
        documentType: "application/pdf",
        sourceType: "upload",
        storageKey,
        checksum,
        contentType: "application/pdf",
        sizeBytes: payloadBuffer.byteLength,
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
        sizeBytes: payloadBuffer.byteLength,
        ingestStrategy: "gemini_pdf",
        priority: "standard",
      });

      documentsToProcess.push({ documentId, jobId, message });
    }

    let concurrentCalls = 0;
    let peakConcurrency = 0;
    geminiMock.mockImplementation(async () => {
      concurrentCalls += 1;
      peakConcurrency = Math.max(peakConcurrency, concurrentCalls);
      await new Promise((resolve) => setTimeout(resolve, 5));
      concurrentCalls -= 1;
      return {
        markdown: "# Result\nFindings noted.",
        summary: "Burst document processed.",
        rawResponse: { id: "burst" },
        model: "gemini-3.5-flash",
        latencyMs: 120,
      };
    });

    const batch: MessageBatch<DocumentQueueMessage> = {
      queue: "documents",
      messages: documentsToProcess.map(({ message }) => ({
        id: randomUUID(),
        timestamp: new Date(),
        attempts: 0,
        body: message,
        ack() {},
        retry() {},
      })),
      metadata: {
        metrics: {
          backlogCount: documentsToProcess.length,
          backlogBytes: 0,
        },
      },
      ackAll() {},
      retryAll() {},
    };

    await docWorker.queue(batch, env, {
      waitUntil() {},
      passThroughOnException() {},
      props: {},
    });

    delete mutableEnv.DOC_WORKER_CONCURRENCY;

    expect(peakConcurrency).toBeLessThanOrEqual(2);
    expect(geminiMock).toHaveBeenCalledTimes(5);

    const statuses = await db
      .select({ status: documents.status })
      .from(documents);
    expect(statuses.every((row) => row.status === "ready")).toBe(true);
  });

  it("does not let an older job mark a document ready after a newer job exists", async () => {
    const { env, db } = context;
    const patientId = randomUUID();
    const documentId = randomUUID();
    const olderJobId = randomUUID();
    const newerJobId = randomUUID();
    const storageKey = `docs/${documentId}.pdf`;
    const now = new Date();
    const payload = Buffer.from(binaryHeader, "utf8");
    const checksum = createHash("sha256").update(payload).digest("hex");

    await env.R2.put(storageKey, payload);

    await db.insert(user).values({
      id: patientId,
      name: "Superseded Patient",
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
      title: "Superseded scan",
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

    await db.insert(documentProcessingJobs).values([
      {
        id: olderJobId,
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
      },
      {
        id: newerJobId,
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
        queuedAt: new Date(now.getTime() + 1_000),
        updatedAt: now,
        startedAt: null,
        completedAt: null,
      },
    ]);

    const message = createDocumentQueueMessage({
      jobId: olderJobId,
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

    await docWorker.queue(
      {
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
        metadata: {
          metrics: {
            backlogCount: 1,
            backlogBytes: 0,
          },
        },
        ackAll() {},
        retryAll() {},
      },
      env,
      {
        waitUntil() {},
        passThroughOnException() {},
        props: {},
      },
    );

    const [updatedDocument] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, documentId))
      .limit(1);
    const [updatedOlderJob] = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.id, olderJobId))
      .limit(1);

    expect(updatedDocument?.status).not.toBe("ready");
    expect(updatedOlderJob?.currentStage).toBe("superseded");
    expect(geminiMock).not.toHaveBeenCalled();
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
      metadata: {
        metrics: {
          backlogCount: 1,
          backlogBytes: 0,
        },
      },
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
    expect(docRecord?.status).toBe("manual_review");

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
      manualReviewReason: "extraction_error",
      manualReviewDetail: "rate limited",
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

  it("fails canonical follow-up jobs when runtime-v2 enqueue throws", async () => {
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const storageKey = `docs/${documentId}.pdf`;
    const payload = Buffer.from(binaryHeader, "utf8");
    const checksum = createHash("sha256").update(payload).digest("hex");
    const now = new Date();
    const failingQueue = {
      send: vi.fn().mockRejectedValue(new Error("queue unavailable")),
    } as unknown as Queue;
    const originalAiQueue = (context.env as Env & { AI_QUEUE?: Queue })
      .AI_QUEUE;

    try {
      (
        context.env as Env & { LLM_JOB_RUNTIME_V2_AI?: string }
      ).LLM_JOB_RUNTIME_V2_AI = "true";
      (context.env as Env & { AI_QUEUE?: Queue }).AI_QUEUE = failingQueue;

      await context.env.R2.put(storageKey, payload);
      geminiMock.mockResolvedValueOnce({
        markdown: "# Report\nStable disease noted.",
        summary: "Follow-up generation should fail cleanly.",
        rawResponse: { id: "mock-response" },
        model: "gemini-3.5-flash",
        latencyMs: 845,
        documentType: "Pathology report",
        documentTypeSource: "inline",
      });

      await context.db.insert(user).values({
        id: patientId,
        name: "Runtime V2 Follow-up Patient",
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

      await context.db.insert(documentProcessingJobs).values({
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
        metadata: {
          metrics: {
            backlogCount: 1,
            backlogBytes: 0,
          },
        },
        ackAll() {},
        retryAll() {},
      };

      await docWorker.queue(batch, context.env, {
        waitUntil() {},
        passThroughOnException() {},
        props: {},
      });

      const [canonicalJob] = await context.db
        .select()
        .from(llmJobs)
        .where(eq(llmJobs.patientId, patientId))
        .limit(1);
      const [legacyTask] = await context.db
        .select()
        .from(aiTasks)
        .where(eq(aiTasks.patientId, patientId))
        .limit(1);
      const metricPoints = context.metrics.drain();

      expect(canonicalJob?.status).toBe("queued");
      expect(canonicalJob?.lastError).toContain("queue unavailable");
      expect(legacyTask?.status).toBe("queued");
      expect(legacyTask?.lastError).toContain("queue unavailable");
      expect(
        metricPoints.some(
          (point) => point.indexes?.[0] === "doc:llm_job.enqueue_recovery",
        ),
      ).toBe(true);
    } finally {
      (context.env as Env & { AI_QUEUE?: Queue }).AI_QUEUE = originalAiQueue;
    }
  });

  it("leaves legacy follow-up tasks queued for sweeper recovery when enqueue throws", async () => {
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const storageKey = `docs/${documentId}.pdf`;
    const payload = Buffer.from(binaryHeader, "utf8");
    const checksum = createHash("sha256").update(payload).digest("hex");
    const now = new Date();
    const failingQueue = {
      send: vi.fn().mockRejectedValue(new Error("queue unavailable")),
    } as unknown as Queue;
    const originalAiQueue = (context.env as Env & { AI_QUEUE?: Queue })
      .AI_QUEUE;

    try {
      (
        context.env as Env & { LLM_JOB_RUNTIME_V2_AI?: string }
      ).LLM_JOB_RUNTIME_V2_AI = "false";
      (context.env as Env & { AI_QUEUE?: Queue }).AI_QUEUE = failingQueue;

      await context.env.R2.put(storageKey, payload);
      geminiMock.mockResolvedValueOnce({
        markdown: "# Report\nStable disease noted.",
        summary: "Follow-up generation should defer to sweeper.",
        rawResponse: { id: "mock-response" },
        model: "gemini-3.5-flash",
        latencyMs: 845,
        documentType: "Pathology report",
        documentTypeSource: "inline",
      });

      await context.db.insert(user).values({
        id: patientId,
        name: "Legacy Follow-up Patient",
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

      await context.db.insert(documentProcessingJobs).values({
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
        metadata: {
          metrics: {
            backlogCount: 1,
            backlogBytes: 0,
          },
        },
        ackAll() {},
        retryAll() {},
      };

      await docWorker.queue(batch, context.env, {
        waitUntil() {},
        passThroughOnException() {},
        props: {},
      });

      const [legacyTask] = await context.db
        .select()
        .from(aiTasks)
        .where(eq(aiTasks.patientId, patientId))
        .limit(1);

      expect(legacyTask?.status).toBe("queued");
      expect(legacyTask?.lastError).toContain("queue unavailable");
      expect(legacyTask?.startedAt).toBeNull();
      expect(legacyTask?.completedAt).toBeNull();
    } finally {
      (context.env as Env & { AI_QUEUE?: Queue }).AI_QUEUE = originalAiQueue;
    }
  });
});
