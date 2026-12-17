import { randomUUID } from "node:crypto";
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
  biomarkerResults,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientProfiles,
  timelineEvents,
  user,
} from "~/lib/database/schema";

vi.mock("~/lib/env.server", () => ({
  env: {
    ENVIRONMENT: "test",
    BETTER_AUTH_SECRET: "secret",
    BETTER_AUTH_URL: "http://localhost",
    APP_BASE_URL: "http://localhost",
    GOOGLE_CLIENT_ID: "client",
    GOOGLE_CLIENT_SECRET: "secret",
    GEMINI_API_KEY: "test-key",
    GEMINI_MODEL: "gemini-4-hydrogen",
    LLM_CACHE_ENCRYPTION_KEYS: "cache-key",
    LLM_CACHE_ACTIVE_KEY_VERSION: 1,
    LLM_CACHE_DEFAULT_TTL_SECONDS: 86400,
    ADMIN_USER_IDS: [],
    SESSION_MAX_AGE_SECONDS: 1200,
    SESSION_UPDATE_AGE_SECONDS: 600,
    SESSION_FRESH_AGE_SECONDS: 300,
    SESSION_COOKIE_CACHE_MAX_AGE_SECONDS: 300,
  },
}));

import type { StructuredExtractionResult } from "~/lib/documents/structured-extraction";
import { persistStructuredData } from "~/lib/services/document-structured-data.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { createTestContext } from "./utils/test-env";

