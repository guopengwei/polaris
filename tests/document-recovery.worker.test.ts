import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";
import {
  createDocumentRecoveryQueueMessage,
  type DocumentRecoveryQueueMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  biomarkerResults,
  documentInsights,
  documentProcessingJobs,
  documentRecoveryBatches,
  documentRecoveryPages,
  documents,
  jobPaymentRecords,
  patientContextSnapshots,
  timelineEvents,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

const recoverMock = vi.fn();
const structuredExtractionMock = vi.fn();

vi.mock("@workers/doc/recovery-gemini", () => ({
  recoverMultipageReportMarkdown: recoverMock,
}));

vi.mock("~/lib/documents/structured-extraction", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("~/lib/documents/structured-extraction")
    >();
  return {
    ...actual,
    extractStructuredInsights: structuredExtractionMock,
  };
});

describe("document recovery worker", () => {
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
    context.dispose();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(async () => {
    await context.db.delete(documentInsights).run();
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(timelineEvents).run();
    await context.db.delete(documentRecoveryPages).run();
    await context.db.delete(documentRecoveryBatches).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(documents).run();
    recoverMock.mockReset();
    structuredExtractionMock.mockReset();
    structuredExtractionMock.mockResolvedValue({
      clinicalImplications: "Follow up with oncology.",
      documentDate: "2026-05-01",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
      entities: { diagnoses: [], treatments: [], medications: [] },
      labResults: [],
      biomarkers: [],
      timelineEvents: [
        {
          eventType: "test",
          eventDate: "2026-05-01",
          eventDateSource: "entry_date",
          eventDateConfidence: "high",
          eventDateNote: null,
          title: "Recovered pathology report",
          description: "Recovered from page photos.",
        },
      ],
    });
  });

  it("recovers ordered pages into one document insight", async () => {
    const seeded = await seedRecoveryBatch(context);
    recoverMock.mockResolvedValueOnce({
      markdown: "# Pathology Report\nRecovered content.",
      summary: "Recovered report shows stable findings.",
      model: "gemini-4-hydrogen",
      latencyMs: 100,
      documentType: "Pathology report",
      warnings: [],
      rawResponse: { id: "recovery-response" },
    });

    await docWorker.queue(
      createBatch(seeded.message),
      context.env,
      executionContext(),
    );
    expect(structuredExtractionMock).toHaveBeenCalledWith(
      expect.objectContaining({
        documentTitle: "Recovered report",
        fallbackDate: null,
      }),
    );

    expect(recoverMock).toHaveBeenCalledWith(
      expect.objectContaining({
        pages: [
          expect.objectContaining({ pageNumber: 1 }),
          expect.objectContaining({ pageNumber: 2 }),
        ],
      }),
    );

    const document = await context.db.query.documents.findFirst({
      where: eq(documents.id, seeded.documentId),
    });
    expect(document?.status).toBe("ready");
    expect(document?.documentType).toBe("Pathology report");

    const insight = await context.db.query.documentInsights.findFirst({
      where: eq(documentInsights.documentId, seeded.documentId),
    });
    expect(insight?.summary).toBe("Recovered report shows stable findings.");
    expect(insight?.markdown).toBeNull();
    expect(insight?.extractedText).toBeNull();
    expect(insight?.markdownStorageKey).toMatch(
      new RegExp(
        `^insights/${seeded.patientId}/${seeded.documentId}/${seeded.jobId}/.+\\.md$`,
      ),
    );
    expect(insight?.extractedTextStorageKey).toMatch(
      new RegExp(
        `^insights/${seeded.patientId}/${seeded.documentId}/${seeded.jobId}/.+\\.txt$`,
      ),
    );
    await expect(
      (await context.env.R2.get(insight?.markdownStorageKey ?? ""))?.text(),
    ).resolves.toContain("Recovered content");
    await expect(
      (
        await context.env.R2.get(insight?.extractedTextStorageKey ?? "")
      )?.text(),
    ).resolves.toContain("Recovered content");
    expect(insight?.artifactMetadata).toContain('"storage":"r2"');

    const events = await context.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, seeded.documentId));
    expect(events).toHaveLength(1);

    const snapshot = await context.db.query.patientContextSnapshots.findFirst({
      where: eq(patientContextSnapshots.patientId, seeded.patientId),
    });
    expect(snapshot?.documentCount).toBe(1);
    expect(snapshot?.summary).toContain(
      "Recovered report shows stable findings.",
    );

    await context.db.delete(patientContextSnapshots).run();
    await context.db
      .update(documentProcessingJobs)
      .set({ currentStage: "snapshot_refresh_pending" })
      .where(eq(documentProcessingJobs.id, seeded.jobId));
    await docWorker.scheduled(
      {
        cron: "*/5 * * * *",
        scheduledTime: Date.now(),
        noRetry() {},
      } as ScheduledEvent,
      context.env,
      executionContext(),
    );

    const repairedSnapshot =
      await context.db.query.patientContextSnapshots.findFirst({
        where: eq(patientContextSnapshots.patientId, seeded.patientId),
      });
    const repairedJob = await context.db.query.documentProcessingJobs.findFirst(
      {
        where: eq(documentProcessingJobs.id, seeded.jobId),
      },
    );
    expect(repairedSnapshot?.documentCount).toBe(1);
    expect(repairedJob?.currentStage).toBe("completed");
  });

  it.each(["missing_clinical_dates", "empty_structured_results"])(
    "holds warning-free recovery with %s outside current evidence",
    async (reason) => {
      const seeded = await seedRecoveryBatch(context);
      recoverMock.mockResolvedValueOnce({
        markdown: "Synthetic result",
        summary: "Recovered report",
        model: "test",
        documentType: "Lab report",
        latencyMs: 1,
        warnings: [],
      });
      const missing = reason === "missing_clinical_dates";
      const labs = missing
        ? [
            {
              name: "CEA",
              type: "numeric",
              value: 3,
              unit: "ng/mL",
              observedAt: "2025-01-01",
              observedAtSource: "entry_date",
              observedAtConfidence: "high",
            },
          ]
        : [];
      structuredExtractionMock.mockResolvedValueOnce({
        entities: { diagnoses: [], treatments: [], medications: [] },
        clinicalImplications: "Unverified impression",
        labResults: labs,
        biomarkers: labs,
        timelineEvents: [],
        dateReview: {
          omittedTimelineEventsMissingDate: missing ? 1 : 0,
          omittedLabResultsMissingDate: 0,
        },
      });
      await docWorker.queue(
        createBatch(seeded.message),
        context.env,
        executionContext(),
      );
      const document = await context.db.query.documents.findFirst({
        where: eq(documents.id, seeded.documentId),
      });
      const job = await context.db.query.documentProcessingJobs.findFirst({
        where: eq(documentProcessingJobs.id, seeded.jobId),
      });
      const insight = await context.db.query.documentInsights.findFirst({
        where: eq(documentInsights.jobId, seeded.jobId),
      });
      expect(document?.status).toBe("manual_review");
      expect(job?.status).toBe("needs_manual_review");
      expect(
        JSON.parse(insight?.insightMetadata ?? "{}").manualReviewReason,
      ).toBe(reason);
      expect(insight?.clinicalImplications).toBeNull();
      expect(await context.db.select().from(biomarkerResults)).toHaveLength(0);
      expect(
        await context.db.select().from(patientContextSnapshots),
      ).toHaveLength(0);
    },
  );

  it("marks partial recovery as manual review", async () => {
    const seeded = await seedRecoveryBatch(context);
    recoverMock.mockResolvedValueOnce({
      markdown: "# Partial Report\nPage 2 is unreadable.",
      summary: "Recovered with unreadable page warnings.",
      model: "gemini-4-hydrogen",
      latencyMs: 100,
      documentType: "Recovered report",
      warnings: ["Page 2 is unreadable."],
      rawResponse: { id: "partial-response" },
    });

    await docWorker.queue(
      createBatch(seeded.message),
      context.env,
      executionContext(),
    );

    const document = await context.db.query.documents.findFirst({
      where: eq(documents.id, seeded.documentId),
    });
    expect(document?.status).toBe("manual_review");

    const batch = await context.db.query.documentRecoveryBatches.findFirst({
      where: eq(documentRecoveryBatches.id, seeded.batchId),
    });
    expect(batch?.status).toBe("needs_manual_review");
    expect(batch?.recoveryMetadata).toContain("Page 2 is unreadable");

    const insight = await context.db.query.documentInsights.findFirst({
      where: eq(documentInsights.documentId, seeded.documentId),
    });
    const metadata = insight?.insightMetadata
      ? (JSON.parse(insight.insightMetadata) as Record<string, unknown>)
      : {};
    expect(metadata).toMatchObject({
      schemaVersion: 1,
      needsManualReview: true,
      manualReviewReason: "extraction_error",
      manualReviewDetail: "Page 2 is unreadable.",
    });
  });

  it("defers duplicate recovery deliveries for jobs already claimed by another consumer", async () => {
    // D1 stores timestamps to the second. Pin time so crossing a wall-clock
    // second during dispatch cannot shorten the asserted lease delay.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-09-05T00:00:00.000Z"));
    const seeded = await seedRecoveryBatch(context);
    const now = new Date();
    await context.db
      .update(documents)
      .set({ status: "processing", updatedAt: now })
      .where(eq(documents.id, seeded.documentId));
    await context.db
      .update(documentProcessingJobs)
      .set({
        status: "processing",
        currentStage: "content_ingestion",
        attempts: 2,
        startedAt: now,
        updatedAt: now,
      })
      .where(eq(documentProcessingJobs.id, seeded.jobId));
    await context.db
      .update(documentRecoveryBatches)
      .set({ status: "processing", startedAt: now, updatedAt: now })
      .where(eq(documentRecoveryBatches.id, seeded.batchId));

    const ack = vi.fn();
    const retry = vi.fn();

    await docWorker.queue(
      createBatch(seeded.message, { ack, retry }),
      context.env,
      executionContext(),
    );

    const job = await context.db.query.documentProcessingJobs.findFirst({
      where: eq(documentProcessingJobs.id, seeded.jobId),
    });
    const insights = await context.db.select().from(documentInsights);

    expect(recoverMock).not.toHaveBeenCalled();
    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledWith({ delaySeconds: 1800 });
    expect(job?.status).toBe("processing");
    expect(job?.attempts).toBe(2);
    expect(insights).toHaveLength(0);
  });

  it("marks stale recovery jobs superseded and refunds reserved payment after mid-flight supersession", async () => {
    const seeded = await seedRecoveryBatch(context);
    const newerJobId = randomUUID();
    const now = new Date();

    await context.db.insert(jobPaymentRecords).values({
      id: randomUUID(),
      userId: seeded.patientId,
      serviceType: "document_ingestion",
      jobId: seeded.jobId,
      paymentStatus: "reserved",
      reservationTransactionId: null,
      creditsCharged: 1,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    recoverMock.mockImplementationOnce(async () => {
      const supersededAt = new Date(Date.now() + 1_000);
      const staleMarkdownKey = `insights/${seeded.patientId}/${seeded.documentId}/${seeded.jobId}.md`;
      const staleExtractedTextKey = `insights/${seeded.patientId}/${seeded.documentId}/${seeded.jobId}.txt`;
      await context.env.R2.put(staleMarkdownKey, "stale recovery markdown");
      await context.env.R2.put(
        staleExtractedTextKey,
        "stale recovery extracted text",
      );
      await context.db.insert(documentProcessingJobs).values({
        id: newerJobId,
        documentId: seeded.documentId,
        patientId: seeded.patientId,
        jobType: "ingest",
        status: "queued",
        priority: "standard",
        attempts: 0,
        maxAttempts: 5,
        lastError: null,
        traceId: randomUUID(),
        payload: JSON.stringify({ supersedes: seeded.jobId }),
        queuedAt: supersededAt,
        startedAt: null,
        completedAt: null,
        updatedAt: supersededAt,
      });
      await context.db.insert(documentInsights).values({
        jobId: seeded.jobId,
        documentId: seeded.documentId,
        patientId: seeded.patientId,
        summary: "Stale recovery insight should be cleaned up.",
        clinicalImplications: null,
        highlights: null,
        extractedText: "stale",
        markdown: "stale",
        extractionMethod: "gemini_image",
        extractionMetadata: null,
        insightMetadata: null,
        markdownStorageKey: staleMarkdownKey,
        extractedTextStorageKey: staleExtractedTextKey,
        artifactMetadata: JSON.stringify({ storage: "r2" }),
        tokenCount: 1,
        reviewedAt: null,
        reviewedBy: null,
        createdAt: supersededAt,
        updatedAt: supersededAt,
      });
      await context.db.insert(timelineEvents).values({
        id: randomUUID(),
        patientId: seeded.patientId,
        documentId: seeded.documentId,
        sourceJobId: seeded.jobId,
        eventType: "test",
        eventDate: "2026-06-01",
        title: "Stale recovery event",
        description: "Should be cleaned up.",
        metadata: null,
        createdAt: supersededAt,
        updatedAt: supersededAt,
      });

      return {
        markdown: "# Stale Recovery\nOlder recovery completed late.",
        summary: "Older recovery result should not win.",
        model: "gemini-4-hydrogen",
        latencyMs: 100,
        documentType: "Older recovery type",
        warnings: [],
        rawResponse: { id: "stale-recovery-response" },
      };
    });

    await docWorker.queue(
      createBatch(seeded.message),
      context.env,
      executionContext(),
    );

    const document = await context.db.query.documents.findFirst({
      where: eq(documents.id, seeded.documentId),
    });
    const job = await context.db.query.documentProcessingJobs.findFirst({
      where: eq(documentProcessingJobs.id, seeded.jobId),
    });
    const batch = await context.db.query.documentRecoveryBatches.findFirst({
      where: eq(documentRecoveryBatches.id, seeded.batchId),
    });
    const payment = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.jobId, seeded.jobId),
    });
    const insight = await context.db.query.documentInsights.findFirst({
      where: eq(documentInsights.jobId, seeded.jobId),
    });
    const events = await context.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, seeded.documentId));
    const staleMarkdownKey = `insights/${seeded.patientId}/${seeded.documentId}/${seeded.jobId}.md`;
    const staleExtractedTextKey = `insights/${seeded.patientId}/${seeded.documentId}/${seeded.jobId}.txt`;

    expect(document?.status).toBe("processing");
    expect(document?.documentType).toBe("Recovered report");
    expect(job).toMatchObject({
      status: "completed",
      currentStage: "superseded",
      lastError: `Superseded by job ${newerJobId}`,
    });
    expect(batch).toMatchObject({
      status: "failed",
      lastError: `Superseded by job ${newerJobId}`,
    });
    expect(payment?.paymentStatus).toBe("refunded");
    // Excluded historical revisions remain resolvable after supersession.
    expect(insight?.jobId).toBe(seeded.jobId);
    expect(events).toHaveLength(1);
    await expect(context.env.R2.head(staleMarkdownKey)).resolves.not.toBeNull();
    await expect(
      context.env.R2.head(staleExtractedTextKey),
    ).resolves.not.toBeNull();
  });
});

