import { createHash } from "node:crypto";
import {
  assertDocumentMessage,
  createDocumentQueueMessage,
  createDocumentRecoveryQueueMessage,
  type DocumentQueueEnvelope,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  creditBalances,
  creditTransactions,
  documentInsights,
  documentProcessingJobs,
  documentRecoveryBatches,
  documentRecoveryPages,
  documents,
  jobPaymentRecords,
  timelineEvents,
  user,
} from "~/lib/database/schema";
import { reserveCredits } from "~/lib/services/credits.server";
import { createTestContext } from "../utils/test-env";

const { ingest, recover, structured } = vi.hoisted(() => ({
  ingest: vi.fn(),
  recover: vi.fn(),
  structured: vi.fn(),
}));
vi.mock("@workers/doc/gemini", () => ({
  generateGeminiMarkdown: ingest,
  GeminiExtractionError: class extends Error {},
}));
vi.mock("@workers/doc/recovery-gemini", () => ({
  recoverMultipageReportMarkdown: recover,
}));
vi.mock("~/lib/documents/structured-extraction", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("~/lib/documents/structured-extraction")
  >()),
  extractStructuredInsights: structured,
}));

import docWorker, { sweepUnenqueuedDocumentJobs } from "@workers/doc";
import { claimDocumentJobForProcessing } from "@workers/doc/job-claim";

let context: Awaited<ReturnType<typeof createTestContext>>;
const now = new Date();
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };

