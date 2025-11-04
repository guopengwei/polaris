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
  });

  it("marks non-text uploads with a placeholder summary and queues no AI follow-up without the binding", async () => {
    const { env, db } = context;
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const storageKey = `docs/${documentId}.pdf`;
    const payload = Buffer.from(binaryHeader, "utf8");
    const checksum = createHash("sha256").update(payload).digest("hex");
    const now = new Date();

    await env.R2.put(storageKey, payload);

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
      contentType: "application/pdf",
      sizeBytes: payload.byteLength,
      priority: "standard",
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch: MessageBatch<typeof message> = {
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
      ackAll() {},
      retryAll() {},
    };

    await docWorker.queue(batch, env, {
      waitUntil() {},
      passThroughOnException() {},
      props: {},
    });

    expect(ack).toHaveBeenCalledTimes(1);
    expect(retry).not.toHaveBeenCalled();

    const [updatedDocument] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, documentId))
      .limit(1);

    expect(updatedDocument?.status).toBe("ready");

    const [insight] = await db
      .select()
      .from(documentInsights)
      .where(eq(documentInsights.documentId, documentId))
      .limit(1);

    expect(insight).toBeDefined();
    expect(insight?.summary).toContain("Text extraction deferred");

    const metadata = insight?.insightMetadata
      ? (JSON.parse(insight.insightMetadata) as Record<string, unknown>)
      : {};
    expect(metadata).toMatchObject({
      contentType: "application/pdf",
      textual: false,
      chunkCount: 0,
    });

    const aiMessages = context.queues.ai.drain() as AiQueueMessage[];
    expect(aiMessages).toHaveLength(1);
    const [aiMessage] = aiMessages;
    expect(aiMessage?.priority).toBe("background");
    expect(aiMessage?.metadata).toMatchObject({
      chunkCount: 0,
      chunkIds: [],
    });
  });

  it("preserves high priority metadata on binary document ingestion jobs", async () => {
    const { env, db } = context;
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const storageKey = `docs/${documentId}.pdf`;
    const payload = Buffer.from(binaryHeader, "utf8");
    const checksum = createHash("sha256").update(payload).digest("hex");
    const now = new Date();

    await env.R2.put(storageKey, payload);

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
      title: "Urgent pathology",
      documentType: "application/pdf",
      sourceType: "upload",
      storageKey,
      checksum,
      contentType: "application/pdf",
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
        contentType: "application/pdf",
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
      contentType: "application/pdf",
      sizeBytes: payload.byteLength,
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
  });
});
