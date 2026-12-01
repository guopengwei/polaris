import { randomUUID } from "node:crypto";
import {
  recordExecutionAnalysisLineage,
  requireSnapshotLineage,
} from "@workers/shared/analysis-lineage";
import { createNewLlmJob } from "@workers/shared/llm-jobs/runtime";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import admin from "~/lib/auth/admin-defaults.json";
import {
  analysisLineage,
  llmJobs,
  patientContextSnapshots,
} from "~/lib/database/schema";
import { serializePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { scheduleGuidelineAnalysisJob } from "~/lib/services/guideline-worker.server";
import * as snapshots from "~/lib/services/patient-context.server";
import { scheduleSecondOpinionJob } from "~/lib/services/second-opinion-worker.server";
import {
  seedLineageDocumentWithInsights,
  seedLineageSnapshot,
} from "./utils/analysis-lineage-fixtures";
import { createTestContext } from "./utils/test-env";

let c: Awaited<ReturnType<typeof createTestContext>>;
const patientId = admin.id;
const contextHash = "original-hash";
beforeEach(async () => {
  c = await createTestContext({ seed: false });
  vi.stubGlobal("__CLOUDFLARE_ENV__", c.env);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  c.dispose();
});
it("pins canonical sources before dispatch, preserves them after correction and rejects an ambiguous execution pin", async () => {
  const [doc, old, newer, executionId] = [
    randomUUID(),
    randomUUID(),
    randomUUID(),
    randomUUID(),
  ] as const;
  await seedLineageDocumentWithInsights(c.db, {
    patientId,
    documentId: doc,
    olderInsightJobId: old,
    latestInsightJobId: newer,
    at: new Date(),
  });
  const original = {
    documentId: doc,
    documentInsightId: old,
    sourceJobId: old,
  };
  const corrected = {
    documentId: doc,
    documentInsightId: newer,
    sourceJobId: newer,
  };
  const metadata = serializePatientSnapshotMetadata({
    sourceInsights: [original],
  });
  await seedLineageSnapshot(c.db, {
    snapshotId: "s",
    patientId,
    contextHash,
    at: new Date(),
    summary: "original",
    sourceInsights: [original],
  });
  const pin = requireSnapshotLineage(patientId, {
    inputHash: contextHash,
    metadata,
  });
  const job = {
    id: executionId,
    worker: "deep-search" as const,
    jobType: "deep-search",
    patientId,
  };
  const ambiguous = {
    ...pin,
    sources: [original, { ...original, sourceJobId: newer }],
  };
  expect(() =>
    createNewLlmJob(c.db, { ...job, payload: { analysisLineage: ambiguous } }),
  ).toThrow("analysis_source_manifest_required");
  await createNewLlmJob(c.db, { ...job, payload: { analysisLineage: pin } });
  await c.db
    .update(patientContextSnapshots)
    .set({
      metadata: serializePatientSnapshotMetadata({
        sourceInsights: [corrected],
      }),
    })
    .where(eq(patientContextSnapshots.id, "s"));
  const publish = {
    db: c.db,
    patientId,
    contextHash,
    analysisType: "deep_search_report" as const,
    analysisRunId: "report",
    executionId,
  };
  expect(await recordExecutionAnalysisLineage(publish)).toEqual({
    status: "exact",
    inserted: 1,
  });
  expect(
    await recordExecutionAnalysisLineage({
      ...publish,
      completedRedelivery: true,
    }),
  ).toEqual({ status: "exact", inserted: 0 });
  expect(await c.db.query.analysisLineage.findMany()).toMatchObject([
    { sourceJobId: old },
  ]);
  await c.db
    .update(llmJobs)
    .set({ payload: JSON.stringify({ analysisLineage: ambiguous }) })
    .where(eq(llmJobs.id, executionId));
  expect(
    await recordExecutionAnalysisLineage({
      ...publish,
      analysisRunId: "invalid",
    }),
  ).toEqual({ status: "unknown", inserted: 0 });
  expect((await c.db.select().from(analysisLineage)).length).toBe(1);
});
it("rejects paid canonical guideline and second-opinion requests before charging or contacting the Worker", async () => {
  await seedLineageSnapshot(c.db, {
    snapshotId: "s",
    patientId,
    contextHash,
    at: new Date(),
    summary: "historical",
  });
  await c.db.update(patientContextSnapshots).set({ metadata: null });
  const snapshot = await c.db.query.patientContextSnapshots.findFirst();
  if (!snapshot) throw new Error("missing fixture");
  vi.spyOn(snapshots, "ensureLatestSnapshot").mockResolvedValue(snapshot);
  const service = { fetch: vi.fn() };
  const env = Object.assign(c.env, {
    LLM_JOB_RUNTIME_V2_GUIDELINE: "true",
    LLM_JOB_RUNTIME_V2_SECOND_OPINION: "true",
    GUIDELINE_SERVICE: service,
    SECOND_OPINION_SERVICE: service,
  });
  const input = {
    patientId,
    userId: patientId,
    userRole: "patient",
    guidelineId: "fixture",
    force: true,
    contextHash,
  };
  await expect(scheduleGuidelineAnalysisJob(env, input)).rejects.toThrow(
    "analysis_source_manifest_required",
  );
  await expect(scheduleSecondOpinionJob(env, input)).rejects.toThrow(
    "analysis_source_manifest_required",
  );
  expect(await c.db.query.jobPaymentRecords.findMany()).toEqual([]);
  expect(await c.db.query.guidelineJobs.findMany()).toEqual([]);
  expect(service.fetch).not.toHaveBeenCalled();
});
