import { createHash, randomUUID } from "node:crypto";
import worker from "@workers/doc";
import { createDocumentQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import {
  biomarkerResults,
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
          {
            name: "KRAS",
            value: "No somatic mutation detected",
            date: "2025-09-16",
            sourcePanel: "Panel B",
          },
          { name: "CEA", value: 12, unit: 4, date: "2025-09-16" },
        ],
        timelineEvents: [
          {
            eventType: "treatment",
            title: "Valid event",
            eventDate: "2025-09-16",
          },
          { eventType: "surgery", title: "Undated surgery" },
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
      { raw: { name: "KRAS" }, disposition: "accepted", candidateIndex: 0 },
      { raw: { name: "CEA" }, disposition: "invalid_row" },
    ]);
    const { getPatientActionDetails } = await import(
      "~/lib/services/patient-action-queries.server"
    );
    const { resolvePatientAction } = await import(
      "~/lib/services/patient-action-resolution.server"
    );
    const { getPatientLabResults, getPatientTimeline } = await import(
      "~/lib/services/patient-dashboard.server"
    );
    const { issue, evidence } = await getPatientActionDetails(
      patientId,
      patientId,
      `document:${documentId}`,
    );
    expect(
      await context.db
        .select()
        .from(biomarkerResults)
        .where(eq(biomarkerResults.documentId, documentId)),
    ).toHaveLength(0);
    expect(await getPatientLabResults(patientId)).toHaveLength(0);
    const record = evidence[0];
    expect(record?.staged).toBe(true);
    expect(record?.labResults).toMatchObject([
      { name: "KRAS", sourcePanel: "Panel B", sourceRows: ["0:labResults:1"] },
    ]);
    const surgery = {
      reviewId: "undated:0:timelineEvents:1",
      eventType: "surgery",
      title: "Undated surgery",
      description: "",
      eventDate: "",
    };
    expect(record?.timelineEvents).toMatchObject([
      { title: "Valid event" },
      surgery,
    ]);
    expect(record?.entities).toMatchObject([
      { kind: "diagnosis", value: "Synthetic diagnosis" },
    ]);
    expect(record?.unresolvedLabs.map((row) => row.id)).toEqual([
      "0:labResults:0",
      "0:labResults:2",
    ]);
    const input = {
      patientId,
      actorId: patientId,
      issueId: issue.id,
      expectedRevision: issue.revision,
      sourceFingerprint: issue.fingerprint,
      idempotencyKey: "review-mixed",
      decision: {
        type: "document",
        markdown: "Reviewed synthetic source",
        reason: "Checked original",
        facts: {
          diagnoses: ["Synthetic diagnosis"],
          treatments: [],
          medications: [],
          sourceJobId: jobId,
        },
      },
    };
    await expect(resolvePatientAction(input)).rejects.toMatchObject({
      status: 422,
    });
    expect(await getPatientLabResults(patientId)).toHaveLength(0);
    const correctedLab = {
      ...input,
      decision: {
        ...input.decision,
        facts: {
          ...input.decision.facts,
          labResults: [
            {
              reviewId: "correction:0:labResults:0",
              type: "numeric",
              name: "CEA",
              value: 1.234,
              unit: "ng/mL",
              observedAt: "2025-09-16",
              dateConfirmed: true,
            },
          ],
          removedLabIds: [],
          excludedLabOccurrences: ["0:labResults:2"],
        },
      },
    };
    await expect(resolvePatientAction(correctedLab)).rejects.toMatchObject({
      status: 422,
    });
    expect(await getPatientTimeline(patientId)).toHaveLength(0);
    const result = await resolvePatientAction({
      ...correctedLab,
      decision: {
        ...correctedLab.decision,
        facts: {
          ...correctedLab.decision.facts,
          timelineEvents: [
            { ...surgery, eventDate: "2025-09-14", dateConfirmed: true },
          ],
        },
      },
    });
    expect(result.state).toBe("saved");
    const labs = await getPatientLabResults(patientId);
    expect(labs).toHaveLength(2);
    expect(labs.find((row) => row.biomarker === "KRAS")).toMatchObject({
      sourcePanel: "Panel B",
      isFlagged: false,
      dateSource: "entry_date",
    });
    expect(labs.find((row) => row.biomarker === "CEA")).toMatchObject({
      value: 1.234,
      dateSource: "manual",
      dateConfidence: "high",
    });
    expect(await getPatientTimeline(patientId)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ title: "Valid event" }),
        expect.objectContaining({
          title: "Undated surgery",
          eventDate: "2025-09-14",
        }),
      ]),
    );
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