describe("biomarker is_flagged logic", () => {
  type LabResultFixture =
    StructuredExtractionResult["labResults"][number] extends infer Result
      ? Result extends StructuredExtractionResult["labResults"][number]
        ? Omit<
            Result,
            "observedAtSource" | "observedAtConfidence" | "observedAtNote"
          > &
            Partial<
              Pick<
                Result,
                "observedAtSource" | "observedAtConfidence" | "observedAtNote"
              >
            >
        : never
      : never;

  let ctx: Awaited<ReturnType<typeof createTestContext>>;
  const patientId = randomUUID();
  const documentId = randomUUID();
  const jobId = randomUUID();
  const now = new Date();

  beforeAll(async () => {
    ctx = await createTestContext({ maxBoundParameters: 100 });
  });

  afterAll(() => {
    ctx.dispose();
  });

  beforeEach(async () => {
    // Seed user, document, and processing job
    await ctx.db.delete(documentEntities);
    await ctx.db.delete(biomarkerResults);
    await ctx.db.delete(timelineEvents);
    await ctx.db.delete(patientProfiles);
    await ctx.db.delete(documentInsights);
    await ctx.db.delete(documentProcessingJobs);
    await ctx.db.delete(documents);
    await ctx.db.delete(user);

    await ctx.db.insert(user).values({
      id: patientId,
      name: "Test Patient",
      email: `${patientId}@test.com`,
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert(documents).values({
      id: documentId,
      patientId,
      storageKey: `test/${documentId}`,
      checksum: "abc123",
      contentType: "application/pdf",
      sizeBytes: 1000,
      status: "ready",
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert(documentProcessingJobs).values({
      id: jobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });
  });

  function makeStructured(
    labResults: LabResultFixture[],
  ): StructuredExtractionResult {
    const datedLabResults = labResults.map(
      (result) =>
        ({
          observedAtSource: "entry_date",
          observedAtConfidence: "high",
          observedAtNote: null,
          ...result,
        }) as StructuredExtractionResult["labResults"][number],
    );

    return {
      clinicalImplications: null,
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
      documentDateNote: null,
      entities: { diagnoses: [], treatments: [], medications: [] },
      labResults: datedLabResults,
      biomarkers: datedLabResults,
      timelineEvents: [],
      dateReview: {
        omittedLabResultsMissingDate: 0,
        omittedTimelineEventsMissingDate: 0,
      },
    };
  }

  function makeTimelineEvent(
    event: Omit<
      StructuredExtractionResult["timelineEvents"][number],
      "eventDateSource" | "eventDateConfidence" | "eventDateNote"
    > &
      Partial<
        Pick<
          StructuredExtractionResult["timelineEvents"][number],
          "eventDateSource" | "eventDateConfidence" | "eventDateNote"
        >
      >,
  ): StructuredExtractionResult["timelineEvents"][number] {
    return {
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
      ...event,
    };
  }

  async function seedInsight(insightMetadata?: Record<string, unknown>) {
    await ctx.db.insert(documentInsights).values({
      jobId,
      documentId,
      patientId,
      summary: "Seeded insight",
      insightMetadata: insightMetadata
        ? JSON.stringify(insightMetadata)
        : JSON.stringify({ schemaVersion: 1 }),
      createdAt: now,
      updatedAt: now,
    });
  }

  async function seedOtherDocument() {
    const otherDocumentId = randomUUID();
    await ctx.db.insert(documents).values({
      id: otherDocumentId,
      patientId,
      storageKey: `test/${otherDocumentId}`,
      checksum: `checksum-${otherDocumentId}`,
      contentType: "application/pdf",
      sizeBytes: 1000,
      status: "ready",
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    return otherDocumentId;
  }

  it("uses one qualitative interpretation for flags and relevance", async () => {
    const values = [
      "No somatic mutation detected",
      "No pathogenic mutation detected",
      "Mutation not detected",
      "Mutation status indeterminate",
      "Possible fusion",
      "未检出突变",
      "Mutation detected",
      "Positive (3+)",
    ];
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured(
        values.map((value) => ({
          type: "qualitative",
          name: "KRAS",
          observedAt: "2025-08-25",
          value,
          abnormalFlag: true,
          relevanceReasons: ["outside_range"],
        })),
      ),
    });
    const rows = await ctx.db.select().from(biomarkerResults);
    expect(rows).toHaveLength(values.length);
    for (const row of rows) {
      const positive = ["Mutation detected", "Positive (3+)"].includes(
        row.stringValue ?? "",
      );
      expect(row.isFlagged).toBe(positive);
      expect(row.relevanceReasons?.includes("outside_range")).toBe(positive);
    }
  });

  it("flags numeric biomarker above referenceMax when referenceMin is null", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "CA 19-9",
          value: 1161,
          unit: "U/mL",
          observedAt: "2025-08-25",
          referenceMax: 34.1,
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.isFlagged).toBe(true);
  });

  it("chunks large biomarker result inserts below the D1 parameter limit", async () => {
    const labResults: LabResultFixture[] = Array.from(
      { length: 27 },
      (_, index) => ({
        type: "qualitative",
        name: `GENE${index + 1} mutation`,
        value: "not detected",
        unit: "",
        observedAt: "2026-08-14",
        relevanceReasons: ["oncology_relevant"],
      }),
    );

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured(labResults),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(27);
  });

  it("flags numeric biomarker below referenceMin when referenceMax is null", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "CKD-EPI EGFR",
          value: 45,
          unit: "mL/min/1.73m2",
          observedAt: "2025-08-25",
          referenceMin: 60,
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.isFlagged).toBe(true);
  });

  it("does not flag numeric biomarker within both bounds", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "SODIUM",
          value: 140,
          unit: "mmol/L",
          observedAt: "2025-08-25",
          referenceMin: 136,
          referenceMax: 145,
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.isFlagged).toBe(false);
  });

  it("converts and preserves the reporting laboratory's interval", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "HEMOGLOBIN",
          value: 13,
          unit: "g/dL",
          observedAt: "2025-08-25",
          referenceMin: 11,
          referenceMax: 15,
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.value).toBe(130);
    expect(rows[0]?.unit).toBe("g/L");
    expect(rows[0]?.referenceMin).toBe(110);
    expect(rows[0]?.referenceMax).toBe(150);
    expect(rows[0]?.isFlagged).toBe(false);
  });

  it("does not flag when both reference bounds are null", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "ALBUMIN",
          value: 31,
          unit: "g/L",
          observedAt: "2025-08-25",
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.isFlagged).toBe(false);
  });

  it("preserves an explicit source abnormal flag without an interval", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "CA 19-9",
          value: 20,
          unit: "U/mL",
          abnormalFlag: true,
          observedAt: "2025-08-25",
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.referenceMin).toBeNull();
    expect(rows[0]?.referenceMax).toBeNull();
    expect(rows[0]?.isFlagged).toBe(true);
  });

  it("preserves explicit numeric source flags with partial and apparently normal complete intervals", async () => {
    await seedInsight();
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "HEMOGLOBIN",
          value: 92,
          unit: "g/L",
          observedAt: "2025-08-25",
          abnormalFlag: true,
          referenceMax: 150,
        },
        {
          type: "numeric",
          name: "ALBUMIN",
          value: 40,
          unit: "g/L",
          observedAt: "2025-08-25",
          abnormalFlag: true,
          referenceMin: 35,
          referenceMax: 50,
        },
        {
          type: "qualitative",
          name: "eGFR",
          value: ">90",
          unit: "mL/min/1.73m²",
          observedAt: "2025-08-25",
          sourcePanel: "Serum",
        },
        {
          type: "qualitative",
          name: "EGFR",
          value: "Positive",
          observedAt: "2025-08-25",
          sourcePanel: "Tumor tissue",
        },
      ]),
    });
    const rows = await ctx.db.select().from(biomarkerResults);
    expect(rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          biomarker: "HEMOGLOBIN",
          referenceMin: null,
          referenceMax: 150,
          isFlagged: true,
          relevanceReasons: expect.stringContaining('"source_flagged"'),
        }),
        expect.objectContaining({
          biomarker: "ALBUMIN",
          referenceMin: 35,
          referenceMax: 50,
          isFlagged: true,
          relevanceReasons: expect.stringContaining('"source_flagged"'),
        }),
        expect.objectContaining({
          biomarker: "eGFR",
          category: "kidney_electrolytes",
          stringValue: ">90",
          unit: "mL/min/1.73m²",
          sourcePanel: "Serum",
        }),
        expect.objectContaining({
          biomarker: "EGFR",
          category: "cancer_biomarker",
          stringValue: "Positive",
          sourcePanel: "Tumor tissue",
        }),
      ]),
    );
    const snapshot = await ensureLatestSnapshot(ctx.db, patientId);
    const lines = snapshot?.summary.split("\n") ?? [];
    expect(lines.find((line) => line.includes("| HEMOGLOBIN |"))).toMatch(
      /source_flagged[^|]*\| yes \|/u,
    );
    expect(lines.find((line) => line.includes("| ALBUMIN |"))).toMatch(
      /source_flagged[^|]*\| yes \|/u,
    );
    expect(lines.find((line) => line.includes("| eGFR · Serum |"))).toContain(
      ">90 mL/min/1.73m²",
    );
    expect(
      lines.find((line) => line.includes("| EGFR · Tumor tissue |")),
    ).toContain("Positive");
  });

  it("preserves microbiology culture findings for cancer-care monitoring", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "qualitative",
          name: "Aerobic Culture",
          value: "Negative",
          observedAt: "2025-08-25",
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.category).toBe("other_relevant");
    expect(JSON.parse(rows[0]?.relevanceReasons ?? "[]")).toContain(
      "cancer_care_monitoring",
    );
  });

  it("flags numeric biomarker above referenceMax with both bounds present", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "GLUCOSE",
          value: 12.2,
          unit: "mmol/L",
          observedAt: "2025-08-25",
          referenceMin: 3.9,
          referenceMax: 5.6,
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.isFlagged).toBe(true);
  });

  it("persists lab result category and relevance metadata", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "ALT",
          value: 88,
          unit: "U/L",
          observedAt: "2025-08-25",
          referenceMin: 7,
          referenceMax: 56,
          category: "liver_nutrition",
          relevanceReasons: ["outside_range", "cancer_care_monitoring"],
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.category).toBe("liver_nutrition");
    expect(JSON.parse(rows[0]?.relevanceReasons ?? "[]")).toEqual([
      "outside_range",
      "cancer_care_monitoring",
    ]);
  });

  it("does not persist normal routine labs that fail the lab-result gate", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "VITAMIN D",
          value: 80,
          unit: "nmol/L",
          observedAt: "2025-08-25",
          referenceMin: 50,
          referenceMax: 250,
          category: "metabolic_endocrine",
          relevanceReasons: [],
          sourcePanel: null,
          clinicalNote: null,
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(0);
  });

  it("persists normal cancer-care monitoring labs", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "HEMOGLOBIN",
          value: 142,
          unit: "g/L",
          observedAt: "2025-08-25",
          referenceMin: 130,
          referenceMax: 170,
          category: "blood_counts",
          relevanceReasons: ["cancer_care_monitoring"],
          sourcePanel: "CBC",
          clinicalNote: null,
        },
      ]),
    });

    const rows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.biomarker).toBe("HEMOGLOBIN");
    expect(rows[0]?.category).toBe("blood_counts");
    expect(JSON.parse(rows[0]?.relevanceReasons ?? "[]")).toEqual([
      "cancer_care_monitoring",
    ]);
  });

  it("sets document date when extracted and keeps manual value on re-run", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([]),
        documentDate: "2025-08-25",
        documentDateSource: "document_date",
        documentDateConfidence: "high",
        documentDateNote: null,
      },
    });

    const afterFirstRun = await ctx.db.query.documents.findFirst({
      where: eq(documents.id, documentId),
    });
    expect(afterFirstRun?.documentDate).toBe("2025-08-25");

    await ctx.db
      .update(documents)
      .set({ documentDate: "2025-09-01" })
      .where(eq(documents.id, documentId));

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([]),
        documentDate: "2025-10-15",
        documentDateSource: "document_date",
        documentDateConfidence: "high",
        documentDateNote: null,
      },
    });

    const afterSecondRun = await ctx.db.query.documents.findFirst({
      where: eq(documents.id, documentId),
    });
    expect(afterSecondRun?.documentDate).toBe("2025-09-01");
  });

  it("preserves explicit row dates when document date is authoritative", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([
          {
            type: "numeric",
            name: "CA 19-9",
            value: 400,
            unit: "U/mL",
            observedAt: "2025-08-24",
          },
        ]),
        documentDate: "2025-08-25",
        documentDateSource: "document_date",
        documentDateConfidence: "high",
        documentDateNote: null,
        timelineEvents: [
          makeTimelineEvent({
            eventType: "test",
            eventDate: "2025-08-24",
            title: "Lab panel",
            description: "Baseline biomarkers",
          }),
        ],
      },
    });

    const firstTimelineRows = await ctx.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));
    expect(firstTimelineRows).toHaveLength(1);
    expect(firstTimelineRows[0]).toMatchObject({
      eventDate: "2025-08-24",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });

    const firstBiomarkerRows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));
    expect(firstBiomarkerRows).toHaveLength(1);
    expect(firstBiomarkerRows[0]).toMatchObject({
      observedAt: "2025-08-24",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });

    await ctx.db
      .update(documents)
      .set({ documentDate: "2025-09-01" })
      .where(eq(documents.id, documentId));

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([
          {
            type: "numeric",
            name: "CA 19-9",
            value: 380,
            unit: "U/mL",
            observedAt: "2025-10-10",
          },
        ]),
        documentDate: "2025-10-15",
        documentDateSource: "document_date",
        documentDateConfidence: "high",
        documentDateNote: null,
        timelineEvents: [
          makeTimelineEvent({
            eventType: "test",
            eventDate: "2025-10-10",
            title: "Lab panel",
            description: "Follow-up biomarkers",
          }),
        ],
      },
    });

    const secondTimelineRows = await ctx.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));
    expect(secondTimelineRows).toHaveLength(1);
    expect(secondTimelineRows[0]).toMatchObject({
      eventDate: "2025-10-10",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });

    const secondBiomarkerRows = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));
    expect(secondBiomarkerRows).toHaveLength(1);
    expect(secondBiomarkerRows[0]).toMatchObject({
      observedAt: "2025-10-10",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
  });

  it("persists upload fallback provenance and date review metadata when no authoritative document date exists", async () => {
    await seedInsight({
      schemaVersion: 1,
      chunkCount: 3,
      structuredExtraction: {
        model: "existing-model",
      },
    });

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([
          {
            type: "numeric",
            name: "CA 19-9",
            value: 1161,
            unit: "U/mL",
            observedAt: "2026-03-09",
            observedAtSource: "upload_date",
            observedAtConfidence: "low",
            observedAtNote: "No body date; using upload date.",
            referenceMax: 37,
          },
        ]),
        timelineEvents: [
          makeTimelineEvent({
            eventType: "test",
            eventDate: "2026-03-09",
            eventDateSource: "upload_date",
            eventDateConfidence: "low",
            eventDateNote: "No body date; using upload date.",
            title: "Uploaded lab report",
            description: "Fallback-dated lab report.",
          }),
        ],
      },
    });

    const timeline = await ctx.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));
    expect(timeline).toHaveLength(1);
    expect(timeline[0]).toMatchObject({
      eventDate: "2026-03-09",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: "No body date; using upload date.",
    });

    const biomarkers = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));
    expect(biomarkers).toHaveLength(1);
    expect(biomarkers[0]).toMatchObject({
      observedAt: "2026-03-09",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: "No body date; using upload date.",
    });

    const insight = await ctx.db.query.documentInsights.findFirst({
      where: eq(documentInsights.jobId, jobId),
    });
    const metadata = JSON.parse(insight?.insightMetadata ?? "{}") as {
      chunkCount?: number;
      structuredExtraction?: {
        model?: string;
        dateReview?: Record<string, unknown>;
      };
    };
    expect(metadata.chunkCount).toBe(3);
    expect(metadata.structuredExtraction?.model).toBe("existing-model");
    expect(metadata.structuredExtraction?.dateReview).toEqual({
      required: true,
      lowConfidenceTimelineEvents: 1,
      lowConfidenceLabResults: 1,
      omittedLabResultsMissingDate: 0,
      omittedTimelineEventsMissingDate: 0,
    });
  });

  it("keeps a high-confidence biomarker when only a cross-document upload fallback duplicate exists", async () => {
    const otherDocumentId = await seedOtherDocument();
    await ctx.db.insert(biomarkerResults).values({
      id: randomUUID(),
      patientId,
      documentId: otherDocumentId,
      sourceJobId: null,
      biomarker: "CA 19-9",
      resultType: "numeric",
      value: 1161,
      stringValue: null,
      unit: "U/mL",
      referenceMin: null,
      referenceMax: 37,
      isFlagged: true,
      observedAt: "2026-03-09",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: "No body date; using upload date.",
      category: "cancer_biomarker",
      relevanceReasons: JSON.stringify(["oncology_relevant"]),
      sourcePanel: null,
      clinicalNote: null,
      createdAt: now,
      updatedAt: now,
    });

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: makeStructured([
        {
          type: "numeric",
          name: "CA 19-9",
          value: 1180,
          unit: "U/mL",
          observedAt: "2026-03-09",
          observedAtSource: "entry_date",
          observedAtConfidence: "high",
          observedAtNote: null,
          referenceMax: 37,
        },
      ]),
    });

    const biomarkers = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    expect(biomarkers).toHaveLength(1);
    expect(biomarkers[0]).toMatchObject({
      biomarker: "CA 19-9",
      observedAt: "2026-03-09",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
    });
  });

  it("keeps a high-confidence timeline event when only a cross-document upload fallback duplicate exists", async () => {
    const otherDocumentId = await seedOtherDocument();
    await ctx.db.insert(timelineEvents).values({
      id: randomUUID(),
      patientId,
      documentId: otherDocumentId,
      sourceJobId: null,
      eventType: "test",
      eventDate: "2026-03-09",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: "No body date; using upload date.",
      title: "CA 19-9 panel",
      description: "Fallback-dated lab report.",
      metadata: JSON.stringify({ source: "test" }),
      createdAt: now,
      updatedAt: now,
    });

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([]),
        timelineEvents: [
          makeTimelineEvent({
            eventType: "test",
            eventDate: "2026-03-09",
            eventDateSource: "entry_date",
            eventDateConfidence: "high",
            eventDateNote: null,
            title: "CA 19-9 panel",
            description: "Tumor marker panel.",
          }),
        ],
      },
    });

    const timeline = await ctx.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));

    expect(timeline).toHaveLength(1);
    expect(timeline[0]).toMatchObject({
      eventType: "test",
      eventDate: "2026-03-09",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      title: "CA 19-9 panel",
    });
  });

  it("does not promote upload fallback document dates to high-confidence child provenance", async () => {
    await seedInsight({
      schemaVersion: 1,
      chunkCount: 3,
      structuredExtraction: {
        model: "existing-model",
      },
    });

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([
          {
            type: "numeric",
            name: "CA 19-9",
            value: 1161,
            unit: "U/mL",
            observedAt: "2026-03-09",
            observedAtSource: "upload_date",
            observedAtConfidence: "low",
            observedAtNote: "No body date; using upload date.",
            referenceMax: 37,
          },
        ]),
        documentDate: "2026-03-09",
        documentDateSource: "upload_date",
        documentDateConfidence: "low",
        documentDateNote: "No body date; using upload date.",
        timelineEvents: [
          makeTimelineEvent({
            eventType: "test",
            eventDate: "2026-03-09",
            eventDateSource: "upload_date",
            eventDateConfidence: "low",
            eventDateNote: "No body date; using upload date.",
            title: "Uploaded lab report",
            description: "Fallback-dated lab report.",
          }),
        ],
      },
    });

    const document = await ctx.db.query.documents.findFirst({
      where: eq(documents.id, documentId),
    });
    expect(document).toMatchObject({
      documentDate: "2026-03-09",
      documentDateSource: "upload_date",
      documentDateConfidence: "low",
      documentDateNote: "No body date; using upload date.",
    });

    const timeline = await ctx.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));
    expect(timeline).toHaveLength(1);
    expect(timeline[0]).toMatchObject({
      eventDate: "2026-03-09",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: "No body date; using upload date.",
    });

    const biomarkers = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));
    expect(biomarkers).toHaveLength(1);
    expect(biomarkers[0]).toMatchObject({
      observedAt: "2026-03-09",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: "No body date; using upload date.",
    });

    const insight = await ctx.db.query.documentInsights.findFirst({
      where: eq(documentInsights.jobId, jobId),
    });
    const metadata = JSON.parse(insight?.insightMetadata ?? "{}") as {
      structuredExtraction?: {
        dateReview?: Record<string, unknown>;
      };
    };
    expect(metadata.structuredExtraction?.dateReview).toEqual({
      required: true,
      lowConfidenceTimelineEvents: 1,
      lowConfidenceLabResults: 1,
      omittedLabResultsMissingDate: 0,
      omittedTimelineEventsMissingDate: 0,
    });
  });

  it("does not treat legacy document dates without authoritative provenance as child date authority", async () => {
    await ctx.db
      .update(documents)
      .set({
        documentDate: "2026-03-09",
        documentDateSource: null,
        documentDateConfidence: null,
        documentDateNote: null,
      })
      .where(eq(documents.id, documentId));

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([
          {
            type: "numeric",
            name: "CA 19-9",
            value: 1161,
            unit: "U/mL",
            observedAt: "2026-03-09",
            observedAtSource: "upload_date",
            observedAtConfidence: "low",
            observedAtNote: "No body date; using upload date.",
            referenceMax: 37,
          },
        ]),
        documentDate: null,
        documentDateSource: null,
        documentDateConfidence: null,
        documentDateNote: null,
        timelineEvents: [
          makeTimelineEvent({
            eventType: "test",
            eventDate: "2026-03-09",
            eventDateSource: "upload_date",
            eventDateConfidence: "low",
            eventDateNote: "No body date; using upload date.",
            title: "Uploaded lab report",
            description: "Fallback-dated lab report.",
          }),
        ],
      },
    });

    const timeline = await ctx.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));
    expect(timeline).toHaveLength(1);
    expect(timeline[0]).toMatchObject({
      eventDate: "2026-03-09",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: "No body date; using upload date.",
    });

    const biomarkers = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));
    expect(biomarkers).toHaveLength(1);
    expect(biomarkers[0]).toMatchObject({
      observedAt: "2026-03-09",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: "No body date; using upload date.",
    });
  });

  it("upgrades upload fallback document dates on later high-confidence extraction", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([
          {
            type: "numeric",
            name: "CA 19-9",
            value: 1161,
            unit: "U/mL",
            observedAt: "2026-03-09",
            observedAtSource: "upload_date",
            observedAtConfidence: "low",
            observedAtNote: "No body date; using upload date.",
            referenceMax: 37,
          },
        ]),
        documentDate: "2026-03-09",
        documentDateSource: "upload_date",
        documentDateConfidence: "low",
        documentDateNote: "No body date; using upload date.",
        timelineEvents: [
          makeTimelineEvent({
            eventType: "test",
            eventDate: "2026-03-09",
            eventDateSource: "upload_date",
            eventDateConfidence: "low",
            eventDateNote: "No body date; using upload date.",
            title: "Uploaded lab report",
            description: "Fallback-dated lab report.",
          }),
        ],
      },
    });

    const reprocessJobId = randomUUID();
    await ctx.db.insert(documentProcessingJobs).values({
      id: reprocessJobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "completed",
      queuedAt: new Date(now.getTime() + 1000),
      updatedAt: new Date(now.getTime() + 1000),
    });

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId: reprocessJobId,
      structured: {
        ...makeStructured([
          {
            type: "numeric",
            name: "CA 19-9",
            value: 450,
            unit: "U/mL",
            observedAt: "2026-03-09",
            observedAtSource: "upload_date",
            observedAtConfidence: "low",
            observedAtNote: "Fallback from upload date.",
            referenceMax: 37,
          },
        ]),
        documentDate: "2026-03-10",
        documentDateSource: "document_date",
        documentDateConfidence: "high",
        documentDateNote: "Report Date field.",
        timelineEvents: [
          makeTimelineEvent({
            eventType: "test",
            eventDate: "2026-03-09",
            eventDateSource: "upload_date",
            eventDateConfidence: "low",
            eventDateNote: "Fallback from upload date.",
            title: "CA 19-9 panel",
            description: "Tumor marker panel.",
          }),
        ],
      },
    });

    const document = await ctx.db.query.documents.findFirst({
      where: eq(documents.id, documentId),
    });
    expect(document).toMatchObject({
      documentDate: "2026-03-10",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: "Report Date field.",
    });

    const timeline = await ctx.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));
    expect(timeline).toHaveLength(1);
    expect(timeline[0]).toMatchObject({
      eventDate: "2026-03-10",
      eventDateSource: "document_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });

    const biomarkers = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));
    expect(biomarkers).toHaveLength(1);
    expect(biomarkers[0]).toMatchObject({
      observedAt: "2026-03-10",
      observedAtSource: "document_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
  });

  it("backfills document date provenance and applies authoritative provenance to child rows", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([
          {
            type: "numeric",
            name: "CA 19-9",
            value: 450,
            unit: "U/mL",
            observedAt: "2026-03-09",
            observedAtSource: "upload_date",
            observedAtConfidence: "low",
            observedAtNote: "Fallback from upload date.",
            referenceMax: 37,
          },
        ]),
        documentDate: "2026-03-10",
        documentDateSource: "document_date",
        documentDateConfidence: "high",
        documentDateNote: "Report Date field.",
        timelineEvents: [
          makeTimelineEvent({
            eventType: "test",
            eventDate: "2026-03-09",
            eventDateSource: "upload_date",
            eventDateConfidence: "low",
            eventDateNote: "Fallback from upload date.",
            title: "CA 19-9 panel",
            description: "Tumor marker panel.",
          }),
        ],
      },
    });

    const document = await ctx.db.query.documents.findFirst({
      where: eq(documents.id, documentId),
    });
    expect(document).toMatchObject({
      documentDate: "2026-03-10",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: "Report Date field.",
    });

    const timeline = await ctx.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));
    expect(timeline).toHaveLength(1);
    expect(timeline[0]).toMatchObject({
      eventDate: "2026-03-10",
      eventDateSource: "document_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });

    const biomarkers = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));
    expect(biomarkers).toHaveLength(1);
    expect(biomarkers[0]).toMatchObject({
      observedAt: "2026-03-10",
      observedAtSource: "document_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
  });

  it("uses stored document date as authoritative without overwriting document provenance", async () => {
    await ctx.db
      .update(documents)
      .set({
        documentDate: "2026-03-08",
        documentDateSource: "manual",
        documentDateConfidence: "high",
        documentDateNote: "Clinician-entered date.",
      })
      .where(eq(documents.id, documentId));

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([
          {
            type: "numeric",
            name: "CA 19-9",
            value: 480,
            unit: "U/mL",
            observedAt: "2026-03-09",
            observedAtSource: "upload_date",
            observedAtConfidence: "low",
            observedAtNote: "Fallback from upload date.",
            referenceMax: 37,
          },
        ]),
        documentDate: "2026-03-10",
        documentDateSource: "document_date",
        documentDateConfidence: "high",
        documentDateNote: "Report Date field.",
        timelineEvents: [
          makeTimelineEvent({
            eventType: "test",
            eventDate: "2026-03-09",
            eventDateSource: "upload_date",
            eventDateConfidence: "low",
            eventDateNote: "Fallback from upload date.",
            title: "CA 19-9 panel",
            description: "Tumor marker panel.",
          }),
        ],
      },
    });

    const document = await ctx.db.query.documents.findFirst({
      where: eq(documents.id, documentId),
    });
    expect(document).toMatchObject({
      documentDate: "2026-03-08",
      documentDateSource: "manual",
      documentDateConfidence: "high",
      documentDateNote: "Clinician-entered date.",
    });

    const timeline = await ctx.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));
    expect(timeline).toHaveLength(1);
    expect(timeline[0]).toMatchObject({
      eventDate: "2026-03-08",
      eventDateSource: "document_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });

    const biomarkers = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));
    expect(biomarkers).toHaveLength(1);
    expect(biomarkers[0]).toMatchObject({
      observedAt: "2026-03-08",
      observedAtSource: "document_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
  });

  it("requires date review when missing-date omissions are recorded without low-confidence rows", async () => {
    await seedInsight({
      schemaVersion: 1,
      storageKey: "documents/example.pdf",
    });

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([]),
        dateReview: {
          omittedLabResultsMissingDate: 2,
          omittedTimelineEventsMissingDate: 1,
        },
      },
    });

    const insight = await ctx.db.query.documentInsights.findFirst({
      where: eq(documentInsights.jobId, jobId),
    });
    const metadata = JSON.parse(insight?.insightMetadata ?? "{}") as {
      storageKey?: string;
      structuredExtraction?: {
        dateReview?: Record<string, unknown>;
      };
    };
    expect(metadata.storageKey).toBe("documents/example.pdf");
    expect(metadata.structuredExtraction?.dateReview).toEqual({
      required: true,
      lowConfidenceTimelineEvents: 0,
      lowConfidenceLabResults: 0,
      omittedLabResultsMissingDate: 2,
      omittedTimelineEventsMissingDate: 1,
    });
  });

  it("persists timeline batches that would exceed D1's parameter limit in one insert", async () => {
    const events = Array.from({ length: 12 }, (_, index) =>
      makeTimelineEvent({
        eventType: "treatment",
        eventDate: "2025-08-25",
        title: `Treatment milestone ${index + 1}`,
        description: "Extracted from the treatment record.",
      }),
    );

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([]),
        timelineEvents: events,
      },
    });

    const rows = await ctx.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));

    expect(rows).toHaveLength(12);
  });

  it("does not mutate the patient profile from unreviewed AI diagnoses", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([]),
        entities: {
          diagnoses: [
            "Polycythemia",
            "Suspected hepatocellular carcinoma (HCC)",
          ],
          treatments: [],
          medications: [],
        },
      },
    });

    const profile = await ctx.db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, patientId),
    });

    expect(profile).toBeUndefined();
  });

  it("deduplicates extracted document entities before persistence", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([]),
        entities: {
          diagnoses: ["NSCLC", "nsclc", " NSCLC "],
          treatments: ["Osimertinib", "osimertinib"],
          medications: ["Metformin", "metformin"],
        },
      },
    });

    const rows = await ctx.db
      .select({
        entityType: documentEntities.entityType,
        value: documentEntities.value,
      })
      .from(documentEntities)
      .where(eq(documentEntities.documentId, documentId));

    expect(rows).toEqual(
      expect.arrayContaining([
        { entityType: "diagnosis", value: "NSCLC" },
        { entityType: "treatment", value: "Osimertinib" },
        { entityType: "medication", value: "Metformin" },
      ]),
    );
    expect(rows).toHaveLength(3);
  });

  it("skips structured persistence for older same-timestamp jobs", async () => {
    const newerJobId = randomUUID();
    await ctx.db.insert(documentProcessingJobs).values({
      id: newerJobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "queued",
      queuedAt: now,
      updatedAt: now,
    });

    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([
          {
            type: "numeric",
            name: "CA 19-9",
            value: 1161,
            unit: "U/mL",
            referenceMax: 37,
            observedAt: "2026-06-11",
          },
        ]),
        timelineEvents: [
          makeTimelineEvent({
            eventType: "test",
            eventDate: "2026-06-11",
            title: "Stale event",
            description: "Should not be persisted",
          }),
        ],
      },
    });

    const biomarkers = await ctx.db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));
    const events = await ctx.db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));

    expect(biomarkers).toHaveLength(0);
    expect(events).toHaveLength(0);
  });

  it("does not backfill the patient profile from incidental lab diagnoses alone", async () => {
    await persistStructuredData({
      db: ctx.db,
      documentId,
      patientId,
      jobId,
      structured: {
        ...makeStructured([]),
        entities: {
          diagnoses: ["Polycythemia", "Hypoalbuminemia"],
          treatments: [],
          medications: [],
        },
      },
    });

    const profile = await ctx.db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, patientId),
    });

    expect(profile).toBeUndefined();
  });
});
