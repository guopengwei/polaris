import { randomUUID } from "node:crypto";
import type { AiWorkerEnv } from "@workers/ai";
import type { ApiWorkerEnv } from "@workers/api";
import type { DocumentWorkerEnv } from "@workers/doc";
import {
  type AiQueueMessage,
  assertAiQueueMessage,
  assertDocumentMessage,
  type DocumentQueueMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import adminDefaults from "~/lib/auth/admin-defaults.json";
import {
  aiTaskOutputs,
  documentInsights,
  documentProcessingJobs,
  documents,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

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
    ackAll() {},
    retryAll() {},
  } as MessageBatch<T>;
}

describe("worker mesh integration", () => {
  let env: Awaited<ReturnType<typeof createTestContext>>["env"];
  let db: Awaited<ReturnType<typeof createTestContext>>["db"];
  let queues: Awaited<ReturnType<typeof createTestContext>>["queues"];
  let dispose: () => void;
  let apiWorker: ApiWorkerModule["default"];
  let docWorker: DocWorkerModule["default"];
  let aiWorker: AiWorkerModule["default"];
  let originalFetch: typeof fetch | undefined;
  let geminiFetchMock: ReturnType<typeof vi.fn>;

  beforeAll(async () => {
    const context = await createTestContext();
    env = context.env;
    db = context.db;
    queues = context.queues;
    dispose = context.dispose;
    (globalThis as Record<string, unknown>).__CLOUDFLARE_ENV__ = env;

    originalFetch = globalThis.fetch;
    const geminiPayload = {
      candidates: [
        {
          content: {
            parts: [{ text: "Mocked Gemini summary for integration test." }],
          },
        },
      ],
    };

    geminiFetchMock = vi.fn(async (input: RequestInfo, init?: RequestInit) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof Request
            ? input.url
            : "";
      if (url.includes("generativelanguage.googleapis.com")) {
        return new Response(JSON.stringify(geminiPayload), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (typeof originalFetch === "function") {
        return originalFetch(input as never, init);
      }
      throw new Error("Unexpected fetch call in test environment");
    });

    globalThis.fetch = geminiFetchMock as unknown as typeof fetch;

    const apiModule = (await import("@workers/api")) as ApiWorkerModule;
    const docModule = (await import("@workers/doc")) as DocWorkerModule;
    const aiModule = (await import("@workers/ai")) as AiWorkerModule;

    apiWorker = apiModule.default;
    docWorker = docModule.default;
    aiWorker = aiModule.default;
  });

  afterAll(() => {
    delete (globalThis as Record<string, unknown>).__CLOUDFLARE_ENV__;
    if (originalFetch) {
      globalThis.fetch = originalFetch;
    }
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
      title: "Oncology Report",
      documentType: "clinical_report",
      storageKey: "documents/patient-1/report.pdf",
      checksum,
      contentType: "text/plain",
      sizeBytes: documentBytes.byteLength,
      priority: "standard" as const,
      uploadedBy: adminDefaults.id,
      metadata: { notes: "Initial upload" },
    };

    await env.R2.put(documentPayload.storageKey, sampleDocumentBody);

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

    const [jobRecord] = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.id, body.jobId));
    expect(jobRecord?.status).toBe("completed");

    const [insight] = await db
      .select()
      .from(documentInsights)
      .where(eq(documentInsights.documentId, body.documentId));
    expect(insight?.summary).toContain("Oncology Report");
    expect(insight?.tokenCount).toBeGreaterThan(0);
    const insightMeta = JSON.parse(insight?.insightMetadata ?? "{}") as {
      chunkManifest?: Array<{ id: string }>;
      chunkCount?: number;
    };
    expect(insightMeta.chunkCount).toBeGreaterThan(1);
    expect(insightMeta.chunkManifest?.length).toBeGreaterThan(1);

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
      document: { status: string };
      insight: { summary: string };
    };
    expect(documentDetail.document.status).toBe("ready");
    expect(documentDetail.insight.summary).toContain("Oncology Report");
  });
});
