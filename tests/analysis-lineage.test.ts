import { randomUUID } from "node:crypto";
import {
  recordAnalysisLineageForInsights,
  recordExecutionAnalysisLineage,
  requireSnapshotLineage,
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

  it("requires an exact manifest before new work can use a historical snapshot", () => {
    for (const metadata of [
      null,
      '{"documentIds":["doc"]}',
      "{",
      JSON.stringify({
        sourceInsights: [
          { documentId: "doc", documentInsightId: "", sourceJobId: "job" },
        ],
      }),
    ]) {
      expect(() =>
        requireSnapshotLineage("patient", { inputHash: "s1", metadata }),
      ).toThrow("analysis_source_manifest_required");
    }
    expect(
      requireSnapshotLineage("patient", {
        inputHash: "s1",
        metadata: serializePatientSnapshotMetadata({ sourceInsights: [] }),
      }),
    ).toEqual({ patientId: "patient", contextHash: "s1", sources: [] });
  });
  it("scopes a historical manifest lookup by both patient and hash", async () => {
    const patientId = randomUUID();
    await seedPatient(patientId, new Date());
    await seedSnapshot({
      patientId,
      contextHash: "same-hash",
      documentIds: [],
      at: new Date(),
    });
    const outcome = await recordExecutionAnalysisLineage({
      db: context.db,
      patientId: "different-patient",
      contextHash: "same-hash",
      analysisType: "guideline_analysis",
      analysisRunId: "report",
    });
    expect(outcome).toEqual({ status: "unknown", inserted: 0 });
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
