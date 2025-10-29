import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { MessageBatch } from "@cloudflare/workers-types";

import type { ApiWorkerEnv } from "@workers/api";
import type { DocumentWorkerEnv } from "@workers/doc";
import type { AiWorkerEnv } from "@workers/ai";

import {
  aiTaskOutputs,
  documentInsights,
  documentProcessingJobs,
  documents,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";
import {
  assertAiQueueMessage,
  assertDocumentMessage,
  type AiQueueMessage,
  type DocumentQueueMessage,
} from "@workers/shared/queues";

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
    const documentPayload = {
      patientId: "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ",
      title: "Oncology Report",
      documentType: "clinical_report",
      storageKey: "documents/patient-1/report.pdf",
      checksum: "2f7f3b61c8e34d0098f28fda6a914a32",
      contentType: "application/pdf",
      sizeBytes: 2048,
      priority: "standard" as const,
      uploadedBy: "F9CgW4v5USKvUNTIGBiafa6xrgDjaOhS",
      metadata: { notes: "Initial upload" },
    };

    const request = new Request("https://api.test/v1/documents", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(documentPayload),
    });

    const execution = createExecutionContext();
    const response = await apiWorker.fetch(request, env as unknown as ApiWorkerEnv, execution);
    await execution.flush();

    expect(response.status).toBe(201);
    const body = (await response.json()) as { documentId: string; jobId: string };
    expect(body.documentId).toBeDefined();
    expect(body.jobId).toBeDefined();

    const documentMessages = queues.document.drain().map((message) =>
      assertDocumentMessage(message),
    );
    expect(documentMessages).toHaveLength(1);

    const docBatch = createMessageBatch<DocumentQueueMessage>(documentMessages);
    await docWorker.queue(docBatch, env as unknown as DocumentWorkerEnv, createExecutionContext());

    const aiMessages = queues.ai.drain().map((message) => assertAiQueueMessage(message));
    expect(aiMessages).toHaveLength(1);
    const aiMessage = aiMessages[0]!;

    const aiBatch = createMessageBatch<AiQueueMessage>(aiMessages);
    await aiWorker.queue(aiBatch, env as unknown as AiWorkerEnv, createExecutionContext());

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
    expect(insight?.summary).toMatch(/Processed/);

    const [taskOutput] = await db
      .select()
      .from(aiTaskOutputs)
      .where(eq(aiTaskOutputs.taskId, aiMessage.taskId));
    expect(taskOutput?.artifactType).toBe("summary");

    const getRequest = new Request(`https://api.test/v1/documents/${body.documentId}`);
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
    expect(documentDetail.insight.summary).toMatch(/Processed/);
  });
});
