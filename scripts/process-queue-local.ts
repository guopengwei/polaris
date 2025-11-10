import { randomUUID } from "node:crypto";
import type { DocumentWorkerEnv } from "@workers/doc";
import { assertDocumentMessage } from "@workers/shared/queues";
import { createTestContext } from "../tests/utils/test-env";

async function processLocalQueue() {
  console.log("🚀 Starting local queue processor...\n");

  const context = await createTestContext();
  const { env, queues, db, dispose } = context;

  try {
    // Import the document worker
    const docModule = await import("@workers/doc");
    const docWorker = docModule.default;

    // Drain all messages from the document queue
    const messages = queues.document.drain();

    if (messages.length === 0) {
      console.log("❌ No messages in document queue");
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
    }

    // Query the database to verify results
    console.log("📊 Checking database results...\n");

    for (const msg of documentMessages) {
      // Check document status
      const [doc] = await db
        .select()
        .from((await import("~/lib/database/schema")).documents)
        .where(
          (await import("drizzle-orm")).eq(
            (await import("~/lib/database/schema")).documents.id,
            msg.documentId,
          ),
        )
        .limit(1);

      if (doc) {
        console.log(`📄 Document ${doc.id}:`);
        console.log(`   Status: ${doc.status}`);
        console.log(`   Title: ${doc.title}`);
        console.log(`   Updated: ${doc.updatedAt}\n`);
      }

      // Check job status
      const [job] = await db
        .select()
        .from((await import("~/lib/database/schema")).documentProcessingJobs)
        .where(
          (await import("drizzle-orm")).eq(
            (await import("~/lib/database/schema")).documentProcessingJobs.id,
            msg.jobId,
          ),
        )
        .limit(1);

      if (job) {
        console.log(`⚙️  Job ${job.id}:`);
        console.log(`   Status: ${job.status}`);
        console.log(`   Attempts: ${job.attempts}`);
        console.log(`   Started: ${job.startedAt}`);
        console.log(`   Completed: ${job.completedAt}`);
        if (job.lastError) {
          console.log(`   Error: ${job.lastError}`);
        }
        console.log();
      }

      // Check for insights
      const [insight] = await db
        .select()
        .from((await import("~/lib/database/schema")).documentInsights)
        .where(
          (await import("drizzle-orm")).eq(
            (await import("~/lib/database/schema")).documentInsights.documentId,
            msg.documentId,
          ),
        )
        .limit(1);

      if (insight) {
        console.log("💡 Insight generated:");
        console.log(`   Summary: ${insight.summary}`);
        console.log(`   Token Count: ${insight.tokenCount}`);
        console.log(
          `   Extracted Text: ${insight.extractedText?.substring(0, 100)}...`,
        );
        console.log();
      }
    }
  } catch (error) {
    console.error("\n❌ Error processing queue:", error);
    throw error;
  } finally {
    dispose();
    console.log("\n🏁 Done!");
  }
}

// Run the script
processLocalQueue().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
