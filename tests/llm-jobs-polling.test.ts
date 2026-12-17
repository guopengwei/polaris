import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { analysisArtifactId } from "~/lib/analysis-report/artifact-identity";
import {
  aiTaskOutputs,
  aiTasks,
  guidelineJobs,
  llmJobs,
  molecularTumorBoardReports,
  secondOpinionReports,
  trialMatchingJobs,
  user,
} from "~/lib/database/schema";
import {
  fetchGuidelinePollingJobs,
  fetchSecondOpinionPollingJobs,
  getLatestMolecularTumorBoardPollingTask,
  getLatestTrialMatchingPollingJob,
  getSecondOpinionPollingSnapshot,
} from "~/lib/services/llm-jobs.server";
import { MOLECULAR_TUMOR_BOARD_TASK_TYPE } from "~/lib/services/molecular-tumor-board.server";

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

describe("llm job polling status merges", () => {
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
    await context.db.delete(aiTaskOutputs).run();
    await context.db.delete(molecularTumorBoardReports).run();
    await context.db.delete(aiTasks).run();
    await context.db.delete(trialMatchingJobs).run();
    await context.db.delete(secondOpinionReports).run();
    await context.db.delete(guidelineJobs).run();
    await context.db.delete(llmJobs).run();
    await context.db.delete(user).run();
    (
      context.env as Env & {
        LLM_JOB_RUNTIME_V2_GUIDELINE?: string;
        LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string;
        LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string;
        LLM_JOB_RUNTIME_V2_MTB?: string;
      }
    ).LLM_JOB_RUNTIME_V2_GUIDELINE = "false";
    (
      context.env as Env & {
        LLM_JOB_RUNTIME_V2_GUIDELINE?: string;
        LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string;
        LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string;
        LLM_JOB_RUNTIME_V2_MTB?: string;
      }
    ).LLM_JOB_RUNTIME_V2_SECOND_OPINION = "false";
    (
      context.env as Env & {
        LLM_JOB_RUNTIME_V2_GUIDELINE?: string;
        LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string;
        LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string;
        LLM_JOB_RUNTIME_V2_MTB?: string;
      }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "false";
    (
      context.env as Env & {
        LLM_JOB_RUNTIME_V2_GUIDELINE?: string;
        LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string;
        LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string;
        LLM_JOB_RUNTIME_V2_MTB?: string;
      }
    ).LLM_JOB_RUNTIME_V2_MTB = "false";
  });

  async function seedPatient(patientId: string, at: Date) {
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Polling Merge Patient",
      preferredLanguage: null,
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: at,
      updatedAt: at,
    });
  }

  async function seedCanonicalJob(input: {
    jobId: string;
    patientId: string;
    worker: string;
    jobType: string;
    queuedAt: Date;
    payload: Record<string, unknown>;
  }) {
    await context.db.insert(llmJobs).values({
      id: input.jobId,
      worker: input.worker,
      jobType: input.jobType,
      patientId: input.patientId,
      requestedBy: input.patientId,
      status: "queued",
      phase: "default",
      priority: "interactive",
      attempt: 0,
      maxAttempts: 5,
      sweepAttempts: 0,
      traceId: null,
      idempotencyKey: `polling-merge-${input.worker}-${input.jobId}`,
      payload: JSON.stringify(input.payload),
      resultRef: null,
      lastError: null,
      availableAt: input.queuedAt,
      queuedAt: input.queuedAt,
      claimedAt: null,
      leaseExpiresAt: null,
      completedAt: null,
      createdAt: input.queuedAt,
      updatedAt: input.queuedAt,
    });
  }

  function createTimes() {
    const nowMs = Math.floor(Date.now() / 1000) * 1000;
    return {
      queuedAt: new Date(nowMs - 60_000),
      completedAt: new Date(nowMs - 1_000),
    };
  }

  it("prefers a completed guideline legacy job over a stale canonical pending row", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const { queuedAt, completedAt } = createTimes();

    await seedPatient(patientId, queuedAt);
    await context.db.insert(guidelineJobs).values({
      id: jobId,
      type: "analysis",
      patientId,
      guidelineId: "current-care-plan",
      audience: "patient",
      contextHash: "ctx-guideline-runtime-v2-completed",
      questionHash: null,
      language: "en",
      status: "completed",
      attempts: 1,
      maxAttempts: 5,
      lastError: null,
      resultId: "analysis-run-id",
      payload: JSON.stringify({ force: true, language: "en" }),
      result: JSON.stringify(validGuidelinePayload()),
      queuedAt,
      startedAt: queuedAt,
      completedAt,
      nextAttemptAt: null,
      createdAt: queuedAt,
      updatedAt: completedAt,
    });
    await seedCanonicalJob({
      jobId,
      patientId,
      worker: "guideline",
      jobType: "analysis",
      queuedAt,
      payload: {
        guidelineId: "current-care-plan",
        contextHash: "ctx-guideline-runtime-v2-completed",
        language: "en",
      },
    });
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_GUIDELINE?: string }
    ).LLM_JOB_RUNTIME_V2_GUIDELINE = "true";

    const jobs = await fetchGuidelinePollingJobs(patientId, { language: "en" });

    expect(jobs[0]?.status).toBe("completed");
    expect(jobs[0]?.completedAt).toBe(completedAt.toISOString());
  });

  it("prefers a completed second-opinion report over stale job rows", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const reportId = analysisArtifactId("second_opinion", jobId);
    const { queuedAt, completedAt } = createTimes();

    await seedPatient(patientId, queuedAt);
    await context.db.insert(secondOpinionReports).values({
      id: reportId,
      analysisRunId: null,
      patientId,
      guidelineId: "current-care-plan",
      contextHash: "ctx-second-opinion-runtime-v2-completed",
      questionHash: "question-hash-runtime-v2-completed",
      language: "en",
      questions: JSON.stringify([]),
      report: JSON.stringify(validSecondOpinionPayload()),
      status: "completed",
      currentStage: "completed",
      model: "test-model",
      latencyMs: 1000,
      metadata: null,
      generatedAt: completedAt,
      createdAt: completedAt,
      updatedAt: completedAt,
    });
    await context.db.insert(guidelineJobs).values({
      id: jobId,
      type: "second-opinion",
      patientId,
      guidelineId: "current-care-plan",
      audience: "patient",
      contextHash: "ctx-second-opinion-runtime-v2-completed",
      questionHash: "question-hash-runtime-v2-completed",
      language: "en",
      status: "processing",
      attempts: 1,
      maxAttempts: 5,
      lastError: null,
      resultId: null,
      payload: JSON.stringify({ force: true, questions: [], language: "en" }),
      result: null,
      queuedAt,
      startedAt: queuedAt,
      completedAt: null,
      nextAttemptAt: null,
      createdAt: queuedAt,
      updatedAt: queuedAt,
    });
    await seedCanonicalJob({
      jobId,
      patientId,
      worker: "second-opinion",
      jobType: "second-opinion",
      queuedAt,
      payload: {
        guidelineId: "current-care-plan",
        contextHash: "ctx-second-opinion-runtime-v2-completed",
        questionHash: "question-hash-runtime-v2-completed",
        language: "en",
      },
    });
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string }
    ).LLM_JOB_RUNTIME_V2_SECOND_OPINION = "true";

    const [job] = await fetchSecondOpinionPollingJobs(patientId, {
      language: "en",
    });
    const snapshot = await getSecondOpinionPollingSnapshot(patientId, "en");

    expect(job?.status).toBe("completed");
    expect(job?.completedAt).toBe(completedAt.toISOString());
    expect(snapshot.state).toBe("completed");
    expect(snapshot.reportId).toBe(reportId);
  });

  it("prefers a completed trial matching job over a stale canonical pending row", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const { queuedAt, completedAt } = createTimes();

    await seedPatient(patientId, queuedAt);
    await context.db.insert(trialMatchingJobs).values({
      id: jobId,
      patientId,
      requestedBy: patientId,
      snapshotId: null,
      contextHash: "ctx-trial-runtime-v2-completed",
      assessmentLimit: 100,
      matchCount: 7,
      status: "completed",
      traceId: null,
      queuedAt,
      startedAt: queuedAt,
      completedAt,
      lastError: null,
      createdAt: queuedAt,
      updatedAt: completedAt,
    });
    await seedCanonicalJob({
      jobId,
      patientId,
      worker: "trial-matcher",
      jobType: "trial-matching",
      queuedAt,
      payload: {
        contextHash: "ctx-trial-runtime-v2-completed",
        assessmentLimit: 100,
      },
    });
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    const job = await getLatestTrialMatchingPollingJob(patientId);

    expect(job?.status).toBe("completed");
    expect(job?.completedAt).toBe(completedAt.toISOString());
  });

  it("prefers a completed molecular tumor board task over a stale canonical pending row", async () => {
    const patientId = randomUUID();
    const taskId = randomUUID();
    const { queuedAt, completedAt } = createTimes();

    await seedPatient(patientId, queuedAt);
    await context.db.insert(aiTasks).values({
      id: taskId,
      patientId,
      taskType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
      status: "completed",
      priority: "interactive",
      attempts: 1,
      lastError: null,
      idempotencyKey: `mtb-${taskId}`,
      payload: JSON.stringify({
        agent: "gemini-4-hydrogen",
        sourceDocuments: {
          pathologyDocumentId: "pathology-document-id",
          genomicsDocumentId: "genomics-document-id",
        },
        language: "en",
        promptVersion: 1,
      }),
      traceId: null,
      queuedAt,
      startedAt: queuedAt,
      completedAt,
      updatedAt: completedAt,
    });
    await context.db.insert(molecularTumorBoardReports).values({
      id: taskId,
      patientId,
      pathologyDocumentId: "pathology-document-id",
      genomicsDocumentId: "genomics-document-id",
      inputHash: "ctx-mtb-runtime-v2-completed",
      status: "completed",
      agent: "gemini-4-hydrogen",
      language: "en",
      promptVersion: 1,
      reportMarkdown: "Completed MTB report",
      pdfKey: null,
      lastError: null,
      metadata: null,
      startedAt: queuedAt,
      completedAt,
      createdAt: queuedAt,
      updatedAt: completedAt,
    });
    await seedCanonicalJob({
      jobId: taskId,
      patientId,
      worker: "molecular-tumor-board",
      jobType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
      queuedAt,
      payload: {
        inputHash: "ctx-mtb-runtime-v2-completed",
        language: "en",
      },
    });
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_MTB?: string }
    ).LLM_JOB_RUNTIME_V2_MTB = "true";

    const task = await getLatestMolecularTumorBoardPollingTask(patientId);

    expect(task?.status).toBe("completed");
    expect(task?.completedAt).toBe(completedAt.toISOString());
  });
});
