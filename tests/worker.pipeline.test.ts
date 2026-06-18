import { createHash, randomUUID } from "node:crypto";
import type { AiWorkerEnv } from "@workers/ai";
import type { ApiWorkerEnv } from "@workers/api";
import type { DocumentWorkerEnv } from "@workers/doc";
import {
  type AiQueueMessage,
  assertAiQueueMessage,
  assertDocumentMessage,
  assertLlmJobQueueMessage,
  type DocumentQueueMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import type { MockInstance } from "vitest";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import adminDefaults from "~/lib/auth/admin-defaults.json";
import {
  aiTaskOutputs,
  biomarkerResults,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  llmJobs,
  timelineEvents,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

const pipelineGeminiMock = vi.fn();
const structuredExtractionMock = vi.fn();
class PipelineGeminiError extends Error {}

vi.mock("@workers/doc/gemini", () => ({
  generateGeminiMarkdown: pipelineGeminiMock,
  GeminiExtractionError: PipelineGeminiError,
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

type ApiWorkerModule = typeof import("@workers/api");
type DocWorkerModule = typeof import("@workers/doc");
type AiWorkerModule = typeof import("@workers/ai");

function createExecutionContext() {
  const tasks: Promise<unknown>[] = [];
  const execution: ExecutionContext & { flush(): Promise<void> } = {
    waitUntil(promise: Promise<unknown>) {
      tasks.push(promise);
    },
    passThroughOnException() {
      // noop in tests
    },
    async flush() {
      await Promise.all(tasks);
    },
  } as ExecutionContext & { flush(): Promise<void> };
  return execution;
}

function createMessageBatch<T>(items: T[]): MessageBatch<T> {
  return {
    queue: "test-queue",
    messages: items.map((body) => ({
      id: randomUUID(),
      timestamp: new Date(),
      attempts: 0,
      body,
      ack() {},
      retry() {},
    })),
    metadata: {
      metrics: {
        backlogCount: items.length,
        backlogBytes: 0,
      },
    },
    ackAll() {},
    retryAll() {},
  } as MessageBatch<T>;
}

describe("worker mesh integration", () => {
  let fetchSpy: MockInstance | null = null;
  let env: Awaited<ReturnType<typeof createTestContext>>["env"];
  let db: Awaited<ReturnType<typeof createTestContext>>["db"];
  let queues: Awaited<ReturnType<typeof createTestContext>>["queues"];
  let dispose: () => void;
  let apiWorker: ApiWorkerModule["default"];
  let docWorker: DocWorkerModule["default"];
  let aiWorker: AiWorkerModule["default"];

  beforeEach(() => {
    const labResults = [
      {
        type: "numeric" as const,
        name: "CA 19-9",
        value: 45.2,
        unit: "U/mL",
        observedAt: "2025-01-15",
        observedAtSource: "entry_date" as const,
        observedAtConfidence: "high" as const,
        observedAtNote: null,
        category: "cancer_biomarker" as const,
        relevanceReasons: ["outside_range", "oncology_relevant"] as const,
        sourcePanel: "Tumor markers",
        clinicalNote: "Above range",
      },
    ];
    const structuredSample = {
      clinicalImplications: "Key findings summarised.",
      documentDate: "2025-01-10",
      documentDateSource: "document_date" as const,
      documentDateConfidence: "high" as const,
      documentDateNote: null,
      entities: {
        diagnoses: ["Invasive ductal carcinoma"],
        treatments: ["Adjuvant chemotherapy"],
        medications: ["Letrozole"],
      },
      labResults,
      biomarkers: labResults,
      timelineEvents: [
        {
          eventType: "diagnosis",
          eventDate: "2025-01-10",
          eventDateSource: "entry_date" as const,
          eventDateConfidence: "high" as const,
          eventDateNote: null,
          title: "Pathology confirmation",
          description: "Confirmed invasive ductal carcinoma of the breast.",
        },
      ],
    };
    structuredExtractionMock.mockReset();
    structuredExtractionMock.mockResolvedValue(structuredSample);
    const fetchHost = globalThis as unknown as { fetch: typeof fetch };
    fetchSpy = vi.spyOn(fetchHost, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: "Mocked Gemini summary generated for integration testing.",
                  },
                ],
              },
            },
          ],
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      ),
    );
  });

  afterEach(() => {
    fetchSpy?.mockRestore();
    fetchSpy = null;
  });

  beforeAll(async () => {
    const context = await createTestContext();
    env = context.env;
    db = context.db;
    queues = context.queues;
    dispose = context.dispose;
    (globalThis as Record<string, unknown>).__CLOUDFLARE_ENV__ = env;

    const apiModule = (await import("@workers/api")) as ApiWorkerModule;
    const docModule = (await import("@workers/doc")) as DocWorkerModule;
    const aiModule = (await import("@workers/ai")) as AiWorkerModule;

    apiWorker = apiModule.default;
    docWorker = docModule.default;
    aiWorker = aiModule.default;
  });

  afterAll(() => {
    delete (globalThis as Record<string, unknown>).__CLOUDFLARE_ENV__;
    dispose?.();
  });

  it("processes a document ingestion roundtrip", async () => {
    const sampleDocumentBody = Array.from(
      { length: 40 },
      (_, index) =>
        `Section ${index + 1}: Patient exhibits stable vitals with therapy adjustment notes.`,
    ).join("\n\n");
    const encoder = new TextEncoder();
    const documentBytes = encoder.encode(sampleDocumentBody);
    const checksum =
      "45dbede5b81f1f38c8084f9ce010c47a5f8479c769e4aa8764f9715bd2b3c3fb";

    const documentPayload = {
      patientId: "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ",
      title: "Oncology Report 2025-01-14.pdf",
      documentType: "clinical_report",
      storageKey: "documents/patient-1/report.pdf",
      checksum,
      contentType: "application/pdf",
      sizeBytes: documentBytes.byteLength,
      priority: "standard" as const,
      uploadedBy: adminDefaults.id,
      metadata: { notes: "Initial upload" },
    };
    const contextDocumentId = randomUUID();
    const contextNow = new Date("2026-03-09T12:00:00Z");

    await env.R2.put(documentPayload.storageKey, sampleDocumentBody);
    await db.insert(documents).values({
      id: contextDocumentId,
      patientId: documentPayload.patientId,
      title: "Prior uploaded lab report",
      documentType: "clinical_report",
      storageKey: `documents/${documentPayload.patientId}/${contextDocumentId}.pdf`,
      checksum: createHash("sha256")
        .update(`context-${contextDocumentId}`)
        .digest("hex"),
      contentType: "application/pdf",
      sizeBytes: 128,
      status: "ready",
      uploadedBy: adminDefaults.id,
      uploadedAt: contextNow,
      createdAt: contextNow,
      updatedAt: contextNow,
    });
    await db.insert(timelineEvents).values({
      id: randomUUID(),
      patientId: documentPayload.patientId,
      documentId: contextDocumentId,
      sourceJobId: null,
      eventType: "test",
      eventDate: "2026-03-09",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: "No body date; using upload date.",
      title: "Uploaded lab report",
      description: "Prior low-confidence upload fallback.",
      metadata: null,
      createdAt: contextNow,
      updatedAt: contextNow,
    });
    await db.insert(biomarkerResults).values({
      id: randomUUID(),
      patientId: documentPayload.patientId,
      documentId: contextDocumentId,
      sourceJobId: null,
      biomarker: "CEA",
      resultType: "numeric",
      value: 6.1,
      stringValue: null,
      unit: "ng/mL",
      referenceMin: null,
      referenceMax: 5,
      isFlagged: true,
      observedAt: "2026-03-09",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: "No body date; using upload date.",
      category: "cancer_biomarker",
      relevanceReasons: JSON.stringify(["oncology_relevant"]),
      sourcePanel: "Tumor markers",
      clinicalNote: null,
      createdAt: contextNow,
      updatedAt: contextNow,
    });
    await db.insert(timelineEvents).values({
      id: randomUUID(),
      patientId: documentPayload.patientId,
      documentId: contextDocumentId,
      sourceJobId: null,
      eventType: "scan",
      eventDate: "2025-01-15",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
      title: "Confirmed clinical scan",
      description: "Known clinical date from report body.",
      metadata: null,
      createdAt: contextNow,
      updatedAt: contextNow,
    });
    await db.insert(biomarkerResults).values({
      id: randomUUID(),
      patientId: documentPayload.patientId,
      documentId: contextDocumentId,
      sourceJobId: null,
      biomarker: "CEA",
      resultType: "numeric",
      value: 6.1,
      stringValue: null,
      unit: "ng/mL",
      referenceMin: null,
      referenceMax: 5,
      isFlagged: true,
      observedAt: "2025-01-15",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
      category: "cancer_biomarker",
      relevanceReasons: JSON.stringify(["oncology_relevant"]),
      sourcePanel: "Tumor markers",
      clinicalNote: "Above range",
      createdAt: contextNow,
      updatedAt: contextNow,
    });
    pipelineGeminiMock.mockResolvedValueOnce({
      markdown: "# Oncology Report\nStable therapy plan.",
      summary: "Assistant Quick Take: therapy stable, monitor labs.",
      rawResponse: { id: "integration-test" },
      model: "gemini-3.5-flash",
      latencyMs: 1200,
      documentType: "Pathology report",
      documentTypeSource: "inline",
    });

    const request = new Request("https://api.test/v1/documents", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer test-token",
      },
      body: JSON.stringify(documentPayload),
    });

    const execution = createExecutionContext();
    const response = await apiWorker.fetch(
      request,
      env as unknown as ApiWorkerEnv,
      execution,
    );
    await execution.flush();

    expect(response.status).toBe(201);
    const body = (await response.json()) as {
      documentId: string;
      jobId: string;
    };
    expect(body.documentId).toBeDefined();
    expect(body.jobId).toBeDefined();

    const documentMessages = queues.document
      .drain()
      .map((message) => assertDocumentMessage(message));
    expect(documentMessages).toHaveLength(1);

    const docBatch = createMessageBatch<DocumentQueueMessage>(documentMessages);
    await docWorker.queue(
      docBatch,
      env as unknown as DocumentWorkerEnv,
      createExecutionContext(),
    );

    const aiMessages = queues.ai
      .drain()
      .map((message) => assertAiQueueMessage(message));
    expect(aiMessages).toHaveLength(1);
    const aiMessage = aiMessages[0];
    if (!aiMessage) {
      throw new Error("AI queue did not receive a message");
    }

    const aiBatch = createMessageBatch<AiQueueMessage>(aiMessages);
    await aiWorker.queue(
      aiBatch,
      env as unknown as AiWorkerEnv,
      createExecutionContext(),
    );

    const [dbDocument] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, body.documentId));
    expect(dbDocument?.status).toBe("ready");
    expect(JSON.parse(dbDocument?.metadata ?? "{}")).toMatchObject({
      schemaVersion: 1,
      notes: "Initial upload",
    });

    const [jobRecord] = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.id, body.jobId));
    expect(jobRecord?.status).toBe("completed");

    const [insight] = await db
      .select()
      .from(documentInsights)
      .where(eq(documentInsights.documentId, body.documentId));
    expect(insight?.summary).toBe(
      "Assistant Quick Take: therapy stable, monitor labs.",
    );
    expect(insight?.clinicalImplications).toBe("Key findings summarised.");
    expect(insight?.markdown).toBeNull();
    expect(insight?.extractedText).toBeNull();
    expect(insight?.markdownStorageKey).toMatch(
      new RegExp(
        `^insights/${documentPayload.patientId}/${body.documentId}/${body.jobId}/.+\\.md$`,
      ),
    );
    expect(insight?.extractedTextStorageKey).toMatch(
      new RegExp(
        `^insights/${documentPayload.patientId}/${body.documentId}/${body.jobId}/.+\\.txt$`,
      ),
    );
    await expect(
      (await env.R2.get(insight?.markdownStorageKey ?? ""))?.text(),
    ).resolves.toContain("# Oncology Report");
    await expect(
      (await env.R2.get(insight?.extractedTextStorageKey ?? ""))?.text(),
    ).resolves.toContain("Stable therapy plan.");
    expect(insight?.artifactMetadata).toContain('"storage":"r2"');
    expect(insight?.tokenCount).toBeGreaterThan(0);
    const insightMeta = JSON.parse(insight?.insightMetadata ?? "{}") as {
      chunkManifest?: Array<{ id: string }>;
      chunkCount?: number;
      schemaVersion?: number;
    };
    expect(insightMeta.schemaVersion).toBe(1);
    expect(insightMeta.chunkCount).toBeGreaterThan(0);
    expect(insightMeta.chunkManifest?.length).toBeGreaterThan(0);

    const timelineRows = await db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, body.documentId));
    expect(timelineRows).toHaveLength(1);
    expect(timelineRows[0]?.eventType).toBe("diagnosis");

    const biomarkerRows = await db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, body.documentId));
    expect(biomarkerRows).toHaveLength(1);
    expect(biomarkerRows[0]?.biomarker).toBe("CA 19-9");

    const entityRows = await db
      .select()
      .from(documentEntities)
      .where(eq(documentEntities.documentId, body.documentId));
    expect(entityRows).toHaveLength(3);

    const [taskOutput] = await db
      .select()
      .from(aiTaskOutputs)
      .where(eq(aiTaskOutputs.taskId, aiMessage.taskId));
    expect(taskOutput?.artifactType).toBe("summary");
    const taskResult = JSON.parse(taskOutput?.result ?? "{}") as {
      summary?: string;
      cached?: boolean;
    };
    expect(taskResult.summary).toContain("Mocked Gemini summary");

    const getRequest = new Request(
      `https://api.test/v1/documents/${body.documentId}`,
    );
    getRequest.headers.set("authorization", "Bearer test-token");
    const getResponse = await apiWorker.fetch(
      getRequest,
      env as unknown as ApiWorkerEnv,
      createExecutionContext(),
    );
    expect(getResponse.status).toBe(200);
    const documentDetail = (await getResponse.json()) as {
      document: { metadata: Record<string, unknown>; status: string };
      insight: {
        extractionMetadata: Record<string, unknown>;
        insightMetadata: Record<string, unknown>;
        summary: string;
      };
    };
    expect(documentDetail.document.status).toBe("ready");
    expect(documentDetail.document.metadata).toMatchObject({
      schemaVersion: 1,
      notes: "Initial upload",
    });
    expect(documentDetail.insight.summary).toBe(
      "Assistant Quick Take: therapy stable, monitor labs.",
    );
    expect(documentDetail.insight.insightMetadata).toMatchObject({
      schemaVersion: 1,
      ingestStrategy: "gemini_pdf",
    });
    expect(documentDetail.insight.extractionMetadata).toMatchObject({
      schemaVersion: 1,
      model: "gemini-3.5-flash",
    });
    expect(structuredExtractionMock).toHaveBeenCalledWith(
      expect.objectContaining({
        documentTitle: "Oncology Report 2025-01-14.pdf",
        fallbackDate: { value: "2025-01-14", source: "title_date" },
        existingContext: expect.objectContaining({
          biomarkerSignatures: expect.arrayContaining([
            expect.objectContaining({
              name: "CEA",
              date: "2026-03-09",
              dateSource: "upload_date",
              dateConfidence: "low",
            }),
          ]),
          timelineSignatures: expect.arrayContaining([
            expect.objectContaining({
              type: "test",
              date: "2026-03-09",
              dateSource: "upload_date",
              dateConfidence: "low",
              title: "Uploaded lab report",
            }),
          ]),
        }),
      }),
    );
    const structuredInput = structuredExtractionMock.mock.calls[0]?.[0] as
      | {
          existingContext?: {
            biomarkerSignatures: Array<{
              name: string | null;
              date: string | null;
            }>;
            timelineSignatures: Array<{
              title: string | null;
              date: string | null;
            }>;
          };
        }
      | undefined;
    const existingContext = structuredInput?.existingContext;
    if (!existingContext) {
      throw new Error("Expected structured extraction context to be passed");
    }
    expect(
      existingContext.biomarkerSignatures
        .filter(
          (signature) =>
            signature.name === "CEA" &&
            (signature.date === "2025-01-15" ||
              signature.date === "2026-03-09"),
        )
        .map((signature) => signature.date),
    ).toEqual(["2025-01-15", "2026-03-09"]);
    expect(
      existingContext.timelineSignatures
        .filter(
          (signature) =>
            signature.title === "Confirmed clinical scan" ||
            signature.title === "Uploaded lab report",
        )
        .map((signature) => signature.title),
    ).toEqual(["Confirmed clinical scan", "Uploaded lab report"]);
  });

  it("versions API document failure status when enqueue fails", async () => {
    const sampleDocumentBody = "Document enqueue failure regression.";
    const encoder = new TextEncoder();
    const documentBytes = encoder.encode(sampleDocumentBody);
    const checksum = createHash("sha256")
      .update(`${sampleDocumentBody}:${randomUUID()}`)
      .digest("hex");
    const storageKey = `documents/${randomUUID()}/enqueue-failure.pdf`;

    await env.R2.put(storageKey, sampleDocumentBody);
    const sendSpy = vi
      .spyOn(queues.document, "send")
      .mockRejectedValueOnce(new Error("queue unavailable"));

    try {
      const response = await apiWorker.fetch(
        new Request("https://api.test/v1/documents", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: "Bearer test-token",
          },
          body: JSON.stringify({
            patientId: "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ",
            title: "Enqueue Failure",
            documentType: "clinical_report",
            storageKey,
            checksum,
            contentType: "application/pdf",
            sizeBytes: documentBytes.byteLength,
            priority: "standard",
            uploadedBy: adminDefaults.id,
          }),
        }),
        env as unknown as ApiWorkerEnv,
        createExecutionContext(),
      );

      expect(response.status).toBe(503);
    } finally {
      sendSpy.mockRestore();
    }

    const [dbDocument] = await db
      .select({
        id: documents.id,
        status: documents.status,
        statusVersion: documents.statusVersion,
      })
      .from(documents)
      .where(eq(documents.checksum, checksum));
    expect(dbDocument).toMatchObject({
      status: "failed",
      statusVersion: 1,
    });
    if (!dbDocument) {
      throw new Error("Expected failed document row to exist");
    }

    const [jobRecord] = await db
      .select({
        status: documentProcessingJobs.status,
        lastError: documentProcessingJobs.lastError,
      })
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.documentId, dbDocument.id));
    expect(jobRecord).toMatchObject({
      status: "failed",
      lastError: "queue unavailable",
    });
  });

  it("leaves runtime-v2 follow-up queued for sweeper recovery when enqueue fails", async () => {
    (
      env as typeof env & {
        LLM_JOB_RUNTIME_V2_AI?: string;
      }
    ).LLM_JOB_RUNTIME_V2_AI = "true";

    const sampleDocumentBody = "Runtime-v2 follow-up recovery test document.";
    const encoder = new TextEncoder();
    const documentBytes = encoder.encode(sampleDocumentBody);
    const checksum = createHash("sha256").update(documentBytes).digest("hex");
    const storageKey = `documents/${randomUUID()}/runtime-v2.pdf`;

    await env.R2.put(storageKey, sampleDocumentBody);
    pipelineGeminiMock.mockResolvedValueOnce({
      markdown: "# Runtime V2\nRecovered by sweeper.",
      summary: "Assistant Quick Take: recover runtime-v2 follow-up.",
      rawResponse: { id: "runtime-v2-recovery" },
      model: "gemini-3.5-flash",
      latencyMs: 800,
      documentType: "Clinical report",
      documentTypeSource: "inline",
    });

    const request = new Request("https://api.test/v1/documents", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer test-token",
      },
      body: JSON.stringify({
        patientId: "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ",
        title: "Runtime V2 Recovery",
        documentType: "clinical_report",
        storageKey,
        checksum,
        contentType: "application/pdf",
        sizeBytes: documentBytes.byteLength,
        priority: "high",
        uploadedBy: adminDefaults.id,
      }),
    });

    const createExecution = createExecutionContext();
    const response = await apiWorker.fetch(
      request,
      env as unknown as ApiWorkerEnv,
      createExecution,
    );
    await createExecution.flush();
    expect(response.status).toBe(201);

    const body = (await response.json()) as {
      documentId: string;
      jobId: string;
    };

    const documentMessages = queues.document
      .drain()
      .map((message) => assertDocumentMessage(message));
    expect(documentMessages).toHaveLength(1);

    const sendSpy = vi
      .spyOn(queues.ai, "send")
      .mockRejectedValueOnce(new Error("queue unavailable"));

    await docWorker.queue(
      createMessageBatch<DocumentQueueMessage>(documentMessages),
      env as unknown as DocumentWorkerEnv,
      createExecutionContext(),
    );

    sendSpy.mockRestore();
    expect(queues.ai.drain()).toHaveLength(0);

    const followUpKey = `doc:${body.documentId}:${body.jobId}`;
    const [llmJob] = await db
      .select()
      .from(llmJobs)
      .where(eq(llmJobs.idempotencyKey, followUpKey))
      .limit(1);
    expect(llmJob?.status).toBe("queued");
    expect(llmJob?.lastError).toContain("queue unavailable");

    const scheduledExecution = createExecutionContext();
    await aiWorker.scheduled(
      {
        cron: "*/5 * * * *",
        scheduledTime: Date.now() + 8 * 60_000,
        noRetry() {},
      } as ScheduledEvent,
      env as unknown as AiWorkerEnv,
      scheduledExecution,
    );
    await scheduledExecution.flush();

    const requeuedMessages = queues.ai
      .drain()
      .map((message) => assertLlmJobQueueMessage(message));
    expect(requeuedMessages).toHaveLength(1);
    expect(requeuedMessages[0]?.jobId).toBe(llmJob?.id);
  });
});
