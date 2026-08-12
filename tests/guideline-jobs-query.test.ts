import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";
import { fetchGuidelineJobs } from "~/lib/queries/guidelines.server";

import { createTestContext } from "./utils/test-env";

function validGuidelinePayload() {
  return {
    diagnosis: {
      oneLineSummary: "The supplied record supports a limited review.",
      tnmStaging: null,
      molecularProfile: [],
      criticalDataGaps: [],
    },
    treatmentStrategy: {
      decisionTree: [],
      visualTimeline: [],
      clinicalTrialKeywords: [],
    },
    toxicityManagement: { sideEffectMatrix: [], prehabilitationPlan: [] },
    holisticCare: {
      nutritionalStrategy: {
        dietaryApproach: "No nutrition plan is documented.",
        specificRecommendations: [],
        supplementInteractions: [],
      },
      psychosocial: {
        heritableRiskAnalysis: "No heritable-risk analysis is documented.",
        familialPattern: "likely_sporadic",
        caregiverGuidance: "Discuss support needs with the treating team.",
      },
    },
    questionsForDoctor: [],
    overallAssessment: "partially_compliant",
    complianceScore: 72,
    executiveSummary: "Updated analysis",
  };
}

describe("fetchGuidelineJobs", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(guidelineJobs).run();
    await context.db.delete(guidelineAnalysisRuns).run();
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(user).run();
  });

  it("reports stale pending analysis jobs as completed when their analysis row was already updated", async () => {
    const patientId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-guideline-query-recovered";
    const guidelineId = "current-care-plan";
    const nowMs = Math.floor(Date.now() / 1000) * 1000;
    const queuedAt = new Date(nowMs - 60_000);
    const analysisGeneratedAt = new Date(nowMs - 1_000);

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Guideline Query Patient",
      preferredLanguage: null,
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: queuedAt,
      updatedAt: queuedAt,
    });

    await context.db.insert(patientContextSnapshots).values({
      id: snapshotId,
      patientId,
      snapshotLevel: "patient",
      summary: "Patient summary",
      documentIds: JSON.stringify([]),
      documentCount: 1,
      inputHash: contextHash,
      metadata: null,
      tokenCount: null,
      generatedAt: queuedAt,
      lastAccessedAt: queuedAt,
      createdAt: queuedAt,
    });

    await context.db.insert(guidelineAnalysisRuns).values({
      id: randomUUID(),
      patientId,
      guidelineId,
      audience: "patient",
      snapshotId,
      contextHash,
      language: "en",
      summary: "Updated analysis",
      sections: JSON.stringify({
        overallAssessment: "partially_compliant",
        complianceScore: 72,
      }),
      analysis: JSON.stringify(validGuidelinePayload()),
      model: "test-model",
      status: "completed",
      currentStage: "completed",
      latencyMs: 1000,
      metadata: null,
      generatedAt: analysisGeneratedAt,
      createdAt: analysisGeneratedAt,
      updatedAt: analysisGeneratedAt,
    });

    await context.db.insert(guidelineJobs).values({
      id: randomUUID(),
      type: "analysis",
      patientId,
      guidelineId,
      audience: "patient",
      contextHash,
      questionHash: null,
      language: "en",
      status: "processing",
      attempts: 1,
      maxAttempts: 5,
      lastError: null,
      resultId: null,
      payload: JSON.stringify({ force: true }),
      result: null,
      queuedAt,
      startedAt: queuedAt,
      completedAt: null,
      nextAttemptAt: null,
      createdAt: queuedAt,
      updatedAt: queuedAt,
    });

    const jobs = await fetchGuidelineJobs(patientId, { language: "en" });

    expect(jobs).toHaveLength(1);
    expect(jobs[0]?.status).toBe("completed");
    expect(jobs[0]?.currentStage).toBe("completed");
    expect(jobs[0]?.completedAt).toBe(analysisGeneratedAt.toISOString());
  });

  it("does not recover a pending analysis job from a partial completed row", async () => {
    const patientId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-invalid-guideline-query";
    const guidelineId = "current-care-plan";
    const queuedAt = new Date(Date.now() - 60_000);
    const generatedAt = new Date(Date.now() - 1_000);

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Guideline Query Patient",
      preferredLanguage: null,
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: queuedAt,
      updatedAt: queuedAt,
    });
    await context.db.insert(patientContextSnapshots).values({
      id: snapshotId,
      patientId,
      snapshotLevel: "patient",
      summary: "Patient summary",
      documentIds: "[]",
      documentCount: 0,
      inputHash: contextHash,
      metadata: null,
      tokenCount: null,
      generatedAt: queuedAt,
      lastAccessedAt: queuedAt,
      createdAt: queuedAt,
    });
    await context.db.insert(guidelineAnalysisRuns).values({
      id: randomUUID(),
      patientId,
      guidelineId,
      audience: "patient",
      snapshotId,
      contextHash,
      language: "en",
      summary: "Partial output",
      sections: null,
      analysis: JSON.stringify({ executiveSummary: "Partial output" }),
      model: "test-model",
      status: "completed",
      currentStage: "completed",
      latencyMs: 10,
      metadata: null,
      generatedAt,
      createdAt: generatedAt,
      updatedAt: generatedAt,
    });
    await context.db.insert(guidelineJobs).values({
      id: randomUUID(),
      type: "analysis",
      patientId,
      guidelineId,
      audience: "patient",
      contextHash,
      questionHash: null,
      language: "en",
      status: "processing",
      attempts: 1,
      maxAttempts: 5,
      lastError: null,
      resultId: null,
      payload: JSON.stringify({ force: true }),
      result: null,
      queuedAt,
      startedAt: queuedAt,
      completedAt: null,
      nextAttemptAt: null,
      createdAt: queuedAt,
      updatedAt: queuedAt,
    });

    const [job] = await fetchGuidelineJobs(patientId, { language: "en" });
    expect(job?.status).toBe("processing");
    expect(job?.currentStage).not.toBe("completed");
  });
});
