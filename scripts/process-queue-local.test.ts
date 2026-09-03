import { randomUUID } from "node:crypto";
import type { DocumentWorkerEnv } from "@workers/doc";
import { assertDocumentMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, it } from "vitest";
import {
  aiTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
} from "~/lib/database/schema";
import { createTestContext } from "../tests/utils/test-env";

describe("Manual Queue Processing", () => {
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

  it("processes queued documents", async () => {
    console.log("\n🚀 Starting local queue processor...\n");

    // Import the document worker
    const docModule = await import("@workers/doc");
    const docWorker = docModule.default;

    // Drain all messages from the document queue
    const messages = queues.document.drain();

    if (messages.length === 0) {
      console.log("❌ No messages in document queue\n");
      return;
    }

    console.log(`📦 Found ${messages.length} message(s) in queue\n`);

    // Parse and validate messages
    const documentMessages = messages.map((msg) => {
      const parsed = assertDocumentMessage(msg);
      console.log(`📄 Document ID: ${parsed.documentId}`);
      console.log(`   Job ID: ${parsed.jobId}`);
      console.log(`   Patient ID: ${parsed.patientId}`);
      console.log(`   Storage Key: ${parsed.storageKey}`);
      console.log(`   Trace ID: ${parsed.traceId}\n`);
      return parsed;
    });

    // Create a message batch compatible with Cloudflare Queue format
    const batch = {
      queue: "polaris-documents",
      messages: documentMessages.map((body) => ({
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
          backlogCount: documentMessages.length,
          backlogBytes: 0,
        },
      },
      ackAll() {
        console.log("✅ All messages acknowledged");
      },
      retryAll() {
        console.log("🔄 All messages retried");
      },
    } as MessageBatch<(typeof documentMessages)[0]>;

    // Create execution context
    const executionContext: ExecutionContext = {
      waitUntil(promise: Promise<unknown>) {
        // In local mode, just await the promise
        return promise;
      },
      passThroughOnException() {
        // noop in local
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

    console.log("⚙️  Processing document queue batch...\n");

    // Process the batch through the document worker
    await docWorker.queue(
      batch,
      env as unknown as DocumentWorkerEnv,
      executionContext,
    );

    console.log("\n✅ Queue processing completed!\n");

    // Check for AI queue messages
    const aiMessages = queues.ai.drain();
    if (aiMessages.length > 0) {
      console.log(
        `🤖 ${aiMessages.length} AI task(s) enqueued for processing\n`,
      );

      // Display AI tasks
      for (const aiMsg of aiMessages) {
        const msg = aiMsg as {
          taskId: string;
          taskType: string;
          priority: string;
        };
        console.log(`   Task ID: ${msg.taskId}`);
        console.log(`   Type: ${msg.taskType}`);
        console.log(`   Priority: ${msg.priority}`);
        console.log();
      }
    }

    // Query the database to verify results
    console.log("📊 Checking database results...\n");

    for (const msg of documentMessages) {
      // Check document status
      const [doc] = await db
        .select()
        .from(documents)
        .where(eq(documents.id, msg.documentId))
        .limit(1);

      if (doc) {
        console.log(`📄 Document ${doc.id}:`);
        console.log(`   Status: ${doc.status}`);
        console.log(`   Title: ${doc.title}`);
        console.log(`   Type: ${doc.documentType}`);
        console.log(`   Updated: ${doc.updatedAt}\n`);
      }

      // Check job status
      const [job] = await db
        .select()
        .from(documentProcessingJobs)
        .where(eq(documentProcessingJobs.id, msg.jobId))
        .limit(1);

      if (job) {
        console.log(`⚙️  Job ${job.id}:`);
        console.log(`   Status: ${job.status}`);
        console.log(`   Attempts: ${job.attempts}`);
        console.log(`   Queued: ${job.queuedAt}`);
        console.log(`   Started: ${job.startedAt}`);
        console.log(`   Completed: ${job.completedAt}`);
        if (job.lastError) {
          console.log(`   ❌ Error: ${job.lastError}`);
        }
        console.log();
      }

      // Check for insights
      const [insight] = await db
        .select()
        .from(documentInsights)
        .where(eq(documentInsights.documentId, msg.documentId))
        .limit(1);

      if (insight) {
        console.log("💡 Insight Generated:");
        console.log(`   Summary: ${insight.summary}`);
        console.log(`   Token Count: ${insight.tokenCount}`);
        if (insight.extractedText) {
          const preview = insight.extractedText.substring(0, 150);
          console.log(
            `   Extracted Text Preview: ${preview}${insight.extractedText.length > 150 ? "..." : ""}`,
          );
        }
        console.log();
      }

      // Check for AI tasks
      const aiTasksList = await db
        .select()
        .from(aiTasks)
        .where(eq(aiTasks.patientId, msg.patientId))
        .limit(5);

      if (aiTasksList.length > 0) {
        console.log(`🤖 AI Tasks (${aiTasksList.length} total):`);
        for (const task of aiTasksList) {
          console.log(`   Task ${task.id}:`);
          console.log(`      Type: ${task.taskType}`);
          console.log(`      Status: ${task.status}`);
          console.log(`      Priority: ${task.priority}`);
          if (task.lastError) {
            console.log(`      Error: ${task.lastError}`);
          }
        }
        console.log();
      }
    }

    console.log("🏁 Processing complete!\n");
  });
});
