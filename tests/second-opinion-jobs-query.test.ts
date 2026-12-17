import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  guidelineJobs,
  secondOpinionReports,
  user,
} from "~/lib/database/schema";
import {
  fetchSecondOpinionJobs,
  fetchSecondOpinionReports,
} from "~/lib/queries/second-opinion.server";

import { createTestContext } from "./utils/test-env";

function validSecondOpinionPayload() {
  return {
    assessmentStatus: "assessed",
    executiveSummary: "Updated second opinion",
    overallConfidence: "moderate",
    diagnosticCertainty: {
      assessment: "moderate",
      confidence: "moderate",
      explanation: "The supplied record supports a limited assessment.",
      differentialDiagnoses: [],
      recommendedTests: [],
      diagnosticQuality: "The record is adequate for this limited review.",
    },
    treatmentReview: {
      currentApproachAssessment: "The documented approach was reviewed.",
      alignmentWithStandards: "Alignment is limited to the supplied excerpt.",
      alternativeOptions: [],
      clinicalTrialMatching: [],
      emergingTherapies: [],
    },
    gapsIdentified: [],
    redFlags: [],
    questionsForOncologist: [],
    patientActions: [],
    candidAssessment: "Updated candid assessment",
    keyTakeaways: [],
  };
}

describe("fetchSecondOpinionJobs", () => {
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
    await context.db.delete(secondOpinionReports).run();
    await context.db.delete(user).run();
  });

  it("reports stale pending jobs as completed when their report row was already updated", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const guidelineId = "current-care-plan";
    const contextHash = "ctx-second-opinion-query-recovered";
    const questionHash = "question-hash-query-recovered";
    const nowMs = Math.floor(Date.now() / 1000) * 1000;
    const queuedAt = new Date(nowMs - 60_000);
    const reportGeneratedAt = new Date(nowMs - 1_000);

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Second Opinion Query Patient",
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

    await context.db.insert(secondOpinionReports).values({
      id: `second_opinion:${jobId}`,
      analysisRunId: null,
      patientId,
      guidelineId,
      contextHash,
      questionHash,
      language: "en",
      questions: JSON.stringify([]),
      report: JSON.stringify(validSecondOpinionPayload()),
      status: "completed",
      currentStage: "completed",
      model: "test-model",
      latencyMs: 1000,
      metadata: null,
      generatedAt: reportGeneratedAt,
      createdAt: reportGeneratedAt,
      updatedAt: reportGeneratedAt,
    });

    await context.db.insert(guidelineJobs).values({
      id: jobId,
      type: "second-opinion",
      patientId,
      guidelineId,
      audience: "patient",
      contextHash,
      questionHash,
      language: "en",
      status: "processing",
      attempts: 1,
      maxAttempts: 5,
      lastError: null,
      resultId: null,
      payload: JSON.stringify({ force: true, questions: [] }),
      result: null,
      queuedAt,
      startedAt: queuedAt,
      completedAt: null,
      nextAttemptAt: null,
      createdAt: queuedAt,
      updatedAt: queuedAt,
    });

    const [old] = await context.db.select().from(guidelineJobs);
    if (!old) throw new Error("missing test execution");
    const nextId = randomUUID();
    await context.db.insert(guidelineJobs).values({
      ...old,
      id: nextId,
      queuedAt: reportGeneratedAt,
      updatedAt: reportGeneratedAt,
    });
    const jobs = await fetchSecondOpinionJobs(patientId, { language: "en" });

    expect(jobs).toHaveLength(2);
    expect(jobs.find((job) => job.id === jobId)).toMatchObject({
      status: "completed",
      currentStage: "completed",
      completedAt: reportGeneratedAt.toISOString(),
    });
    expect(jobs.find((job) => job.id === nextId)?.status).toBe("processing");
  });

  it("does not recover a pending job from a malformed completed report", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const guidelineId = "current-care-plan";
    const contextHash = "ctx-invalid-opinion";
    const questionHash = "question-invalid-opinion";
    const queuedAt = new Date(Date.now() - 60_000);
    const generatedAt = new Date(Date.now() - 1_000);

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Second Opinion Query Patient",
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
    await context.db.insert(secondOpinionReports).values({
      id: `second_opinion:${jobId}`,
      analysisRunId: null,
      patientId,
      guidelineId,
      contextHash,
      questionHash,
      language: "en",
      questions: null,
      report: JSON.stringify({ executiveSummary: "Partial output" }),
      status: "completed",
      currentStage: "completed",
      model: "test-model",
      latencyMs: 100,
      metadata: null,
      generatedAt,
      createdAt: generatedAt,
      updatedAt: generatedAt,
    });
    await context.db.insert(guidelineJobs).values({
      id: jobId,
      type: "second-opinion",
      patientId,
      guidelineId,
      audience: "patient",
      contextHash,
      questionHash,
      language: "en",
      status: "processing",
      attempts: 1,
      maxAttempts: 5,
      lastError: null,
      resultId: null,
      payload: JSON.stringify({ force: true, questions: [] }),
      result: null,
      queuedAt,
      startedAt: queuedAt,
      completedAt: null,
      nextAttemptAt: null,
      createdAt: queuedAt,
      updatedAt: queuedAt,
    });

    const [job] = await fetchSecondOpinionJobs(patientId, { language: "en" });
    expect(job?.status).toBe("processing");
    expect(job?.currentStage).not.toBe("completed");
  });
  it("provides stable bounded report-history reads above 100 distinct snapshot hashes", async () => {
    const now = new Date();
    const patientId = "history-patient";
    await context.db.insert(user).values({
      id: patientId,
      name: "Synthetic",
      email: "history@example.test",
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    for (let i = 0; i < 101; i++) {
      const index = String(i).padStart(3, "0");
      await context.db.insert(secondOpinionReports).values({
        id: `report-${index}`,
        patientId,
        guidelineId: "fixture",
        model: "fixture-model",
        contextHash: `context-${index}`,
        questionHash: "fixture",
        language: "en",
        questions: "[]",
        report: JSON.stringify(validSecondOpinionPayload()),
        status: "completed",
        generatedAt: now,
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const [page, expected] of [
      [0, ["report-100", "report-099"]],
      [98, ["report-002", "report-001"]],
      [99, ["report-001", "report-000"]],
      [100, ["report-000"]],
      [101, []],
    ] as const) {
      const rows = await fetchSecondOpinionReports(patientId, {
        language: "en",
        reportPage: page,
      });
      expect(rows.map(({ id }) => id)).toEqual(expected);
    }
  });
});