beforeEach(async () => {
  context = await createTestContext({ seed: false });
  runtime.__CLOUDFLARE_ENV__ = context.env;
  ingest.mockReset();
  recover.mockReset();
  structured.mockReset();
  await context.db.insert(user).values({
    id: "patient-001",
    name: "Synthetic",
    email: "synthetic@example.invalid",
    emailVerified: true,
    role: "patient",
    preferredLanguage: "en",
    createdAt: now,
    updatedAt: now,
  });
  structured.mockImplementation(
    async ({ documentText }: { documentText: string }) => ({
      clinicalImplications: documentText,
      documentDate: "2026-05-01",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
      dateReview: {
        usedFallbackCount: 0,
        omittedLabResultsMissingDate: 0,
        omittedTimelineEventsMissingDate: 0,
        needsDateReview: false,
      },
      entities: { diagnoses: [], treatments: [], medications: [] },
      labResults: [],
      biomarkers: [],
      timelineEvents: [
        {
          eventType: "test",
          eventDate: "2026-05-01",
          eventDateSource: "entry_date",
          eventDateConfidence: "high",
          title: documentText,
          description: documentText,
        },
      ],
    }),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete runtime.__CLOUDFLARE_ENV__;
  context.dispose();
});

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
function output(label: string) {
  return {
    markdown: label,
    sourceText: label,
    summary: label,
    model: "fixture",
    latencyMs: 1,
    documentType: `${label} report`,
    documentTypeSource: "inline",
    warnings: [],
    rawResponse: {},
  };
}
function batch(message: DocumentQueueEnvelope, attempt: number) {
  const ack = vi.fn();
  const retry = vi.fn();
  return {
    ack,
    retry,
    value: {
      queue: "documents",
      messages: [
        {
          id: `delivery-${attempt}`,
          timestamp: now,
          attempts: attempt,
          body: message,
          ack,
          retry,
        },
      ],
      metadata: { metrics: { backlogCount: 1, backlogBytes: 0 } },
      ackAll() {},
      retryAll() {},
    } satisfies MessageBatch<DocumentQueueEnvelope>,
  };
}
const execution: ExecutionContext = {
  waitUntil() {},
  passThroughOnException() {},
  props: {},
  abort() {},
  get exports(): never {
    throw new Error("unused");
  },
  get tracing(): never {
    throw new Error("unused");
  },
};
async function seed(kind: "ingest" | "recovery") {
  const payload = Buffer.from("%PDF-1.4\nfixture");
  const checksum = createHash("sha256").update(payload).digest("hex");
  await context.env.R2.put("source", payload);
  await context.env.R2.put(
    "retained-predecessor.md",
    "Original retained bytes",
  );
  await context.db.insert(documents).values({
    id: "doc-00001",
    patientId: "patient-001",
    title: "Fixture",
    documentType: "application/pdf",
    storageKey: "source",
    checksum,
    contentType: "application/pdf",
    sizeBytes: payload.length,
    status: "pending",
    uploadedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(documentProcessingJobs).values({
    id: "job-00001",
    documentId: "doc-00001",
    patientId: "patient-001",
    jobType: kind,
    status: "queued",
    queuedAt: now,
    updatedAt: now,
  });
  await context.db.insert(documentInsights).values({
    jobId: "job-00001",
    documentId: "doc-00001",
    patientId: "patient-001",
    summary: "Original retained bytes",
    markdownStorageKey: "retained-predecessor.md",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(jobPaymentRecords).values({
    id: "payment",
    jobId: "job-00001",
    userId: "patient-001",
    serviceType: "document_ingestion",
    paymentStatus: "reserved",
    creditsCharged: 0,
    createdAt: now,
    updatedAt: now,
  });
  if (kind === "ingest")
    return createDocumentQueueMessage({
      jobId: "job-00001",
      documentId: "doc-00001",
      patientId: "patient-001",
      storageKey: "source",
      checksum,
      checksumAlgorithm: "sha256",
      contentType: "application/pdf",
      sizeBytes: payload.length,
      ingestStrategy: "gemini_pdf",
      priority: "standard",
    });
  await context.db.insert(documentRecoveryBatches).values({
    id: "batch-001",
    patientId: "patient-001",
    recoveredDocumentId: "doc-00001",
    pageCount: 2,
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  for (const page of [1, 2]) {
    await context.env.R2.put(`source-${page}`, payload);
    await context.db.insert(documentRecoveryPages).values({
      id: `page-000${page}`,
      batchId: "batch-001",
      patientId: "patient-001",
      pageNumber: page,
      storageKey: `source-${page}`,
      checksum,
      contentType: "image/jpeg",
      sizeBytes: payload.length,
      originalFileName: "synthetic.jpg",
      createdAt: now,
      updatedAt: now,
    });
  }
  return createDocumentRecoveryQueueMessage({
    jobId: "job-00001",
    batchId: "batch-001",
    recoveredDocumentId: "doc-00001",
    patientId: "patient-001",
    pageCount: 2,
    priority: "standard",
  });
}

async function reserveUploadCredit(jobId: string) {
  await context.db.insert(creditBalances).values({
    userId: "patient-001",
    balance: 10,
    freeTrialUsed: 3,
    createdAt: now,
    updatedAt: now,
  });
  const reservation = await reserveCredits(
    "patient-001",
    "document_ingestion",
    jobId,
    1,
  );
  await context.db
    .update(jobPaymentRecords)
    .set({
      creditsCharged: 1,
      reservationTransactionId: reservation.transactionId,
    })
    .where(eq(jobPaymentRecords.jobId, jobId));
}

it.each(["redelivery", "sweep"] as const)(
  "recovers an interrupted upload on the same paid job through %s",
  async (via) => {
    const message = await seed("ingest");
    await reserveUploadCredit(message.jobId);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(now);
    const job = { jobId: message.jobId };
    const logger = { info: vi.fn(), warn: vi.fn() };
    // The first worker acquired the job and disappeared before completing it.
    await claimDocumentJobForProcessing(context.db, job, 1, now, logger);
    vi.setSystemTime(now.getTime() + 120_000);
    let delivery = batch(message, 2);
    if (via === "sweep") {
      const sweep = await sweepUnenqueuedDocumentJobs(context.env);
      expect(sweep.requeued).toBe(1);
      const [envelope] = context.queues.document.drain();
      const requeued = assertDocumentMessage(envelope);
      expect(requeued.jobId).toBe(job.jobId);
      delivery = batch(requeued, 1);
    }
    ingest.mockResolvedValue(output("Recovered report"));
    await docWorker.queue(delivery.value, context.env, execution);
    await docWorker.queue(batch(message, 3).value, context.env, execution);
    expect(delivery.ack).toHaveBeenCalledOnce();
    expect(ingest).toHaveBeenCalledOnce();
    expect(
      await context.db.query.documentProcessingJobs.findFirst(),
    ).toMatchObject({
      id: job.jobId,
      status: "completed",
      attempts: 2,
    });
    expect(await context.db.query.documents.findFirst()).toMatchObject({
      status: "ready",
    });
    expect(await context.db.select().from(jobPaymentRecords)).toMatchObject([
      { jobId: job.jobId, paymentStatus: "charged" },
    ]);
    expect(
      await context.db
        .select()
        .from(creditTransactions)
        .where(eq(creditTransactions.type, "usage")),
    ).toHaveLength(1);
  },
);

it.each(["ingest", "recovery"] as const)(
  "closes an interrupted %s after its final attempt without another provider call",
  async (kind) => {
    const message = await seed(kind);
    await reserveUploadCredit(message.jobId);
    await context.db.update(documents).set({ status: "processing" });
    await context.db.update(documentProcessingJobs).set({
      status: "processing",
      currentStage: "content_ingestion",
      attempts: 5,
      maxAttempts: 5,
      startedAt: now,
      queueLeaseExpiresAt: new Date(Date.now() - 1),
    });
    const delivery = batch(message, 2);
    await docWorker.queue(delivery.value, context.env, execution);
    await docWorker.queue(batch(message, 3).value, context.env, execution);
    expect(ingest).not.toHaveBeenCalled();
    expect(recover).not.toHaveBeenCalled();
    expect(delivery.ack).toHaveBeenCalledOnce();
    expect(await context.db.query.documents.findFirst()).toMatchObject({
      status: "failed",
    });
    expect(
      await context.db.query.documentProcessingJobs.findFirst(),
    ).toMatchObject({
      status: "failed",
      attempts: 5,
      queueLeaseExpiresAt: null,
    });
    expect(await context.db.query.jobPaymentRecords.findFirst()).toMatchObject({
      paymentStatus: "refunded",
    });
    expect(
      await context.db
        .select()
        .from(creditTransactions)
        .where(eq(creditTransactions.type, "refund")),
    ).toHaveLength(1);
    if (kind === "recovery")
      expect(
        await context.db.query.documentRecoveryBatches.findFirst(),
      ).toMatchObject({ status: "failed" });
  },
);

it("retries an interrupted final claim if its failure status could not be saved", async () => {
  const message = await seed("ingest");
  await context.db.update(documentProcessingJobs).set({
    status: "processing",
    attempts: 5,
    startedAt: now,
    queueLeaseExpiresAt: new Date(Date.now() - 1),
  });
  await context.env.DB.exec(`CREATE TRIGGER reject_interruption BEFORE UPDATE OF status ON document_processing_jobs
    WHEN NEW.current_stage='processing_interrupted' BEGIN SELECT RAISE(ABORT,'injected storage failure'); END`);
  const delivery = batch(message, 2);
  await docWorker.queue(delivery.value, context.env, execution);
  expect(delivery.retry).toHaveBeenCalledOnce();
  expect(delivery.ack).not.toHaveBeenCalled();
  expect(await context.db.query.jobPaymentRecords.findFirst()).toMatchObject({
    paymentStatus: "reserved",
  });
  await context.env.DB.exec("DROP TRIGGER reject_interruption");
  await docWorker.queue(batch(message, 3).value, context.env, execution);
  expect(await context.db.query.jobPaymentRecords.findFirst()).toMatchObject({
    paymentStatus: "refunded",
  });
  expect(ingest).not.toHaveBeenCalled();
});

it("preserves a newer job when an older upload exhausts its attempts", async () => {
  const message = await seed("ingest");
  await context.db.update(documents).set({ status: "processing" });
  await context.db.update(documentProcessingJobs).set({
    status: "processing",
    attempts: 5,
    startedAt: now,
    queueLeaseExpiresAt: new Date(Date.now() - 1),
  });
  await context.db.insert(documentProcessingJobs).values({
    id: "newer-job",
    documentId: "doc-00001",
    patientId: "patient-001",
    jobType: "ingest",
    status: "queued",
    queuedAt: new Date(now.getTime() + 1000),
    updatedAt: now,
  });
  await docWorker.queue(batch(message, 2).value, context.env, execution);
  expect(await context.db.query.documents.findFirst()).toMatchObject({
    status: "processing",
  });
  expect(
    await context.db.query.documentProcessingJobs.findFirst({
      where: eq(documentProcessingJobs.id, "newer-job"),
    }),
  ).toMatchObject({ status: "queued", attempts: 0 });
  expect(await context.db.query.jobPaymentRecords.findFirst()).toMatchObject({
    paymentStatus: "refunded",
  });
  expect(ingest).not.toHaveBeenCalled();
});

it.each(["ingest", "recovery"] as const)(
  "keeps one owner while a slow %s provider call is still running",
  async (kind) => {
    const message = await seed(kind);
    await context.db.update(documentProcessingJobs).set({ attempts: 4 });
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    vi.setSystemTime(now);
    const entered = deferred();
    const release = deferred();
    const provider = kind === "ingest" ? ingest : recover;
    provider.mockImplementationOnce(async () => {
      entered.resolve();
      await release.promise;
      return output("Long report");
    });
    const first = docWorker.queue(
      batch(message, 1).value,
      context.env,
      execution,
    );
    await entered.promise;
    try {
      await vi.advanceTimersByTimeAsync(5 * 60_000);
      const sweep = await sweepUnenqueuedDocumentJobs(context.env);
      expect(sweep.requeued).toBe(0);
      const duplicate = batch(message, 2);
      await docWorker.queue(duplicate.value, context.env, execution);
      const delay = duplicate.retry.mock.calls[0]?.[0]?.delaySeconds;
      expect(delay).toBeGreaterThan(0);
      expect(delay).toBeLessThanOrEqual(120);
      expect(provider).toHaveBeenCalledOnce();
    } finally {
      release.resolve();
      await first;
    }
    expect(await context.db.query.documents.findFirst()).toMatchObject({
      status: "ready",
    });
    expect(
      await context.db.query.documentProcessingJobs.findFirst(),
    ).toMatchObject({ attempts: 5, queueLeaseExpiresAt: null });
    expect(vi.getTimerCount()).toBe(0);
  },
);

it.each([
  ["ingest", "late_publication"],
  ["ingest", "late_failure"],
  ["ingest", "late_manual_review"],
  ["recovery", "late_publication"],
  ["recovery", "late_failure"],
  ["recovery", "late_manual_review"],
] as const)(
  "fences %s %s after another delivery reclaims the same job",
  async (kind, oldOutcome) => {
    const message = await seed(kind);
    const entered = deferred();
    const resume = deferred();
    const provider = kind === "ingest" ? ingest : recover;
    if (oldOutcome === "late_failure") {
      provider.mockImplementationOnce(async () => {
        entered.resolve();
        await resume.promise;
        throw new Error("Expired attempt failed");
      });
    } else if (oldOutcome === "late_manual_review") {
      provider.mockResolvedValueOnce({
        ...output("Older attempt"),
        warnings: ["Old attempt requires review"],
      });
      if (kind === "ingest")
        structured.mockResolvedValueOnce({
          dateReview: {
            needsDateReview: false,
            usedFallbackCount: 0,
            omittedLabResultsMissingDate: 0,
            omittedTimelineEventsMissingDate: 0,
          },
          entities: { diagnoses: [], treatments: [], medications: [] },
          biomarkers: [],
          labResults: [],
          timelineEvents: [],
        });
      const prepare = context.env.DB.prepare.bind(context.env.DB);
      vi.spyOn(context.env.DB, "prepare").mockImplementation((query) => {
        const statement = prepare(query);
        return new Proxy(statement, {
          get(target, key) {
            if (key === "bind")
              return (...values: unknown[]) => {
                const bound = target.bind(...values);
                if (
                  query.startsWith('update "documents"') &&
                  values[0] === "manual_review"
                ) {
                  return new Proxy(bound, {
                    get(boundTarget, method) {
                      if (method === "raw")
                        return async () => {
                          entered.resolve();
                          await resume.promise;
                          return boundTarget.raw();
                        };
                      const value = Reflect.get(boundTarget, method);
                      return typeof value === "function"
                        ? value.bind(boundTarget)
                        : value;
                    },
                  });
                }
                return bound;
              };
            const value = Reflect.get(target, key);
            return typeof value === "function" ? value.bind(target) : value;
          },
        });
      });
    } else {
      provider.mockResolvedValueOnce(output("Older attempt"));
      const put = context.env.R2.put.bind(context.env.R2);
      vi.spyOn(context.env.R2, "put").mockImplementation(async (...args) => {
        const result = await put(...args);
        if (args[0].includes("/attempt-1-") && args[0].endsWith(".md")) {
          entered.resolve();
          await resume.promise;
        }
        return result;
      });
    }
    provider.mockResolvedValueOnce(output("Winning attempt"));
    const oldDelivery = batch(message, 0);
    const oldRun = docWorker.queue(oldDelivery.value, context.env, execution);
    await entered.promise;
    // Reclaim through the real claim API by expiring only the previous lease.
    await context.db
      .update(documentProcessingJobs)
      .set({
        queueLeaseExpiresAt: new Date(Date.now() - 1),
      })
      .where(eq(documentProcessingJobs.id, "job-00001"));
    const newDelivery = batch(message, 1);
    await docWorker.queue(newDelivery.value, context.env, execution);
    const winner = await context.db.query.documentInsights.findFirst();
    expect(winner?.summary).toBe("Winning attempt");
    expect(winner?.markdownStorageKey).toContain("/attempt-2-");
    resume.resolve();
    await oldRun;
    const retained = await context.db.query.documentInsights.findFirst();
    expect(retained).toEqual(winner);
    expect(
      await context.db.query.documentProcessingJobs.findFirst(),
    ).toMatchObject({ attempts: 2, status: "completed" });
    expect(await context.db.query.documents.findFirst()).toMatchObject({
      status: "ready",
      documentType: "Winning attempt report",
    });
    expect(
      (await context.db.select().from(timelineEvents)).map((row) => row.title),
    ).toEqual(["Winning attempt"]);
    expect(await context.db.query.jobPaymentRecords.findFirst()).toMatchObject({
      paymentStatus: "charged",
    });
    expect(
      await (
        await context.env.R2.get(retained?.markdownStorageKey ?? "missing")
      )?.text(),
    ).toBe("Winning attempt");
    expect(
      await (await context.env.R2.get("retained-predecessor.md"))?.text(),
    ).toBe("Original retained bytes");
    if (kind === "recovery")
      expect(
        await context.db.query.documentRecoveryBatches.findFirst(),
      ).toMatchObject({ status: "completed" });
    expect(oldDelivery.ack).toHaveBeenCalledOnce();
    expect(oldDelivery.retry).not.toHaveBeenCalled();
    expect(newDelivery.ack).toHaveBeenCalledOnce();
    expect(newDelivery.retry).not.toHaveBeenCalled();
  },
);

it.each([
  ["ingest", "artifact_write"],
  ["ingest", "insight_publication"],
  ["recovery", "artifact_write"],
  ["recovery", "insight_publication"],
  ["ingest", "revoked_claim"],
  ["recovery", "revoked_claim"],
] as const)(
  "respects a manual revision claim during %s %s before its new job exists",
  async (kind, boundary) => {
    const message = await seed(kind);
    const entered = deferred();
    const resume = deferred();
    (kind === "ingest" ? ingest : recover).mockResolvedValueOnce(
      output("Previous source"),
    );
    if (boundary === "artifact_write") {
      const put = context.env.R2.put.bind(context.env.R2);
      vi.spyOn(context.env.R2, "put").mockImplementation(async (...args) => {
        const result = await put(...args);
        if (args[0].includes("/attempt-1-") && args[0].endsWith(".md")) {
          entered.resolve();
          await resume.promise;
        }
        return result;
      });
    } else {
      const prepare = context.env.DB.prepare.bind(context.env.DB);
      vi.spyOn(context.env.DB, "prepare").mockImplementation((query) => {
        const statement = prepare(query);
        return new Proxy(statement, {
          get(target, key) {
            if (key === "bind")
              return (...values: unknown[]) => {
                const bound = target.bind(...values);
                if (query.startsWith('insert into "document_insights"'))
                  return new Proxy(bound, {
                    get(boundTarget, method) {
                      if (method === "raw")
                        return async () => {
                          const result = await boundTarget.raw();
                          entered.resolve();
                          await resume.promise;
                          return result;
                        };
                      const value = Reflect.get(boundTarget, method);
                      return typeof value === "function"
                        ? value.bind(boundTarget)
                        : value;
                    },
                  });
                return bound;
              };
            const value = Reflect.get(target, key);
            return typeof value === "function" ? value.bind(target) : value;
          },
        });
      });
    }
    const delivery = batch(message, 0);
    const run = docWorker.queue(delivery.value, context.env, execution);
    await entered.promise;
    const previous = await context.db.query.documentInsights.findFirst();
    const before = await context.db.query.documents.findFirst();
    // Revoke ownership either through a human document revision or a sweeper
    // requeue before the next delivery has incremented the attempt counter.
    if (boundary === "revoked_claim") {
      await context.db
        .update(documentProcessingJobs)
        .set({ status: "queued" })
        .where(eq(documentProcessingJobs.id, "job-00001"));
    } else {
      await context.db
        .update(documents)
        .set({
          status: "manual_review",
          statusVersion: (before?.statusVersion ?? 0) + 1,
        })
        .where(eq(documents.id, "doc-00001"));
    }
    resume.resolve();
    await run;
    expect(await context.db.query.documents.findFirst()).toMatchObject({
      status: boundary === "revoked_claim" ? "processing" : "manual_review",
      statusVersion:
        (before?.statusVersion ?? 0) + (boundary === "revoked_claim" ? 0 : 1),
    });
    if (boundary === "revoked_claim")
      expect(
        await context.db.query.documentProcessingJobs.findFirst(),
      ).toMatchObject({ status: "queued", attempts: 1 });
    expect(await context.db.query.documentInsights.findFirst()).toEqual(
      previous,
    );
    expect(await context.db.select().from(timelineEvents)).toHaveLength(0);
    expect(await context.db.query.jobPaymentRecords.findFirst()).toMatchObject({
      paymentStatus: "reserved",
    });
    expect(delivery.ack).toHaveBeenCalledOnce();
    expect(delivery.retry).not.toHaveBeenCalled();
  },
);
