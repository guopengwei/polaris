import { randomUUID } from "node:crypto";
import type { DocumentWorkerEnv } from "@workers/doc";
import {
  assertDocumentMessage,
  createDocumentQueueMessage,
} from "@workers/shared/queues";
import { and, eq, inArray, lt } from "drizzle-orm";
import { afterAll, beforeAll, describe, it } from "vitest";
import { documentProcessingJobs, documents } from "~/lib/database/schema";
import { createTestContext } from "../tests/utils/test-env";

const STUCK_WINDOW_MS = 5 * 60 * 1000;

describe("Process Stuck Document", () => {
  let env: Awaited<ReturnType<typeof createTestContext>>["env"];
  let db: Awaited<ReturnType<typeof createTestContext>>["db"];
  let queues: Awaited<ReturnType<typeof createTestContext>>["queues"];
  let dispose: () => void;

  beforeAll(async () => {
    const context = await createTestContext();
    env = context.env;
    db = context.db;
    queues = context.queues;
    dispose = context.dispose;
  });

  afterAll(() => {
    dispose?.();
  });

  it("re-queues stale processing jobs", async () => {
    console.log("\n🔍 Looking for stuck document jobs...\n");

    const staleBefore = new Date(Date.now() - STUCK_WINDOW_MS);

    const staleJobs = await db
      .select({
        jobId: documentProcessingJobs.id,
        documentId: documentProcessingJobs.documentId,
        patientId: documentProcessingJobs.patientId,
        jobType: documentProcessingJobs.jobType,
        priority: documents.priority,
        storageKey: documents.storageKey,
        checksum: documents.checksum,
        contentType: documents.contentType,
        sizeBytes: documents.sizeBytes,
        language: documents.language,
      })
      .from(documentProcessingJobs)
      .innerJoin(documents, eq(documents.id, documentProcessingJobs.documentId))
      .where(
        and(
          eq(documentProcessingJobs.status, "processing"),
          lt(documentProcessingJobs.startedAt, staleBefore),
        ),
      )
      .limit(25);

    if (staleJobs.length === 0) {
      console.log("✅ No stuck documents found\n");
      return;
    }

    console.log(`📦 Found ${staleJobs.length} stuck job(s)\n`);

    const now = new Date();

    for (const stale of staleJobs) {
      await db
        .update(documentProcessingJobs)
        .set({
          status: "queued",
          currentStage: "queued",
          queuedAt: now,
          startedAt: null,
          completedAt: null,
          lastError: null,
          updatedAt: now,
        })
        .where(eq(documentProcessingJobs.id, stale.jobId));

      const message = createDocumentQueueMessage({
        jobId: stale.jobId,
        documentId: stale.documentId,
        patientId: stale.patientId,
        storageKey: stale.storageKey,
        checksum: stale.checksum,
        checksumAlgorithm: "sha256",
        contentType: stale.contentType,
        sizeBytes: stale.sizeBytes,
        ingestStrategy: stale.contentType.startsWith("image/")
          ? "gemini_image"
          : "gemini_pdf",
        priority: stale.priority === "high" ? "high" : "standard",
        language: stale.language,
        traceId: randomUUID(),
      });

      await queues.document.send(message);
      console.log(`↩️  Re-queued ${stale.jobId} (${stale.jobType})`);
    }

    const drainedMessages = queues.document
      .drain()
      .map((message) => assertDocumentMessage(message));

    if (drainedMessages.length === 0) {
      console.log("⚠️  No messages were queued after recovery\n");
      return;
    }

    const docModule = await import("@workers/doc");
    const docWorker = docModule.default;

    const batch = {
      queue: "polaris-documents",
      messages: drainedMessages.map((body) => ({
        id: randomUUID(),
        timestamp: new Date(),
        attempts: 0,
        body,
        ack() {
          console.log(`✅ Message acknowledged: ${body.jobId}`);
        },
        retry() {
          console.log(`🔄 Message retried: ${body.jobId}`);
        },
      })),
      metadata: {
        metrics: {
          backlogCount: drainedMessages.length,
          backlogBytes: 0,
        },
      },
      ackAll() {
        console.log("✅ All recovered messages acknowledged");
      },
      retryAll() {
        console.log("🔄 All recovered messages retried");
      },
    } as MessageBatch<(typeof drainedMessages)[0]>;

    const executionContext: ExecutionContext = {
      waitUntil(promise: Promise<unknown>) {
        return promise;
      },
      passThroughOnException() {
        // noop in local script mode
      },
      props: {},
      get exports(): never {
        throw new Error("unused test execution exports");
      },
      get tracing(): never {
        throw new Error("unused test execution tracing");
      },
      abort() {},
    };

    await docWorker.queue(
      batch,
      env as unknown as DocumentWorkerEnv,
      executionContext,
    );

    const recoveredJobIds = drainedMessages.map((message) => message.jobId);
    const recoveredStatuses = await db
      .select({
        id: documentProcessingJobs.id,
        status: documentProcessingJobs.status,
      })
      .from(documentProcessingJobs)
      .where(inArray(documentProcessingJobs.id, recoveredJobIds));

    console.log("\n📊 Recovered job statuses:");
    for (const recovered of recoveredStatuses) {
      console.log(`   ${recovered.id}: ${recovered.status}`);
    }
    console.log();
  });
});
