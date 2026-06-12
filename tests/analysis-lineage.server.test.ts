import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  analysisLineage,
  documentInsights,
  documentProcessingJobs,
  documents,
  user,
} from "~/lib/database/schema";
import {
  listAnalysisRunsImpactedByDocument,
  listAnalysisRunsImpactedByInsights,
  summarizeImpactedAnalysisRuns,
} from "~/lib/services/analysis-lineage.server";

import { createTestContext } from "./utils/test-env";

describe("analysis lineage invalidation queries", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeEach(async () => {
    context = await createTestContext({ seed: false, maxBoundParameters: 100 });
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterEach(() => {
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("lists analysis runs impacted by a document", async () => {
    const now = new Date("2026-06-12T00:00:00.000Z");
    const patientId = randomUUID();
    const documentId = randomUUID();
    const unrelatedDocumentId = randomUUID();

    await seedPatient(patientId, now);
    await seedInsightParents({
      patientId,
      documentId,
      insightIds: ["insight-guideline", "insight-second-opinion"],
      now,
    });
    await seedInsightParents({
      patientId,
      documentId: unrelatedDocumentId,
      insightIds: ["insight-unrelated"],
      now,
    });
    await context.db.insert(analysisLineage).values([
      lineageRow({
        id: "lineage-guideline",
        patientId,
        documentId,
        documentInsightId: "insight-guideline",
        analysisType: "guideline_analysis",
        analysisRunId: "run-guideline",
        now,
      }),
      lineageRow({
        id: "lineage-second-opinion",
        patientId,
        documentId,
        documentInsightId: "insight-second-opinion",
        analysisType: "second_opinion",
        analysisRunId: "run-second-opinion",
        now,
      }),
      lineageRow({
        id: "lineage-unrelated",
        patientId,
        documentId: unrelatedDocumentId,
        documentInsightId: "insight-unrelated",
        analysisType: "deep_search_report",
        analysisRunId: "run-unrelated",
        now,
      }),
    ]);

    await expect(
      listAnalysisRunsImpactedByDocument(documentId),
    ).resolves.toEqual([
      expect.objectContaining({
        analysisType: "guideline_analysis",
        analysisRunId: "run-guideline",
        documentInsightId: "insight-guideline",
      }),
      expect.objectContaining({
        analysisType: "second_opinion",
        analysisRunId: "run-second-opinion",
        documentInsightId: "insight-second-opinion",
      }),
    ]);
  });

  it("lists analysis runs impacted by insight ids", async () => {
    const now = new Date("2026-06-12T00:00:00.000Z");
    const patientId = randomUUID();
    const documentId = randomUUID();

    await seedPatient(patientId, now);
    await seedInsightParents({
      patientId,
      documentId,
      insightIds: ["insight-second-opinion"],
      now,
    });
    await context.db.insert(analysisLineage).values(
      lineageRow({
        id: "lineage-second-opinion",
        patientId,
        documentId,
        documentInsightId: "insight-second-opinion",
        analysisType: "second_opinion",
        analysisRunId: "run-second-opinion",
        now,
      }),
    );

    const rows = await listAnalysisRunsImpactedByInsights([
      "insight-second-opinion",
      "missing-insight",
    ]);

    expect(rows).toEqual([
      expect.objectContaining({
        analysisType: "second_opinion",
        analysisRunId: "run-second-opinion",
        documentInsightId: "insight-second-opinion",
      }),
    ]);
  });

  it("chunks large impacted insight id queries below D1 parameter limits", async () => {
    const now = new Date("2026-06-12T00:00:00.000Z");
    const patientId = randomUUID();
    const documentId = randomUUID();

    await seedPatient(patientId, now);
    await seedInsightParents({
      patientId,
      documentId,
      insightIds: ["insight-target"],
      now,
    });
    await context.db.insert(analysisLineage).values(
      lineageRow({
        id: "lineage-target",
        patientId,
        documentId,
        documentInsightId: "insight-target",
        analysisType: "guideline_analysis",
        analysisRunId: "run-target",
        now,
      }),
    );

    const ids = [
      ...Array.from({ length: 120 }, (_, index) => `missing-${index}`),
      "insight-target",
      "insight-target",
    ];

    await expect(listAnalysisRunsImpactedByInsights(ids)).resolves.toEqual([
      expect.objectContaining({
        analysisType: "guideline_analysis",
        analysisRunId: "run-target",
        documentInsightId: "insight-target",
      }),
    ]);
  });

  it("groups impacted lineage rows by analysis run", () => {
    const rows = [
      {
        patientId: "patient-1",
        contextHash: "ctx-1",
        analysisType: "guideline_analysis" as const,
        analysisRunId: "run-1",
        documentId: "doc-1",
        documentInsightId: "insight-1",
      },
      {
        patientId: "patient-1",
        contextHash: "ctx-1",
        analysisType: "guideline_analysis" as const,
        analysisRunId: "run-1",
        documentId: "doc-2",
        documentInsightId: "insight-2",
      },
      {
        patientId: "patient-1",
        contextHash: "ctx-2",
        analysisType: "second_opinion" as const,
        analysisRunId: "run-2",
        documentId: "doc-1",
        documentInsightId: "insight-1",
      },
      {
        patientId: "patient-1",
        contextHash: "ctx-1",
        analysisType: "guideline_analysis" as const,
        analysisRunId: "run-1",
        documentId: "doc-1",
        documentInsightId: "insight-1",
      },
    ];

    expect(summarizeImpactedAnalysisRuns(rows)).toEqual([
      {
        patientId: "patient-1",
        contextHash: "ctx-1",
        analysisType: "guideline_analysis",
        analysisRunId: "run-1",
        documentIds: ["doc-1", "doc-2"],
        documentInsightIds: ["insight-1", "insight-2"],
      },
      {
        patientId: "patient-1",
        contextHash: "ctx-2",
        analysisType: "second_opinion",
        analysisRunId: "run-2",
        documentIds: ["doc-1"],
        documentInsightIds: ["insight-1"],
      },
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

  async function seedInsightParents(input: {
    patientId: string;
    documentId: string;
    insightIds: string[];
    now: Date;
  }) {
    await context.db.insert(documents).values({
      id: input.documentId,
      patientId: input.patientId,
      title: "Lineage Document",
      documentType: "report",
      sourceType: "upload",
      storageKey: `documents/${input.documentId}`,
      checksum: input.documentId.replaceAll("-", ""),
      contentType: "application/pdf",
      sizeBytes: 1024,
      language: "en",
      status: "ready",
      statusVersion: 1,
      priority: "standard",
      version: 1,
      uploadedBy: input.patientId,
      uploadedAt: input.now,
      archivedAt: null,
      documentDate: null,
      metadata: null,
      createdAt: input.now,
      updatedAt: input.now,
    });

    for (const insightId of input.insightIds) {
      await context.db.insert(documentProcessingJobs).values({
        id: insightId,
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
        queueEnqueuedAt: input.now,
        queueEnqueueError: null,
        payload: null,
        result: null,
        queuedAt: input.now,
        startedAt: input.now,
        completedAt: input.now,
        updatedAt: input.now,
      });

      await context.db.insert(documentInsights).values({
        jobId: insightId,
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
        createdAt: input.now,
        updatedAt: input.now,
      });
    }
  }
});

function lineageRow(input: {
  id: string;
  patientId: string;
  documentId: string;
  documentInsightId: string;
  analysisType: typeof analysisLineage.$inferInsert.analysisType;
  analysisRunId: string;
  now: Date;
}): typeof analysisLineage.$inferInsert {
  return {
    id: input.id,
    patientId: input.patientId,
    analysisType: input.analysisType,
    analysisRunId: input.analysisRunId,
    contextHash: "ctx-lineage",
    documentId: input.documentId,
    documentInsightId: input.documentInsightId,
    sourceJobId: null,
    createdAt: input.now,
  };
}
