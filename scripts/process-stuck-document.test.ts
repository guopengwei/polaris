import { createHash, randomUUID } from "node:crypto";
import type { DocumentWorkerEnv } from "@workers/doc";
import { createDocumentQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, it } from "vitest";
import {
  aiTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "../tests/utils/test-env";

const DOCUMENT_ID = "b6ace035-247e-4d21-ad93-32a6f76aedc9";

describe("Process Stuck Document", () => {
  let env: Awaited<ReturnType<typeof createTestContext>>["env"];
  let db: Awaited<ReturnType<typeof createTestContext>>["db"];
  let dispose: () => void;

  beforeAll(async () => {
    const context = await createTestContext();
    env = context.env;
    db = context.db;
    dispose = context.dispose;
  });

  afterAll(() => {
    dispose?.();
  });

  it("processes the stuck document", async () => {
    console.log(`\n🔍 Looking for document ${DOCUMENT_ID}...\n`);

    // Get document from LOCAL database (wrangler d1)
    // We'll need to copy the document data to the test database

    console.log(
      "📋 Creating test patient, document and job in test database...\n",
    );

    const now = new Date();
    const patientId = "4VJ3Tvjs5H43mK1EyO97eE6Rf4s4BxHQ";
    const jobId = "143df73f-b7f8-442c-a0a7-439ce8dc3d09";
    const storageKey = `documents/${patientId}/b6ace035-247e-4d21-ad93-32a6f76aedc9-webwxgetmsgimg_1_.jpeg`;

    // Create patient user first (to satisfy foreign key constraint)
    await db.insert(user).values({
      id: patientId,
      name: "Test Patient",
      email: "patient@test.com",
      emailVerified: false,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(patientProfiles).values({
      patientId: patientId,
      preferredName: "Test Patient",
      dateOfBirth: "1990-01-01",
      primaryDiagnosis: null,
      diagnosisStage: null,
      careFacility: null,
      oncologyLead: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    // Create a mock document file in R2 (since it's an image, we'll create placeholder text)
    const mockContent = `Medical Image Document

This is a medical document image that was uploaded by the patient.
File: webwxgetmsgimg(1).jpeg
Type: JPEG Image
Size: 1.1 MB

The image contains medical information that requires review and processing.
This document is part of the patient's medical record and should be handled according to HIPAA guidelines.

Key information to extract:
- Document type: Medical imaging
- Date of upload: ${now.toISOString()}
- Patient ID: ${patientId}
- Status: Awaiting AI analysis

This placeholder text represents the content that would be extracted from the image
through OCR or other image processing techniques in a production environment.`;

    // Calculate checksum from actual content
    const checksum = createHash("sha256").update(mockContent).digest("hex");

    await env.R2.put(storageKey, mockContent);

    // Insert document into test database
    await db.insert(documents).values({
      id: DOCUMENT_ID,
      patientId,
      title: "webwxgetmsgimg(1).jpeg",
      documentType: "text/plain",
      sourceType: "upload",
      storageKey,
      checksum,
      contentType: "text/plain",
      sizeBytes: mockContent.length,
      status: "pending",
      priority: "standard",
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    // Insert job
    await db.insert(documentProcessingJobs).values({
      id: jobId,
      jobType: "document",
      documentId: DOCUMENT_ID,
      patientId,
      status: "queued",
      attempts: 0,
      queuedAt: now,
      updatedAt: now,
    });

    console.log("✅ Created test data and uploaded mock content to R2\n");

    // Create queue message
    const queueMessage = createDocumentQueueMessage({
      jobId,
      documentId: DOCUMENT_ID,
      patientId,
      storageKey,
      checksum,
      contentType: "text/plain", // Using text for testing since we can't process actual images locally
      sizeBytes: mockContent.length,
      priority: "standard",
      traceId: `test-trace-${randomUUID()}`,
    });

    console.log("📦 Queue Message Created:");
    console.log(`   Document ID: ${queueMessage.documentId}`);
    console.log(`   Job ID: ${queueMessage.jobId}`);
    console.log(`   Storage Key: ${queueMessage.storageKey}\n`);

    // Import and run document worker
    const docModule = await import("@workers/doc");
    const docWorker = docModule.default;

    const batch = {
      queue: "polaris-documents",
      messages: [
        {
          id: randomUUID(),
          timestamp: new Date(),
          attempts: 0,
          body: queueMessage,
          ack() {
            console.log("✅ Message acknowledged");
          },
          retry() {
            console.log("🔄 Message retried");
          },
        },
      ],
      ackAll() {},
      retryAll() {},
    } as MessageBatch<typeof queueMessage>;

    console.log("⚙️  Processing document through worker...\n");

    await docWorker.queue(batch, env as unknown as DocumentWorkerEnv, {
      waitUntil: (promise) => promise,
      passThroughOnException: () => {},
      props: {},
    });

    console.log("✅ Document processing completed!\n");

    // Verify results
    console.log("📊 Checking results...\n");

    const [doc] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, DOCUMENT_ID))
      .limit(1);

    if (doc) {
      console.log("📄 Document Status:");
      console.log(`   ID: ${doc.id}`);
      console.log(`   Status: ${doc.status}`);
      console.log(`   Title: ${doc.title}`);
      console.log(`   Type: ${doc.documentType}\n`);
    }

    const [job] = await db
      .select()
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.id, jobId))
      .limit(1);

    if (job) {
      console.log("⚙️  Job Status:");
      console.log(`   ID: ${job.id}`);
      console.log(`   Status: ${job.status}`);
      console.log(`   Attempts: ${job.attempts}`);
      console.log(
        `   Completed: ${job.completedAt ? new Date(job.completedAt).toISOString() : "N/A"}`,
      );
      if (job.lastError) {
        console.log(`   ❌ Error: ${job.lastError}`);
      }
      console.log();
    }

    const [insight] = await db
      .select()
      .from(documentInsights)
      .where(eq(documentInsights.documentId, DOCUMENT_ID))
      .limit(1);

    if (insight) {
      console.log("💡 Insight Generated:");
      console.log(`   Summary: ${insight.summary}`);
      console.log(`   Token Count: ${insight.tokenCount}`);
      if (insight.extractedText) {
        console.log(
          `   Extracted Text: ${insight.extractedText.substring(0, 200)}...`,
        );
      }
      console.log();
    }

    const tasksList = await db
      .select()
      .from(aiTasks)
      .where(eq(aiTasks.patientId, patientId))
      .limit(3);

    if (tasksList.length > 0) {
      console.log(`🤖 AI Tasks Created (${tasksList.length}):`);
      for (const task of tasksList) {
        console.log(`   Task ${task.id}:`);
        console.log(`      Type: ${task.taskType}`);
        console.log(`      Status: ${task.status}`);
        console.log(`      Priority: ${task.priority}`);
      }
      console.log();
    }

    console.log("🏁 Processing complete!\n");
    console.log("ℹ️  Note: This was processed in the test database.");
    console.log(
      "   To update the local wrangler database, you would need to run",
    );
    console.log("   the document worker separately or deploy to Cloudflare.\n");
  });
});
