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
  onTestFinished,
  vi,
} from "vitest";
import {
  aiTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
  jobPaymentRecords,
  llmJobs,
  patientContextSnapshots,
  timelineEvents,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

const geminiMock = vi.fn();
const structuredExtractionMock = vi.fn();
class MockGeminiError extends Error {
  status?: number;
  providerDiagnostics?: {
    provider: "google";
    operation: "generate_content";
    status?: number;
    reason?: string;
  };

  constructor(
    message: string,
    options: {
      status?: number;
      providerDiagnostics?: MockGeminiError["providerDiagnostics"];
    } = {},
  ) {
    super(message);
    this.status = options.status;
    this.providerDiagnostics = options.providerDiagnostics;
  }
}

vi.mock("@workers/doc/gemini", () => ({
  generateGeminiMarkdown: geminiMock,
  GeminiExtractionError: MockGeminiError,
}));

vi.mock("~/lib/documents/structured-extraction", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("~/lib/documents/structured-extraction")
    >();
  return {
    ...actual,
    extractStructuredInsights: structuredExtractionMock,
  };
});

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
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(jobPaymentRecords).run();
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
      clinicalImplications: "Review the dated finding with the care team.",
      documentDate: "2026-05-01",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
      dateReview: {
        usedFallbackCount: 0,
        omittedLabResultsMissingDate: 0,
        omittedTimelineEventsMissingDate: 0,
        needsDateReview: false,
      },
      entities: { diagnoses: [], treatments: [], medications: [] },
      labResults: [],
      biomarkers: [],
      timelineEvents: [
        {
          eventType: "test",
          eventDate: "2026-05-01",
          eventDateSource: "entry_date",
          eventDateConfidence: "high",
          eventDateNote: null,
          title: "Document finding",
          description: "Dated clinical finding extracted from the document.",
        },
      ],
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
      model: "gemini-4-hydrogen",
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
      get exports(): never {
        throw new Error("unused test execution exports");
      },
      get tracing(): never {
        throw new Error("unused test execution tracing");
      },
      abort() {},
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
    expect(insight?.markdown).toBeNull();
    expect(insight?.extractedText).toBeNull();
    expect(insight?.markdownStorageKey).toMatch(
      new RegExp(`^insights/${patientId}/${documentId}/${jobId}/.+\\.md$`),
    );
    expect(insight?.extractedTextStorageKey).toMatch(
      new RegExp(`^insights/${patientId}/${documentId}/${jobId}/.+\\.txt$`),
    );
    await expect(
      env.R2.get(insight?.markdownStorageKey ?? ""),
    ).resolves.toMatchObject({
      key: insight?.markdownStorageKey,
    });
    await expect(
      (await env.R2.get(insight?.markdownStorageKey ?? ""))?.text(),
    ).resolves.toContain("# Report");
    await expect(
      (await env.R2.get(insight?.extractedTextStorageKey ?? ""))?.text(),
    ).resolves.toContain("Stable disease noted.");
    expect(insight?.artifactMetadata).toContain('"storage":"r2"');
    expect(insight?.extractionMethod).toBe("gemini_pdf");

    const [snapshot] = await db
      .select()
      .from(patientContextSnapshots)
      .where(eq(patientContextSnapshots.patientId, patientId))
      .limit(1);
    expect(snapshot?.documentCount).toBe(1);
    expect(snapshot?.summary).toContain(
      "Patient remains stable with current therapy.",
    );

    const metadata = insight?.insightMetadata
      ? (JSON.parse(insight.insightMetadata) as Record<string, unknown>)
      : {};
    expect(metadata).toMatchObject({
      schemaVersion: 1,
      contentType: "application/pdf",
      textual: true,
      ingestStrategy: "gemini_pdf",
      needsManualReview: false,
    });
    const extractionMetadata = insight?.extractionMetadata
      ? (JSON.parse(insight.extractionMetadata) as Record<string, unknown>)
      : {};
    expect(extractionMetadata).toMatchObject({
      schemaVersion: 1,
      model: "gemini-4-hydrogen",
      latencyMs: 845,
      ingestStrategy: "gemini_pdf",
      dateValidation: {
        omittedLabResultsMissingDate: 0,
        omittedTimelineEventsMissingDate: 0,
        repairAttempts: 0,
        appliedCorrections: 0,
      },
    });
    expect(structuredExtractionMock).toHaveBeenCalledWith(
      expect.objectContaining({
        fallbackDate: null,
      }),
    );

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
      model: "gemini-4-hydrogen",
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
      get exports(): never {
        throw new Error("unused test execution exports");
      },
      get tracing(): never {
        throw new Error("unused test execution tracing");
      },
      abort() {},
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

  it.each([2, 10])(
    "processes a batch of five with a concurrency limit of %i",
    async (concurrency) => {
      const { env, db } = context;
      const mutableEnv = env as unknown as Record<string, unknown>;
      mutableEnv.DOC_WORKER_CONCURRENCY = String(concurrency);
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
        const checksum = createHash("sha256")
          .update(payloadBuffer)
          .digest("hex");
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
      const expectedConcurrency = Math.min(5, concurrency);
      let releaseExtractions = () => {};
      const extractionGate = new Promise<void>((resolve) => {
        releaseExtractions = resolve;
      });
      geminiMock.mockImplementation(async () => {
        concurrentCalls += 1;
        peakConcurrency = Math.max(peakConcurrency, concurrentCalls);
        if (concurrentCalls === expectedConcurrency) {
          releaseExtractions();
        }
        await extractionGate;
        concurrentCalls -= 1;
        return {
          markdown: "# Result\nFindings noted.",
          summary: "Burst document processed.",
          rawResponse: { id: "burst" },
          model: "gemini-4-hydrogen",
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
          ack: vi.fn(),
          retry: vi.fn(),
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
        get exports(): never {
          throw new Error("unused test execution exports");
        },
        get tracing(): never {
          throw new Error("unused test execution tracing");
        },
        abort() {},
      });

      delete mutableEnv.DOC_WORKER_CONCURRENCY;

      expect(peakConcurrency).toBe(expectedConcurrency);
      expect(geminiMock).toHaveBeenCalledTimes(5);
      for (const message of batch.messages) {
        expect(message.ack).toHaveBeenCalledOnce();
        expect(message.retry).not.toHaveBeenCalled();
      }

      const statuses = await db
        .select({ status: documents.status })
        .from(documents);
      expect(statuses.every((row) => row.status === "ready")).toBe(true);
    },
  );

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
        get exports(): never {
          throw new Error("unused test execution exports");
        },
        get tracing(): never {
          throw new Error("unused test execution tracing");
        },
        abort() {},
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

  it("defers duplicate deliveries for jobs already claimed by another consumer", async () => {
    const { env, db } = context;
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const storageKey = `docs/${documentId}.pdf`;
    // D1 stores this lease in whole seconds. Keep setup and delivery at
    // the same instant so a clock tick cannot shorten the expected delay.
    vi.useFakeTimers({ toFake: ["Date"], now: Date.UTC(2026, 11, 17, 12) });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const now = new Date();
    const payload = Buffer.from(binaryHeader, "utf8");
    const checksum = createHash("sha256").update(payload).digest("hex");

    await env.R2.put(storageKey, payload);

    await db.insert(user).values({
      id: patientId,
      name: "Duplicate Delivery Patient",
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
      title: "Duplicate delivery scan",
      documentType: "application/pdf",
      sourceType: "upload",
      storageKey,
      checksum,
      contentType: "application/pdf",
      sizeBytes: payload.byteLength,
      language: "en",
      status: "processing",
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
      status: "processing",
      currentStage: "content_ingestion",
      priority: "standard",
      attempts: 2,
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
      startedAt: now,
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
    const ack = vi.fn();
    const retry = vi.fn();

    await docWorker.queue(
      {
        queue: "documents",
        messages: [
          {
            id: randomUUID(),
            timestamp: new Date(),
            attempts: 0,
            body: message,
            ack,
            retry,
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
        get exports(): never {
          throw new Error("unused test execution exports");
        },
        get tracing(): never {
          throw new Error("unused test execution tracing");
        },
        abort() {},
      },
    );

    const [job] = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.id, jobId))
      .limit(1);
    const insights = await db.select().from(documentInsights);

    expect(geminiMock).not.toHaveBeenCalled();
    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledWith({ delaySeconds: 1800 });
    expect(job?.status).toBe("processing");
    expect(job?.attempts).toBe(2);
    expect(insights).toHaveLength(0);
  });

  it("reclaims stale processing jobs on redelivery after a post-claim crash", async () => {
    const { env, db } = context;
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const storageKey = `docs/${documentId}.pdf`;
    const now = new Date();
    const staleStartedAt = new Date(now.getTime() - 31 * 60_000);
    const payload = Buffer.from(binaryHeader, "utf8");
    const checksum = createHash("sha256").update(payload).digest("hex");

    await env.R2.put(storageKey, payload);

    geminiMock.mockResolvedValueOnce({
      markdown: "# Result\nRecovered after crash.",
      summary: "Document recovered after stale processing claim.",
      rawResponse: { id: "stale-processing-reclaim" },
      model: "gemini-4-hydrogen",
      latencyMs: 120,
    });

    await db.insert(user).values({
      id: patientId,
      name: "Stale Processing Patient",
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
      title: "Stale processing scan",
      documentType: "application/pdf",
      sourceType: "upload",
      storageKey,
      checksum,
      contentType: "application/pdf",
      sizeBytes: payload.byteLength,
      language: "en",
      status: "processing",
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
      status: "processing",
      currentStage: "content_ingestion",
      priority: "standard",
      attempts: 2,
      maxAttempts: 5,
      lastError: null,
      traceId: randomUUID(),
      payload: JSON.stringify({
        checksum,
        contentType: "application/pdf",
        ingestStrategy: "gemini_pdf",
      }),
      queuedAt: now,
      updatedAt: staleStartedAt,
      startedAt: staleStartedAt,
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
    const ack = vi.fn();
    const retry = vi.fn();

    await docWorker.queue(
      {
        queue: "documents",
        messages: [
          {
            id: randomUUID(),
            timestamp: new Date(),
            attempts: 1,
            body: message,
            ack,
            retry,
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
        get exports(): never {
          throw new Error("unused test execution exports");
        },
        get tracing(): never {
          throw new Error("unused test execution tracing");
        },
        abort() {},
      },
    );

    const [updatedDocument] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, documentId))
      .limit(1);
    const [updatedJob] = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.id, jobId))
      .limit(1);

    expect(geminiMock).toHaveBeenCalledTimes(1);
    expect(ack).toHaveBeenCalledTimes(1);
    expect(retry).not.toHaveBeenCalled();
    expect(updatedDocument?.status).toBe("ready");
    expect(updatedJob).toMatchObject({
      status: "completed",
      currentStage: "completed",
      attempts: 3,
    });
  });

  it("requeues retryable failures so retried deliveries can claim the job", async () => {
    const { env, db } = context;
    const mutableEnv = env as unknown as {
      DOC_STRUCTURED_ATTEMPTS?: string;
    };
    mutableEnv.DOC_STRUCTURED_ATTEMPTS = "1";
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const storageKey = `docs/${documentId}.pdf`;
    const now = new Date();
    const payload = Buffer.from(binaryHeader, "utf8");
    const checksum = createHash("sha256").update(payload).digest("hex");

    await env.R2.put(storageKey, payload);

    geminiMock.mockResolvedValueOnce({
      markdown: "# Result\nFindings noted.",
      summary: "Document processed before retryable failure.",
      rawResponse: { id: "retryable-failure" },
      model: "gemini-4-hydrogen",
      latencyMs: 120,
    });
    structuredExtractionMock.mockRejectedValueOnce(
      new Error("temporary structured failure"),
    );

    await db.insert(user).values({
      id: patientId,
      name: "Retryable Failure Patient",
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
      title: "Retryable failure scan",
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
    const ack = vi.fn();
    const retry = vi.fn();

    try {
      await docWorker.queue(
        {
          queue: "documents",
          messages: [
            {
              id: randomUUID(),
              timestamp: new Date(),
              attempts: 0,
              body: message,
              ack,
              retry,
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
          get exports(): never {
            throw new Error("unused test execution exports");
          },
          get tracing(): never {
            throw new Error("unused test execution tracing");
          },
          abort() {},
        },
      );
    } finally {
      delete mutableEnv.DOC_STRUCTURED_ATTEMPTS;
    }

    const [job] = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.id, jobId))
      .limit(1);

    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledWith({ delaySeconds: 30 });
    expect(job).toMatchObject({
      status: "queued",
      currentStage: "queued",
      attempts: 1,
      lastError: "Structured extraction failed",
    });
  });

  it("marks stale jobs superseded and refunds reserved payment after mid-flight supersession", async () => {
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
      name: "Mid-flight Superseded Patient",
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
      title: "Mid-flight superseded scan",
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
    });

    await db.insert(jobPaymentRecords).values({
      id: randomUUID(),
      userId: patientId,
      serviceType: "document_ingestion",
      jobId: olderJobId,
      paymentStatus: "reserved",
      reservationTransactionId: null,
      creditsCharged: 1,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    geminiMock.mockImplementationOnce(async () => {
      const staleMarkdownKey = `insights/${patientId}/${documentId}/${olderJobId}.md`;
      const staleExtractedTextKey = `insights/${patientId}/${documentId}/${olderJobId}.txt`;
      await env.R2.put(staleMarkdownKey, "stale markdown artifact");
      await env.R2.put(staleExtractedTextKey, "stale extracted artifact");
      await db.insert(documentProcessingJobs).values({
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
        updatedAt: new Date(now.getTime() + 1_000),
        startedAt: null,
        completedAt: null,
      });
      await db.insert(documentInsights).values({
        jobId: olderJobId,
        documentId,
        patientId,
        summary: "Stale insight should be cleaned up.",
        clinicalImplications: null,
        highlights: null,
        extractedText: "stale",
        markdown: "stale",
        extractionMethod: "gemini_pdf",
        extractionMetadata: null,
        insightMetadata: null,
        markdownStorageKey: staleMarkdownKey,
        extractedTextStorageKey: staleExtractedTextKey,
        artifactMetadata: JSON.stringify({ storage: "r2" }),
        tokenCount: 1,
        reviewedAt: null,
        reviewedBy: null,
        createdAt: new Date(now.getTime() + 1_000),
        updatedAt: new Date(now.getTime() + 1_000),
      });
      await db.insert(timelineEvents).values({
        id: randomUUID(),
        patientId,
        documentId,
        sourceJobId: olderJobId,
        eventType: "test",
        eventDate: "2026-06-01",
        title: "Stale event",
        description: "Should be cleaned up.",
        metadata: null,
        createdAt: new Date(now.getTime() + 1_000),
        updatedAt: new Date(now.getTime() + 1_000),
      });
      return {
        markdown: "# Result\nFindings noted.",
        summary: "Older document processed after supersession.",
        documentType: "Older superseded report",
        documentTypeSource: "inline",
        rawResponse: { id: "mid-flight-superseded" },
        model: "gemini-4-hydrogen",
        latencyMs: 120,
      };
    });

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
        get exports(): never {
          throw new Error("unused test execution exports");
        },
        get tracing(): never {
          throw new Error("unused test execution tracing");
        },
        abort() {},
      },
    );

    const [updatedOlderJob] = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.id, olderJobId))
      .limit(1);
    const [updatedDocument] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, documentId))
      .limit(1);
    const [payment] = await db
      .select()
      .from(jobPaymentRecords)
      .where(eq(jobPaymentRecords.jobId, olderJobId))
      .limit(1);
    const staleInsights = await db
      .select()
      .from(documentInsights)
      .where(eq(documentInsights.jobId, olderJobId));
    const staleEvents = await db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.sourceJobId, olderJobId));
    const staleMarkdownKey = `insights/${patientId}/${documentId}/${olderJobId}.md`;
    const staleExtractedTextKey = `insights/${patientId}/${documentId}/${olderJobId}.txt`;

    expect(updatedOlderJob).toMatchObject({
      status: "completed",
      currentStage: "superseded",
    });
    expect(updatedDocument?.documentType).toBe("application/pdf");
    expect(payment?.paymentStatus).toBe("refunded");
    // Supersession excludes these sources from current reads; historical
    // references and original bytes remain available for review.
    expect(staleInsights).toHaveLength(1);
    expect(staleEvents).toHaveLength(1);
    await expect(env.R2.head(staleMarkdownKey)).resolves.not.toBeNull();
    await expect(env.R2.head(staleExtractedTextKey)).resolves.not.toBeNull();
    expect(context.queues.ai.drain()).toHaveLength(0);
  });

  it("does not charge stale manual-review jobs after mid-flight supersession", async () => {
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
      name: "Manual Review Superseded Patient",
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
      title: "Manual review superseded scan",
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
    });

    await db.insert(jobPaymentRecords).values({
      id: randomUUID(),
      userId: patientId,
      serviceType: "document_ingestion",
      jobId: olderJobId,
      paymentStatus: "reserved",
      reservationTransactionId: null,
      creditsCharged: 1,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    geminiMock.mockImplementationOnce(async () => {
      await db.insert(documentProcessingJobs).values({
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
        updatedAt: new Date(now.getTime() + 1_000),
        startedAt: null,
        completedAt: null,
      });
      throw new MockGeminiError("rate limited after supersession");
    });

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
        get exports(): never {
          throw new Error("unused test execution exports");
        },
        get tracing(): never {
          throw new Error("unused test execution tracing");
        },
        abort() {},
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
    const [payment] = await db
      .select()
      .from(jobPaymentRecords)
      .where(eq(jobPaymentRecords.jobId, olderJobId))
      .limit(1);

    expect(updatedDocument?.status).not.toBe("manual_review");
    expect(updatedOlderJob).toMatchObject({
      status: "completed",
      currentStage: "superseded",
    });
    expect(payment?.paymentStatus).toBe("refunded");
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
    const safeProviderFailure =
      "Gemini content generation failed (status 429; reason RESOURCE_EXHAUSTED)";
    geminiMock.mockRejectedValueOnce(
      new MockGeminiError(safeProviderFailure, {
        status: 429,
        providerDiagnostics: {
          provider: "google",
          operation: "generate_content",
          status: 429,
          reason: "RESOURCE_EXHAUSTED",
        },
      }),
    );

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
      get exports(): never {
        throw new Error("unused test execution exports");
      },
      get tracing(): never {
        throw new Error("unused test execution tracing");
      },
      abort() {},
    });

    const [jobRecord] = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.id, jobId))
      .limit(1);
    expect(jobRecord?.status).toBe("needs_manual_review");
    expect(jobRecord?.lastError).toBe(safeProviderFailure);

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
      schemaVersion: 1,
      needsManualReview: true,
      manualReviewReason: "extraction_error",
      manualReviewDetail: safeProviderFailure,
      textual: false,
    });

    const extractionMetadata = insight?.extractionMetadata
      ? (JSON.parse(insight.extractionMetadata) as Record<string, unknown>)
      : {};
    expect(extractionMetadata).toMatchObject({
      schemaVersion: 1,
      error: safeProviderFailure,
      ingestStrategy: "gemini_pdf",
      providerError: {
        provider: "google",
        operation: "generate_content",
        status: 429,
        reason: "RESOURCE_EXHAUSTED",
      },
    });

    const aiMessages = context.queues.ai.drain() as AiQueueMessage[];
    expect(aiMessages).toHaveLength(0);
  });

  it("keeps canonical follow-up dispatch recoverable when queue delivery fails", async () => {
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
        model: "gemini-4-hydrogen",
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
        get exports(): never {
          throw new Error("unused test execution exports");
        },
        get tracing(): never {
          throw new Error("unused test execution tracing");
        },
        abort() {},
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
      expect(canonicalJob?.lastError).toBeNull();
      expect(canonicalJob?.lastDispatchError).toBe("queue_send_failed");
      expect(canonicalJob?.queueEnqueuedAt).toBeNull();
      expect(canonicalJob?.dispatchAttempts).toBe(1);
      expect(legacyTask?.status).toBe("queued");
      expect(legacyTask?.lastError).toBeNull();
      expect(
        metricPoints.some(
          (point) => point.indexes?.[0] === "doc:llm_job.dispatch_pending",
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
        model: "gemini-4-hydrogen",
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
        get exports(): never {
          throw new Error("unused test execution exports");
        },
        get tracing(): never {
          throw new Error("unused test execution tracing");
        },
        abort() {},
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
