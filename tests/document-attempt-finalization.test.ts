import { finalizeDocumentAttempt } from "@workers/doc/finalization";
import { repairPendingPatientSnapshots } from "@workers/doc/snapshot-refresh";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { createDocumentQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  creditBalances,
  documentProcessingJobs,
  documents,
  user,
} from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";
import { processJobPayment } from "~/lib/services/payment-gate.server";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };
const now = new Date();
const message = createDocumentQueueMessage({
  jobId: "fixture-job",
  patientId: "fixture-patient",
  documentId: "fixture-doc",
  storageKey: "source",
  contentType: "application/pdf",
  sizeBytes: 23,
  checksum: "a".repeat(64),
  checksumAlgorithm: "sha256",
  ingestStrategy: "gemini_pdf",
  priority: "standard",
});
const logger = createLogger("fixture");
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  runtime.__CLOUDFLARE_ENV__ = context.env;
  await context.db.insert(user).values({
    id: message.patientId,
    name: "Test",
    email: "document@example.invalid",
    emailVerified: true,
    role: "patient",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(documents).values({
    id: message.documentId,
    patientId: message.patientId,
    checksum: message.checksum,
    storageKey: message.storageKey,
    title: "Synthetic source",
    documentType: "other",
    contentType: message.contentType,
    sizeBytes: message.sizeBytes,
    status: "processing",
    statusVersion: 3,
    uploadedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(documentProcessingJobs).values({
    id: message.jobId,
    documentId: message.documentId,
    patientId: message.patientId,
    jobType: "ingest",
    status: "processing",
    attempts: 1,
    queuedAt: now,
    updatedAt: now,
  });
  await context.db.insert(creditBalances).values({
    userId: message.patientId,
    balance: 10000,
    reservedBalance: 0,
    lifetimePurchased: 10000,
    lifetimeUsed: 0,
    freeTrialUsed: 200,
    createdAt: now,
    updatedAt: now,
  });
  await processJobPayment(
    message.patientId,
    "patient",
    message.jobId,
    "document_ingestion",
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  delete runtime.__CLOUDFLARE_ENV__;
  context.dispose();
});
async function finish(
  options: { needsReview?: boolean; chunks?: boolean; revision?: number } = {},
) {
  const chunkManifest = options.chunks
    ? [
        {
          id: "chunk-1",
          index: 0,
          checksum: "b".repeat(64),
          start: 0,
          end: 6,
          preview: "Source",
          tokenEstimate: 2,
        },
      ]
    : [];
  return finalizeDocumentAttempt({
    env: context.env,
    message,
    owner: {
      jobId: message.jobId,
      patientId: message.patientId,
      documentId: message.documentId,
      expectedAttempt: 1,
      expectedDocumentRevision: options.revision ?? 3,
    },
    ingestion: {
      summary: "Synthetic source",
      extractedText: "Source",
      markdown: "Source",
      chunkManifest,
      tokenCount: 2,
      extractionMethod: null,
      extractionMetadata: null,
      needsManualReview: options.needsReview ?? false,
    },
    structured: null,
    terminalDocumentType: "pathology",
    jobLanguage: "en",
    jobLogger: logger,
    metrics: createMetricsDispatcher({}),
  });
}
it("rejects a superseded revision before changing the document, payment or follow-up", async () => {
  const before = await context.db.query.jobPaymentRecords.findFirst();
  expect(await finish({ revision: 2, chunks: true })).toBe("stale");
  expect(await context.db.query.documentInsights.findFirst()).toBeUndefined();
  expect(await context.db.query.documents.findFirst()).toMatchObject({
    status: "processing",
    documentType: "other",
    statusVersion: 3,
  });
  expect(await context.db.query.jobPaymentRecords.findFirst()).toEqual(before);
  expect(context.queues.ai.drain()).toEqual([]);
});
it.each([true, false])(
  "publishes payment and type at manual review or completion without chunks (review=%s)",
  async (needsReview) => {
    expect(await finish({ needsReview })).toBe(
      needsReview ? "manual_review" : "completed",
    );
    expect(await context.db.query.documents.findFirst()).toMatchObject({
      documentType: "pathology",
      status: needsReview ? "manual_review" : "ready",
    });
    expect(
      await context.db.query.documentProcessingJobs.findFirst(),
    ).toMatchObject({
      status: needsReview ? "needs_manual_review" : "completed",
    });
    expect(await context.db.query.jobPaymentRecords.findFirst()).toMatchObject({
      paymentStatus: "charged",
    });
    expect(await context.db.query.documentInsights.findFirst()).toBeDefined();
    expect(context.queues.ai.drain()).toEqual([]);
  },
);
it("keeps a failed snapshot notification repairable and sends the owned follow-up once", async () => {
  vi.spyOn(context.queues.caseRefresh, "send").mockRejectedValueOnce(
    new Error("queue unavailable"),
  );
  expect(await finish({ chunks: true })).toBe("completed");
  expect(
    await context.db.query.documentProcessingJobs.findFirst(),
  ).toMatchObject({ currentStage: "snapshot_refresh_pending" });
  expect(context.queues.ai.drain()).toHaveLength(1);
  await repairPendingPatientSnapshots(context.env, logger);
  expect(
    await context.db.query.documentProcessingJobs.findFirst(),
  ).toMatchObject({ currentStage: "completed" });
  expect(context.queues.ai.drain()).toEqual([]);
});
it("suppresses follow-up work if a successor arrives during snapshot publication", async () => {
  const send = context.queues.caseRefresh.send.bind(context.queues.caseRefresh);
  vi.spyOn(context.queues.caseRefresh, "send").mockImplementationOnce(
    async (event) => {
      await context.db.insert(documentProcessingJobs).values({
        id: "successor",
        documentId: message.documentId,
        patientId: message.patientId,
        jobType: "ingest",
        status: "queued",
        queuedAt: new Date(now.getTime() + 60_000),
        updatedAt: now,
      });
      return send(event);
    },
  );
  expect(await finish({ chunks: true })).toBe("completed");
  expect(
    await context.db.query.documentProcessingJobs.findFirst({
      where: eq(documentProcessingJobs.id, "successor"),
    }),
  ).toMatchObject({ status: "queued" });
  expect(await context.db.query.aiTasks.findFirst()).toBeUndefined();
  expect(context.queues.ai.drain()).toEqual([]);
});
