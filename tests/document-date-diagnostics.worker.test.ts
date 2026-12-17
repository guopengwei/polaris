import { createHash, randomUUID } from "node:crypto";
import { createDocumentQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import {
  documentInsights,
  documentProcessingJobs,
  documents,
  timelineEvents,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

vi.mock("@workers/doc/gemini", () => ({
  generateGeminiMarkdown: vi.fn().mockResolvedValue({
    sourceText: "Report Date: 2025-09-16\nHemoglobin: 9.8 g/dL",
    markdown: "Report Date: 2025-09-16\nHemoglobin: 9.8 g/dL",
    summary: "CBC report",
    model: "test-model",
    latencyMs: 1,
    documentType: "Lab report",
  }),
  GeminiExtractionError: class extends Error {},
}));
vi.mock("~/lib/documents/structured-extraction", async (original) => ({
  ...(await original<typeof import("~/lib/documents/structured-extraction")>()),
  extractStructuredInsights: vi.fn().mockResolvedValue({
    clinicalImplications: null,
    documentDate: "2025-09-16",
    documentDateSource: "document_date",
    documentDateConfidence: "high",
    entities: { diagnoses: [], treatments: [], medications: [] },
    labResults: [],
    biomarkers: [],
    timelineEvents: [],
    dateReview: {
      omittedLabResultsMissingDate: 1,
      omittedTimelineEventsMissingDate: 0,
    },
    dateRepair: { attempts: 1, appliedCorrections: 0 },
  }),
}));

let context: Awaited<ReturnType<typeof createTestContext>>;
beforeAll(async () => {
  context = await createTestContext();
  (
    globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
  ).__CLOUDFLARE_ENV__ = context.env;
});
afterAll(() => {
  delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
    .__CLOUDFLARE_ENV__;
  context.dispose();
});

it.each(["missing_clinical_dates", "unresolved_lab_results"])(
  "holds incomplete clinical facts for %s",
  checkIncomplete,
);

async function checkIncomplete(reason: string) {
  if (reason === "unresolved_lab_results") {
    const { extractStructuredInsights, __private__ } = await import(
      "~/lib/documents/structured-extraction"
    );
    vi.mocked(extractStructuredInsights).mockResolvedValueOnce(
      __private__.normaliseStructuredPayload({
        entities: { diagnoses: ["Synthetic diagnosis"] },
        labResults: [
          { name: "CEA", value: "1.234", unit: "ng/mL", date: "2025-09-16" },
        ],
      }),
    );
  }

  const patientId = randomUUID();
  const documentId = randomUUID();
  const jobId = randomUUID();
  const now = new Date();
  const storageKey = `docs/${documentId}.jpg`;
  const binary = new Uint8Array([1, 2, 3, 4]);
  const checksum = createHash("sha256").update(binary).digest("hex");
  await context.db.insert(user).values({
    id: patientId,
    name: "Synthetic patient",
    email: `${patientId}@example.com`,
    emailVerified: true,
    role: "patient",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(documents).values({
    id: documentId,
    patientId,
    title: "CBC report",
    sourceType: "upload",
    storageKey,
    checksum,
    contentType: "image/jpeg",
    sizeBytes: 4,
    language: "en",
    status: "pending",
    priority: "standard",
    version: 1,
    uploadedBy: patientId,
    uploadedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(documentProcessingJobs).values({
    id: jobId,
    documentId,
    patientId,
    jobType: "ingest",
    status: "queued",
    queuedAt: now,
    updatedAt: now,
  });
  await context.env.R2.put(storageKey, binary);
  const message = createDocumentQueueMessage({
    jobId,
    documentId,
    patientId,
    storageKey,
    checksum,
    checksumAlgorithm: "sha256",
    contentType: "image/jpeg",
    sizeBytes: 4,
    ingestStrategy: "gemini_image",
    priority: "standard",
  });
  const worker = (await import("@workers/doc")).default;
  await worker.queue(
    {
      queue: "documents",
      metadata: { metrics: { backlogCount: 1, backlogBytes: 0 } },
      messages: [
        {
          id: randomUUID(),
          timestamp: now,
          attempts: 0,
          body: message,
          ack() {},
          retry() {},
        },
      ],
      ackAll() {},
      retryAll() {},
    },
    context.env,
    {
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
    },
  );
  const document = await context.db.query.documents.findFirst({
    where: eq(documents.id, documentId),
  });
  const insight = await context.db.query.documentInsights.findFirst({
    where: eq(documentInsights.documentId, documentId),
  });
  expect(document?.status).toBe("manual_review");
  expect(JSON.parse(insight?.insightMetadata ?? "{}").manualReviewReason).toBe(
    reason,
  );
  if (reason === "unresolved_lab_results") {
    expect(
      JSON.parse(insight?.extractionMetadata ?? "{}").labOccurrences,
    ).toMatchObject([
      { raw: { value: "1.234" }, disposition: "unresolved_value" },
    ]);
    return;
  }
  expect(
    JSON.parse(insight?.extractionMetadata ?? "{}").dateValidation,
  ).toEqual({
    omittedLabResultsMissingDate: 1,
    omittedTimelineEventsMissingDate: 0,
    repairAttempts: 1,
    appliedCorrections: 0,
  });
  expect(
    await context.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId)),
  ).toHaveLength(0);
}
