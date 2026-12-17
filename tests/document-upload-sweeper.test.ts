import { randomUUID } from "node:crypto";
import {
  assertDocumentMessage,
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
  vi,
} from "vitest";
import {
  documentProcessingJobs,
  documents,
  jobPaymentRecords,
  user,
} from "~/lib/database/schema";

import { getCreditBalance } from "~/lib/services/credits.server";
import { processJobPayment } from "~/lib/services/payment-gate.server";
import { createTestContext } from "./utils/test-env";

describe("document upload enqueue sweeper", () => {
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
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
    context.queues.document.drain();
  });

  it("re-enqueues paid stranded document jobs and marks missing R2 objects", async () => {
    const scheduledTime = Date.parse("2026-06-11T12:00:00.000Z");
    const ready = await seedStrandedJob({
      storageKey: `documents/${randomUUID()}/ready.pdf`,
      updatedAt: new Date(scheduledTime - 120_000),
      writeObject: true,
    });
    const missing = await seedStrandedJob({
      storageKey: `documents/${randomUUID()}/missing.pdf`,
      updatedAt: new Date(scheduledTime - 120_000),
      writeObject: false,
    });

    await docWorker.scheduled(
      {
        cron: "*/5 * * * *",
        scheduledTime,
        noRetry() {},
      } as ScheduledEvent,
      context.env,
      createExecutionContext(),
    );

    const messages = context.queues.document
      .drain()
      .map((message) => assertDocumentMessage(message));
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject<Partial<DocumentQueueMessage>>({
      jobId: ready.jobId,
      documentId: ready.documentId,
      patientId: ready.patientId,
      storageKey: ready.storageKey,
      checksum: ready.checksum,
      contentType: "application/pdf",
      ingestStrategy: "gemini_pdf",
      language: "en",
    });

    const readyJob = await context.db.query.documentProcessingJobs.findFirst({
      where: eq(documentProcessingJobs.id, ready.jobId),
    });
    expect(readyJob?.queueEnqueuedAt).toBeInstanceOf(Date);
    expect(readyJob?.queueEnqueueError).toBeNull();

    const missingJob = await context.db.query.documentProcessingJobs.findFirst({
      where: eq(documentProcessingJobs.id, missing.jobId),
    });
    expect(missingJob?.queueEnqueuedAt).toBeNull();
    expect(missingJob?.queueEnqueueError).toContain("R2 object missing");
  });

  it("bounds repeated missing source observations and refunds an unused trial hold once", async () => {
    const { sweepUnenqueuedDocumentJobs } = await import("@workers/doc");
    const initial = Date.parse("2026-06-11T12:00:00.000Z");
    const missing = await seedStrandedJob({
      storageKey: `documents/${randomUUID()}/missing.pdf`,
      updatedAt: new Date(initial - 120_000),
      writeObject: false,
      useLedger: true,
    });
    expect((await getCreditBalance(missing.patientId)).freeTrialUsed).toBe(9);
    for (let n = 0; n < 4; n += 1) {
      await sweepUnenqueuedDocumentJobs(context.env, {
        now: new Date(initial + n * 120_000),
      });
    }
    expect(
      await context.db.query.documentProcessingJobs.findFirst({
        where: eq(documentProcessingJobs.id, missing.jobId),
      }),
    ).toMatchObject({
      status: "failed",
      lastError: "document_source_missing_reupload_required",
    });
    expect(
      await context.db.query.documents.findFirst({
        where: eq(documents.id, missing.documentId),
      }),
    ).toMatchObject({ status: "failed" });
    expect(
      await context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.jobId, missing.jobId),
      }),
    ).toMatchObject({ paymentStatus: "refunded" });
    expect((await getCreditBalance(missing.patientId)).freeTrialUsed).toBe(0);
    expect(context.queues.document.drain()).toHaveLength(0);
  });

  it("isolates a transient head exception and then admits a recovered object", async () => {
    const { sweepUnenqueuedDocumentJobs } = await import("@workers/doc");
    const initial = Date.parse("2026-06-11T12:00:00.000Z");
    const delayed = await seedStrandedJob({
      storageKey: `documents/${randomUUID()}/delayed.pdf`,
      updatedAt: new Date(initial - 180_000),
      writeObject: false,
      useLedger: true,
    });
    const ready = await seedStrandedJob({
      storageKey: `documents/${randomUUID()}/ready.pdf`,
      updatedAt: new Date(initial - 120_000),
      writeObject: true,
      useLedger: true,
    });
    const bucket = context.env.R2;
    const realHead = bucket.head.bind(bucket);
    const head = vi.spyOn(bucket, "head").mockImplementation((key) => {
      if (key === delayed.storageKey)
        return Promise.reject(new Error("synthetic outage"));
      return realHead(key);
    });
    try {
      expect(
        await sweepUnenqueuedDocumentJobs(context.env, {
          now: new Date(initial),
        }),
      ).toMatchObject({ requeued: 1, failed: 1, missingObjects: 0 });
    } finally {
      head.mockRestore();
    }
    expect(
      context.queues.document.drain().map(assertDocumentMessage),
    ).toMatchObject([{ jobId: ready.jobId }]);
    await bucket.put(delayed.storageKey, "synthetic report fixture");
    expect(
      await sweepUnenqueuedDocumentJobs(context.env, {
        now: new Date(initial + 120_000),
      }),
    ).toMatchObject({ failed: 0, missingObjects: 0 });
    expect(context.queues.document.drain().map(assertDocumentMessage)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ jobId: delayed.jobId }),
      ]),
    );
    expect((await getCreditBalance(delayed.patientId)).freeTrialUsed).toBe(9);
  });

  async function seedStrandedJob({
    storageKey,
    updatedAt,
    writeObject,
    useLedger = false,
  }: {
    storageKey: string;
    updatedAt: Date;
    writeObject: boolean;
    useLedger?: boolean;
  }) {
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();
    const paymentRecordId = randomUUID();
    const checksum = randomUUID().replaceAll("-", "");
    const now = new Date("2026-06-11T11:55:00.000Z");

    await context.db.insert(user).values({
      id: patientId,
      name: "Patient",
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
      title: "Queued report",
      documentType: "clinical_report",
      sourceType: "upload",
      storageKey,
      checksum,
      contentType: "application/pdf",
      sizeBytes: 128,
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
      currentStage: "queued",
      priority: "standard",
      attempts: 0,
      maxAttempts: 5,
      lastError: null,
      traceId: randomUUID(),
      queueEnqueuedAt: null,
      queueEnqueueError: "queue offline",
      payload: JSON.stringify({
        checksum,
        contentType: "application/pdf",
        ingestStrategy: "gemini_pdf",
      }),
      queuedAt: updatedAt,
      startedAt: null,
      completedAt: null,
      updatedAt,
    });
    if (useLedger) {
      await processJobPayment(
        patientId,
        "patient",
        jobId,
        "document_ingestion",
      );
    } else
      await context.db.insert(jobPaymentRecords).values({
        id: paymentRecordId,
        userId: patientId,
        serviceType: "document_ingestion",
        jobId,
        paymentStatus: "reserved",
        reservationTransactionId: null,
        creditsCharged: 1,
        metadata: null,
        createdAt: now,
        updatedAt: now,
      });
    if (writeObject) {
      await context.env.R2.put(storageKey, "fake pdf body");
    }

    return { patientId, documentId, jobId, storageKey, checksum };
  }
});

function createExecutionContext(): ExecutionContext {
  return {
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
  } as ExecutionContext;
}
