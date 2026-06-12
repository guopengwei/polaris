import { randomUUID } from "node:crypto";
import {
  parseSnapshotDocumentIds,
  recordAnalysisLineage,
  recordAnalysisLineageForDocuments,
  recordAnalysisLineageForInsights,
  resolveLatestInsightIdsForContext,
  resolveLatestInsightIdsForDocuments,
} from "@workers/shared/analysis-lineage";
import {
  loadGuidelineContextSeed,
  loadTrialMatchSeed,
} from "@workers/shared/clinical-context-reuse";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  clinicalTrialMatches,
  documentInsights,
  documentProcessingJobs,
  documents,
  guidelineAnalysisRuns,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";
import { serializePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { createTestContext } from "./utils/test-env";

describe("analysis lineage helpers", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeEach(async () => {
    context = await createTestContext({ seed: false });
  });

  afterEach(() => {
    context.dispose();
  });

  it("parses legacy comma-separated snapshot document ids", () => {
    expect(parseSnapshotDocumentIds("doc-1, doc-2,,doc-3")).toEqual([
      "doc-1",
      "doc-2",
      "doc-3",
    ]);
  });

  it("parses legacy JSON snapshot document ids", () => {
    expect(
      parseSnapshotDocumentIds(JSON.stringify(["doc-1", "doc-2"])),
    ).toEqual(["doc-1", "doc-2"]);
  });

  it("parses structured metadata document ids before legacy text", () => {
    expect(
      parseSnapshotDocumentIds("legacy-1", {
        documentIds: ["doc-1", "doc-2"],
      }),
    ).toEqual(["doc-1", "doc-2"]);
  });

  it("parses serialized structured metadata document ids before legacy text", () => {
    expect(
      parseSnapshotDocumentIds(
        "legacy-1",
        serializePatientSnapshotMetadata({
          documentIds: ["doc-1", "doc-2"],
        }),
      ),
    ).toEqual(["doc-1", "doc-2"]);
  });

  it("resolves latest document insights for a context hash", async () => {
    const patientId = randomUUID();
    const oldDocumentId = randomUUID();
    const newDocumentId = randomUUID();
    const olderInsightJobId = randomUUID();
    const latestInsightJobId = randomUUID();
    const secondInsightJobId = randomUUID();
    const now = new Date("2026-06-12T00:00:00.000Z");

    await seedPatient(patientId, now);
    await seedInsightFixture({
      patientId,
      documentId: oldDocumentId,
      jobId: olderInsightJobId,
      updatedAt: new Date("2026-06-11T00:00:00.000Z"),
    });
    await seedInsightFixture({
      patientId,
      documentId: oldDocumentId,
      jobId: latestInsightJobId,
      updatedAt: new Date("2026-06-12T00:00:00.000Z"),
    });
    await seedInsightFixture({
      patientId,
      documentId: newDocumentId,
      jobId: secondInsightJobId,
      updatedAt: new Date("2026-06-10T00:00:00.000Z"),
    });
    await seedSnapshot({
      patientId,
      contextHash: "ctx-lineage",
      documentIds: [oldDocumentId, newDocumentId],
      at: now,
    });

    const insights = await resolveLatestInsightIdsForContext({
      db: context.db,
      patientId,
      contextHash: "ctx-lineage",
    });

    expect(insights).toEqual([
      expect.objectContaining({
        documentId: oldDocumentId,
        documentInsightId: latestInsightJobId,
      }),
      expect.objectContaining({
        documentId: newDocumentId,
        documentInsightId: secondInsightJobId,
      }),
    ]);
  });

  it("resolves latest document insights for explicit document ids", async () => {
    const patientId = randomUUID();
    const documentId = randomUUID();
    const olderInsightJobId = randomUUID();
    const latestInsightJobId = randomUUID();
    const now = new Date("2026-06-12T00:00:00.000Z");

    await seedPatient(patientId, now);
    await seedInsightFixture({
      patientId,
      documentId,
      jobId: olderInsightJobId,
      updatedAt: new Date("2026-06-11T00:00:00.000Z"),
    });
    await seedInsightFixture({
      patientId,
      documentId,
      jobId: latestInsightJobId,
      updatedAt: now,
    });

    await expect(
      resolveLatestInsightIdsForDocuments({
        db: context.db,
        patientId,
        documentIds: [documentId, documentId],
      }),
    ).resolves.toEqual([
      expect.objectContaining({
        documentId,
        documentInsightId: latestInsightJobId,
      }),
    ]);
  });

  it("resolves snapshots by patient and context hash together", async () => {
    const otherPatientId = randomUUID();
    const patientId = randomUUID();
    const documentId = randomUUID();
    const insightJobId = randomUUID();
    const now = new Date("2026-06-12T00:00:00.000Z");

    await seedPatient(otherPatientId, now);
    await seedPatient(patientId, now);
    await seedSnapshot({
      patientId: otherPatientId,
      contextHash: "ctx-shared",
      documentIds: [],
      at: now,
    });
    await seedInsightFixture({
      patientId,
      documentId,
      jobId: insightJobId,
      updatedAt: now,
    });
    await seedSnapshot({
      patientId,
      contextHash: "ctx-shared",
      documentIds: [documentId],
      at: now,
    });

    await expect(
      resolveLatestInsightIdsForContext({
        db: context.db,
        patientId,
        contextHash: "ctx-shared",
      }),
    ).resolves.toEqual([
      expect.objectContaining({
        documentId,
        documentInsightId: insightJobId,
      }),
    ]);
  });

  it("does not resolve foreign document insights from snapshot metadata", async () => {
    const patientId = randomUUID();
    const otherPatientId = randomUUID();
    const foreignDocumentId = randomUUID();
    const foreignInsightJobId = randomUUID();
    const now = new Date("2026-06-12T00:00:00.000Z");

    await seedPatient(patientId, now);
    await seedPatient(otherPatientId, now);
    await seedInsightFixture({
      patientId: otherPatientId,
      documentId: foreignDocumentId,
      jobId: foreignInsightJobId,
      updatedAt: now,
    });
    await seedSnapshot({
      patientId,
      contextHash: "ctx-foreign-document",
      documentIds: [foreignDocumentId],
      at: now,
    });

    await expect(
      resolveLatestInsightIdsForContext({
        db: context.db,
        patientId,
        contextHash: "ctx-foreign-document",
      }),
    ).resolves.toEqual([]);
  });

  it("uses stable tie-breakers when insight timestamps match", async () => {
    const patientId = randomUUID();
    const documentId = randomUUID();
    const now = new Date("2026-06-12T00:00:00.000Z");

    await seedPatient(patientId, now);
    await seedInsightFixture({
      patientId,
      documentId,
      jobId: "job-z",
      createdAt: now,
      updatedAt: now,
    });
    await seedInsightFixture({
      patientId,
      documentId,
      jobId: "job-a",
      createdAt: now,
      updatedAt: now,
    });
    await seedSnapshot({
      patientId,
      contextHash: "ctx-tie-breaker",
      documentIds: [documentId],
      at: now,
    });

    await expect(
      resolveLatestInsightIdsForContext({
        db: context.db,
        patientId,
        contextHash: "ctx-tie-breaker",
      }),
    ).resolves.toEqual([
      expect.objectContaining({
        documentId,
        documentInsightId: "job-z",
      }),
    ]);
  });

  it("records lineage idempotently for the latest insights", async () => {
    const patientId = randomUUID();
    const documentId = randomUUID();
    const olderInsightJobId = randomUUID();
    const latestInsightJobId = randomUUID();
    const now = new Date("2026-06-12T00:00:00.000Z");

    await seedPatient(patientId, now);
    await seedInsightFixture({
      patientId,
      documentId,
      jobId: olderInsightJobId,
      updatedAt: new Date("2026-06-11T00:00:00.000Z"),
    });
    await seedInsightFixture({
      patientId,
      documentId,
      jobId: latestInsightJobId,
      updatedAt: now,
    });
    await seedSnapshot({
      patientId,
      contextHash: "ctx-lineage",
      documentIds: [documentId],
      at: now,
    });

    await recordAnalysisLineage({
      db: context.db,
      patientId,
      contextHash: "ctx-lineage",
      analysisType: "guideline_analysis",
      analysisRunId: "run-1",
    });
    await recordAnalysisLineage({
      db: context.db,
      patientId,
      contextHash: "ctx-lineage",
      analysisType: "guideline_analysis",
      analysisRunId: "run-1",
    });

    const rows = await context.db.query.analysisLineage.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      patientId,
      analysisType: "guideline_analysis",
      analysisRunId: "run-1",
      contextHash: "ctx-lineage",
      documentId,
      documentInsightId: latestInsightJobId,
      sourceJobId: latestInsightJobId,
    });
  });

  it("records explicit-document lineage idempotently", async () => {
    const patientId = randomUUID();
    const documentId = randomUUID();
    const latestInsightJobId = randomUUID();
    const now = new Date("2026-06-12T00:00:00.000Z");

    await seedPatient(patientId, now);
    await seedInsightFixture({
      patientId,
      documentId,
      jobId: latestInsightJobId,
      updatedAt: now,
    });

    await expect(
      recordAnalysisLineageForDocuments({
        db: context.db,
        patientId,
        contextHash: "mtb-input-hash",
        analysisType: "molecular_tumor_board",
        analysisRunId: "mtb-run",
        documentIds: [documentId],
      }),
    ).resolves.toEqual({ inserted: 1 });
    await expect(
      recordAnalysisLineageForDocuments({
        db: context.db,
        patientId,
        contextHash: "mtb-input-hash",
        analysisType: "molecular_tumor_board",
        analysisRunId: "mtb-run",
        documentIds: [documentId],
      }),
    ).resolves.toEqual({ inserted: 0 });

    const rows = await context.db.query.analysisLineage.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      patientId,
      contextHash: "mtb-input-hash",
      analysisType: "molecular_tumor_board",
      analysisRunId: "mtb-run",
      documentId,
      documentInsightId: latestInsightJobId,
      sourceJobId: latestInsightJobId,
    });
  });

  it("records exact source insights idempotently", async () => {
    const patientId = randomUUID();
    const documentId = randomUUID();
    const selectedInsightJobId = randomUUID();
    const now = new Date("2026-06-12T00:00:00.000Z");

    await seedPatient(patientId, now);
    await seedInsightFixture({
      patientId,
      documentId,
      jobId: selectedInsightJobId,
      updatedAt: now,
    });

    await expect(
      recordAnalysisLineageForInsights({
        db: context.db,
        patientId,
        contextHash: "mtb-input-hash",
        analysisType: "molecular_tumor_board",
        analysisRunId: "mtb-run",
        insights: [
          {
            documentId,
            documentInsightId: selectedInsightJobId,
            sourceJobId: selectedInsightJobId,
          },
          {
            documentId,
            documentInsightId: selectedInsightJobId,
            sourceJobId: selectedInsightJobId,
          },
        ],
      }),
    ).resolves.toEqual({ inserted: 1 });
    await expect(
      recordAnalysisLineageForInsights({
        db: context.db,
        patientId,
        contextHash: "mtb-input-hash",
        analysisType: "molecular_tumor_board",
        analysisRunId: "mtb-run",
        insights: [
          {
            documentId,
            documentInsightId: selectedInsightJobId,
            sourceJobId: selectedInsightJobId,
          },
        ],
      }),
    ).resolves.toEqual({ inserted: 0 });

    const rows = await context.db.query.analysisLineage.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      patientId,
      contextHash: "mtb-input-hash",
      analysisType: "molecular_tumor_board",
      analysisRunId: "mtb-run",
      documentId,
      documentInsightId: selectedInsightJobId,
      sourceJobId: selectedInsightJobId,
    });
  });

  it("loads completed guideline analysis seeds for a context hash", async () => {
    const patientId = randomUUID();
    const now = new Date("2026-06-12T00:00:00.000Z");

    await seedPatient(patientId, now);
    const snapshotId = await seedSnapshot({
      patientId,
      contextHash: "ctx-guideline",
      documentIds: [],
      at: now,
    });
    await context.db.insert(guidelineAnalysisRuns).values([
      {
        id: "older-run",
        patientId,
        guidelineId: "nccn-rectal",
        audience: "patient",
        snapshotId,
        contextHash: "ctx-guideline",
        language: "en",
        summary: "Older summary",
        sections: null,
        analysis: "Older analysis",
        pdfKey: null,
        status: "completed",
        currentStage: "completed",
        model: "test-model",
        latencyMs: 10,
        metadata: null,
        generatedAt: new Date("2026-06-10T00:00:00.000Z"),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "latest-run",
        patientId,
        guidelineId: "nccn-colon",
        audience: "patient",
        snapshotId,
        contextHash: "ctx-guideline",
        language: "en",
        summary: "Latest summary",
        sections: null,
        analysis: "guideline-supported treatment path",
        pdfKey: null,
        status: "completed",
        currentStage: "completed",
        model: "test-model",
        latencyMs: 10,
        metadata: null,
        generatedAt: new Date("2026-06-12T00:00:00.000Z"),
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await expect(
      loadGuidelineContextSeed({
        db: context.db,
        patientId,
        contextHash: "ctx-guideline",
        language: "en",
      }),
    ).resolves.toMatchObject({
      analysisRunId: "latest-run",
      summary: "Latest summary",
      analysis: "guideline-supported treatment path",
    });
  });

  it("falls back to caregiver guideline seeds when no patient seed exists", async () => {
    const patientId = randomUUID();
    const now = new Date("2026-06-12T00:00:00.000Z");

    await seedPatient(patientId, now);
    const snapshotId = await seedSnapshot({
      patientId,
      contextHash: "ctx-caregiver-guideline",
      documentIds: [],
      at: now,
    });
    await context.db.insert(guidelineAnalysisRuns).values({
      id: "caregiver-run",
      patientId,
      guidelineId: "nccn-colon",
      audience: "caregiver",
      snapshotId,
      contextHash: "ctx-caregiver-guideline",
      language: "en",
      summary: "Caregiver summary",
      sections: null,
      analysis: "caregiver-generated treatment path",
      pdfKey: null,
      status: "completed",
      currentStage: "completed",
      model: "test-model",
      latencyMs: 10,
      metadata: null,
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await expect(
      loadGuidelineContextSeed({
        db: context.db,
        patientId,
        contextHash: "ctx-caregiver-guideline",
        language: "en",
      }),
    ).resolves.toMatchObject({
      analysisRunId: "caregiver-run",
      summary: "Caregiver summary",
      analysis: "caregiver-generated treatment path",
    });
  });

  it("loads trial match seeds in ranking order", async () => {
    const patientId = randomUUID();
    const now = new Date("2026-06-12T00:00:00.000Z");

    await seedPatient(patientId, now);
    await context.db.insert(clinicalTrialMatches).values([
      {
        id: "trial-low",
        patientId,
        nctId: "NCT00000001",
        trialTitle: "Lower ranked trial",
        phase: null,
        trialStatus: "Recruiting",
        sponsor: null,
        location: "Boston",
        decision: "Potential Fit",
        rankingScore: 20,
        rationale: "Lower",
        matchedCriteria: null,
        missingInformation: null,
        contextHash: "ctx-trials",
        matchedAt: now,
        createdAt: now,
      },
      {
        id: "trial-high",
        patientId,
        nctId: "NCT00000002",
        trialTitle: "Higher ranked trial",
        phase: null,
        trialStatus: "Recruiting",
        sponsor: null,
        location: "Boston",
        decision: "Potential Fit",
        rankingScore: 90,
        rationale: "Higher",
        matchedCriteria: null,
        missingInformation: null,
        contextHash: "ctx-trials",
        matchedAt: now,
        createdAt: now,
      },
    ]);

    const trials = await loadTrialMatchSeed({
      db: context.db,
      patientId,
      contextHash: "ctx-trials",
      limit: 2,
    });

    expect(trials.map((trial) => trial.nctId)).toEqual([
      "NCT00000002",
      "NCT00000001",
    ]);
  });

  async function seedPatient(patientId: string, now: Date) {
    await context.db.insert(user).values({
      id: patientId,
      name: "Lineage Patient",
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
  }

  async function seedSnapshot(input: {
    patientId: string;
    contextHash: string;
    documentIds: string[];
    at: Date;
  }) {
    const snapshotId = `snapshot-${input.patientId}-${input.contextHash}`;
    await context.db.insert(patientContextSnapshots).values({
      id: snapshotId,
      patientId: input.patientId,
      snapshotLevel: "patient",
      schemaVersion: 1,
      inputHash: input.contextHash,
      documentIds: JSON.stringify(input.documentIds),
      documentCount: input.documentIds.length,
      summary: "Snapshot summary",
      metadata: serializePatientSnapshotMetadata({
        documentIds: input.documentIds,
      }),
      tokenCount: null,
      generatedAt: input.at,
      lastAccessedAt: input.at,
      createdAt: input.at,
    });
    return snapshotId;
  }

  async function seedInsightFixture(input: {
    patientId: string;
    documentId: string;
    jobId: string;
    createdAt?: Date;
    updatedAt: Date;
  }) {
    const now = input.createdAt ?? input.updatedAt;

    await context.db
      .insert(documents)
      .values({
        id: input.documentId,
        patientId: input.patientId,
        title: "Document",
        documentType: "report",
        sourceType: "upload",
        storageKey: `documents/${input.documentId}`,
        checksum: input.jobId.replaceAll("-", ""),
        contentType: "application/pdf",
        sizeBytes: 1024,
        language: "en",
        status: "ready",
        priority: "standard",
        version: 1,
        uploadedBy: input.patientId,
        uploadedAt: now,
        archivedAt: null,
        metadata: null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();

    await context.db.insert(documentProcessingJobs).values({
      id: input.jobId,
      documentId: input.documentId,
      patientId: input.patientId,
      jobType: "ingest",
      status: "completed",
      currentStage: "completed",
      priority: "standard",
      attempts: 1,
      maxAttempts: 5,
      lastError: null,
      traceId: randomUUID(),
      payload: null,
      result: null,
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      updatedAt: now,
    });

    await context.db.insert(documentInsights).values({
      jobId: input.jobId,
      documentId: input.documentId,
      patientId: input.patientId,
      summary: "Summary",
      clinicalImplications: null,
      highlights: null,
      extractedText: null,
      markdown: null,
      extractedTextStorageKey: null,
      markdownStorageKey: null,
      artifactMetadata: null,
      extractionMethod: "gemini_pdf",
      extractionMetadata: null,
      insightMetadata: null,
      tokenCount: 10,
      reviewedAt: null,
      reviewedBy: null,
      createdAt: now,
      updatedAt: input.updatedAt,
    });
  }
});