async function seedRecoveryBatch(
  context: Awaited<ReturnType<typeof createTestContext>>,
) {
  const patientId = randomUUID();
  const documentId = randomUUID();
  const jobId = randomUUID();
  const batchId = randomUUID();
  const now = new Date();
  const pageKeys = [
    `document-recovery/${patientId}/${batchId}/page-01.jpg`,
    `document-recovery/${patientId}/${batchId}/page-02.jpg`,
  ];

  await context.db.insert(user).values({
    id: patientId,
    name: "Recovery Worker Patient",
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
    title: "Recovered report",
    documentType: "Recovered report",
    sourceType: "recovered_report",
    storageKey: `recovered-reports/${patientId}/${batchId}/manifest.json`,
    checksum: "a".repeat(64),
    contentType: "application/vnd.polaris.recovered-report",
    sizeBytes: 12,
    language: "en",
    status: "pending",
    priority: "standard",
    version: 1,
    uploadedBy: patientId,
    uploadedAt: now,
    archivedAt: null,
    metadata: JSON.stringify({ recoveryBatchId: batchId, pageCount: 2 }),
    createdAt: now,
    updatedAt: now,
  });

  await context.db.insert(documentProcessingJobs).values({
    id: jobId,
    documentId,
    patientId,
    jobType: "recover_multipage_report",
    status: "queued",
    priority: "standard",
    attempts: 0,
    maxAttempts: 5,
    lastError: null,
    traceId: randomUUID(),
    payload: JSON.stringify({ batchId, pageCount: 2 }),
    queuedAt: now,
    startedAt: null,
    completedAt: null,
    updatedAt: now,
  });

  await context.db.insert(documentRecoveryBatches).values({
    id: batchId,
    patientId,
    recoveredDocumentId: documentId,
    uploadedBy: patientId,
    sourceType: "upload",
    status: "queued",
    pageCount: 2,
    language: "en",
    priority: "standard",
    paymentRecordId: null,
    lastError: null,
    recoveryMetadata: null,
    queuedAt: now,
    startedAt: null,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  for (const [index, storageKey] of pageKeys.entries()) {
    const payload = Buffer.from([0xff, 0xd8, 0xff, index + 1]);
    await context.env.R2.put(storageKey, payload);
    await context.db.insert(documentRecoveryPages).values({
      id: randomUUID(),
      batchId,
      patientId,
      pageNumber: index + 1,
      storageKey,
      checksum: `${index + 1}`.repeat(64).slice(0, 64),
      contentType: "image/jpeg",
      sizeBytes: payload.byteLength,
      originalFileName: `page-${index + 1}.jpg`,
      qualityMetadata: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  const message = createDocumentRecoveryQueueMessage({
    jobId,
    batchId,
    recoveredDocumentId: documentId,
    patientId,
    pageCount: 2,
    priority: "standard",
    traceId: randomUUID(),
  });

  return {
    patientId,
    documentId,
    jobId,
    batchId,
    message,
    uploadedAt: now.toISOString().slice(0, 10),
  };
}

function createBatch(
  message: DocumentRecoveryQueueMessage,
  options: {
    attempts?: number;
    ack?: () => void;
    retry?: (options?: { delaySeconds?: number }) => void;
  } = {},
) {
  return {
    queue: "documents",
    messages: [
      {
        id: randomUUID(),
        timestamp: new Date(),
        attempts: options.attempts ?? 0,
        body: message,
        ack: options.ack ?? (() => {}),
        retry: options.retry ?? (() => {}),
      },
    ],
    metadata: {
      metrics: {
        backlogCount: 1,
        backlogBytes: 0,
      },
    },
    ackAll() {},
    retryAll() {},
  } satisfies MessageBatch<DocumentRecoveryQueueMessage>;
}

function executionContext(): ExecutionContext {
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
  };
}
