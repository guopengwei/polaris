import { createHash, randomUUID } from "node:crypto";
import type { GenerateContentParameters, GoogleGenAI } from "@google/genai";
import { GUIDELINE_MAX_JOB_LATENCY_MS } from "@workers/guideline/retry";
import {
  type GuidelineRouteContext,
  loadAnalysisRun,
  MODEL_NAME,
  upsertAnalysisRun,
} from "@workers/guideline/shared";
import { createWorkerContext } from "@workers/shared/context";
import * as gemini from "@workers/shared/gemini";
import {
  assertLlmJobQueueMessage,
  createGuidelineQueueMessage,
} from "@workers/shared/queues";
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
import { analysisArtifactId } from "~/lib/analysis-report/artifact-identity";
import {
  buildVersionedAnalysisKey,
  CLINICAL_EVIDENCE_CONTRACT,
} from "~/lib/analysis-report/prompt-contract";
import {
  analysisLineage,
  documentInsights,
  documentProcessingJobs,
  documents,
  guidelineAnalysisRuns,
  guidelineJobs,
  llmJobs,
  patientContextSnapshots,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import { serializePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import type { GuidelineAnalysisPayload } from "~/lib/guideline/contract";

import {
  seedLineageDocumentWithInsights,
  seedLineageSnapshot,
} from "./utils/analysis-lineage-fixtures";
import { createTestContext } from "./utils/test-env";

vi.mock("@workers/shared/guideline-content", () => ({
  resolveCaregiverGuideContent() {
    return "mock-caregiver-guide-content";
  },
  resolveGuidelineContent() {
    return "mock-guideline-content";
  },
}));

vi.mock("~/lib/guidelines/nccn-data.server", () => ({
  getNccnGuidelineAliasHints() {
    return [];
  },
  NCCN_GUIDELINE_IDS: ["current-care-plan"],
  resolveCanonicalNccnGuidelineId(value: string) {
    return value;
  },
}));

function createExecutionContext() {
  const tasks: Promise<unknown>[] = [];
  return {
    waitUntil(promise: Promise<unknown>) {
      tasks.push(promise);
    },
    passThroughOnException() {
      // no-op in tests
    },
    async flush() {
      await Promise.all(tasks);
    },
  } as ExecutionContext & { flush(): Promise<void> };
}

function createScheduledEvent(nowMs: number): ScheduledEvent {
  return {
    cron: "*/5 * * * *",
    scheduledTime: nowMs,
    noRetry() {
      // no-op in tests
    },
  } as ScheduledEvent;
}

function createGuidelineAnalysisPayload(): GuidelineAnalysisPayload {
  return {
    diagnosis: {
      oneLineSummary: "Guideline lineage diagnosis.",
      tnmStaging: null,
      molecularProfile: [],
      criticalDataGaps: [],
    },
    treatmentStrategy: {
      decisionTree: [],
      visualTimeline: [],
      clinicalTrialKeywords: [],
    },
    toxicityManagement: {
      sideEffectMatrix: [],
      prehabilitationPlan: [],
    },
    holisticCare: {
      nutritionalStrategy: {
        dietaryApproach: "No nutritional strategy was supplied.",
        specificRecommendations: [],
        supplementInteractions: [],
      },
      psychosocial: {
        heritableRiskAnalysis: "No heritable-risk analysis was supplied.",
        familialPattern: "likely_sporadic",
        caregiverGuidance: "Discuss support needs with the treating team.",
      },
    },
    questionsForDoctor: [],
    overallAssessment: "partially_compliant",
    complianceScore: 72,
    executiveSummary: "Guideline lineage summary.",
  };
}

function createMessageBatch(
  body: unknown,
  options: { attempts: number; ack: () => void; retry: () => void },
): MessageBatch<unknown> {
  return {
    queue: "test-guideline",
    messages: [
      {
        id: randomUUID(),
        timestamp: new Date(),
        attempts: options.attempts,
        body,
        ack: options.ack,
        retry: options.retry,
      },
    ],
    metadata: {
      metrics: {
        backlogCount: 1,
        backlogBytes: 0,
      },
    },
    ackAll() {},
    retryAll() {},
  } as MessageBatch<unknown>;
}

describe("guideline worker runtime-v2 scheduled sweep", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let guidelineWorker: typeof import("@workers/guideline").default;

  beforeAll(async () => {
    guidelineWorker = (await import("@workers/guideline")).default;
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    (
      context.env as Env & {
        GUIDELINE_QUEUE?: Queue;
      }
    ).GUIDELINE_QUEUE = context.queues.ai;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(analysisLineage).run();
    await context.db.delete(documentInsights).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
    await context.db.delete(guidelineJobs).run();
    await context.db.delete(guidelineAnalysisRuns).run();
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(patientProfiles).run();
    await context.db.delete(llmJobs).run();
    context.queues.ai.drain();
    context.queues.pdf.drain();
    (
      context.env as Env & {
        LLM_JOB_RUNTIME_V2_GUIDELINE?: string;
      }
    ).LLM_JOB_RUNTIME_V2_GUIDELINE = "false";
  });

  function createRouteContext(): GuidelineRouteContext {
    const execution = createExecutionContext();
    const workerContext = createWorkerContext(
      "guideline-worker",
      new Request("https://guideline.internal/test"),
      context.env,
      execution,
    );
    return {
      ...workerContext,
      params: {},
    };
  }

  async function seedPatient(patientId: string) {
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Guideline Runtime V2 Patient",
      preferredLanguage: null,
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Rectal cancer",
      diagnosisStage: "Stage III",
      createdAt: now,
      updatedAt: now,
    });
  }

  async function seedSnapshot(input: {
    snapshotId: string;
    patientId: string;
    contextHash: string;
    at: Date;
    documentIds?: string[];
    sourceInsights?: Parameters<
      typeof seedLineageSnapshot
    >[1]["sourceInsights"];
  }) {
    await seedLineageSnapshot(context.db, {
      ...input,
      summary: "Patient summary with completed updated guideline analysis.",
    });
    await context.db
      .update(patientContextSnapshots)
      .set({
        schemaVersion: 3,
        metadata: serializePatientSnapshotMetadata({
          sourceInsights:
            input.sourceInsights ??
            (input.documentIds?.length ? undefined : []),
          condition: {
            label: "current-care-plan",
            source: "profile",
            selectionRule: "explicit_profile",
            resolverVersion: 3,
            conditionFingerprint: conditionFingerprint(input.contextHash),
            sourceDocumentIds: [],
            sourceJobIds: [],
          },
        }),
      })
      .where(eq(patientContextSnapshots.id, input.snapshotId));
  }

  function conditionFingerprint(contextHash: string) {
    return createHash("sha256").update(contextHash).digest("hex");
  }

  async function seedCompletedAnalysisRun(input: {
    runId: string;
    snapshotId: string;
    patientId: string;
    guidelineId: string;
    contextHash: string;
    at: Date;
  }) {
    await context.db.insert(guidelineAnalysisRuns).values({
      id: input.runId,
      patientId: input.patientId,
      guidelineId: input.guidelineId,
      audience: "patient",
      snapshotId: input.snapshotId,
      contextHash: input.contextHash,
      language: "en",
      summary: "Updated analysis is already available.",
      sections: JSON.stringify({
        overallAssessment: "partially_compliant",
        complianceScore: 72,
      }),
      analysis: JSON.stringify(createGuidelineAnalysisPayload()),
      model: "test-model",
      status: "completed",
      currentStage: "completed",
      latencyMs: 1234,
      metadata: null,
      generatedAt: input.at,
      createdAt: input.at,
      updatedAt: input.at,
    });
  }

  it("reuses only current model and evidence policy and breaks same-second ties deterministically", async () => {
    const patientId = randomUUID();
    const snapshotId = randomUUID();
    const at = new Date();
    await seedPatient(patientId);
    await seedSnapshot({
      patientId,
      snapshotId,
      contextHash: "cache-contract",
      at,
    });
    const load = () =>
      loadAnalysisRun(
        createRouteContext(),
        patientId,
        "current-care-plan",
        "cache-contract",
        "en",
        "patient",
        undefined,
        { requireCurrentEvidence: true },
      );
    const first = randomUUID();
    await seedCompletedAnalysisRun({
      runId: first,
      patientId,
      snapshotId,
      guidelineId: "current-care-plan",
      contextHash: "cache-contract",
      at,
    });
    expect(await load()).toBeNull();
    await context.db
      .update(guidelineAnalysisRuns)
      .set({ model: MODEL_NAME })
      .where(eq(guidelineAnalysisRuns.id, first));
    expect(await load()).toBeNull();
    await context.db
      .update(guidelineAnalysisRuns)
      .set({
        metadata: JSON.stringify({
          evidenceContract: CLINICAL_EVIDENCE_CONTRACT,
        }),
      })
      .where(eq(guidelineAnalysisRuns.id, first));
    expect((await load())?.id).toBe(first);
    const second = randomUUID();
    await seedCompletedAnalysisRun({
      runId: second,
      patientId,
      snapshotId,
      guidelineId: "current-care-plan",
      contextHash: "cache-contract",
      at,
    });
    await context.db
      .update(guidelineAnalysisRuns)
      .set({
        model: MODEL_NAME,
        metadata: JSON.stringify({
          evidenceContract: CLINICAL_EVIDENCE_CONTRACT,
        }),
      })
      .where(eq(guidelineAnalysisRuns.id, second));
    expect((await load())?.id).toBe(second);
  });

  it("publishes immutable guideline generations and keeps the earlier PDF on retries", async () => {
    const patientId = randomUUID();
    const snapshotId = randomUUID();
    await seedPatient(patientId);
    await seedSnapshot({
      patientId,
      snapshotId,
      contextHash: "same-clinical-input",
      at: new Date(),
      documentIds: [],
    });
    const snapshot = await context.db.query.patientContextSnapshots.findFirst({
      where: eq(patientContextSnapshots.id, snapshotId),
    });
    if (!snapshot) throw new Error("missing fixture snapshot");
    const routeContext = createRouteContext();
    const input = {
      patientId,
      guidelineId: "current-care-plan",
      snapshot,
      language: "en",
      payload: createGuidelineAnalysisPayload(),
      latencyMs: 10,
    };
    const first = await upsertAnalysisRun(
      routeContext,
      { ...input, executionId: "first-execution" },
      routeContext.logger,
    );
    await context.db
      .update(guidelineAnalysisRuns)
      .set({ pdfKey: "original.pdf" })
      .where(eq(guidelineAnalysisRuns.id, first.id));
    const second = await upsertAnalysisRun(
      routeContext,
      {
        ...input,
        executionId: "second-execution",
        payload: { ...input.payload, executiveSummary: "Changed generation" },
      },
      routeContext.logger,
    );
    expect(second.id).not.toBe(first.id);
    expect(second.pdfKey).toBeNull();
    const retry = await upsertAnalysisRun(
      routeContext,
      {
        ...input,
        executionId: "first-execution",
        payload: { ...input.payload, executiveSummary: "Must not overwrite" },
      },
      routeContext.logger,
    );
    expect(retry.id).toBe(first.id);
    expect(retry.pdfKey).toBe("original.pdf");
    expect(retry.summary).toBe(input.payload.executiveSummary);
  });

  it("records document insight lineage when storing guideline analysis", async () => {
    const patientId = randomUUID();
    const snapshotId = randomUUID();
    const documentId = randomUUID();
    const olderInsightJobId = randomUUID();
    const latestInsightJobId = randomUUID();
    const contextHash = "ctx-guideline-lineage";
    const now = new Date();

    await seedPatient(patientId);
    await seedLineageDocumentWithInsights(context.db, {
      patientId,
      documentId,
      olderInsightJobId,
      latestInsightJobId,
      at: now,
    });
    await seedSnapshot({
      snapshotId,
      patientId,
      contextHash,
      at: now,
      documentIds: [documentId],
      sourceInsights: [
        {
          documentId,
          documentInsightId: olderInsightJobId,
          sourceJobId: olderInsightJobId,
        },
      ],
    });

    const routeContext = createRouteContext();
    const stored = await upsertAnalysisRun(
      routeContext,
      {
        patientId,
        guidelineId: "current-care-plan",
        audience: "patient",
        snapshot: {
          id: snapshotId,
          patientId,
          snapshotLevel: "patient",
          schemaVersion: 1,
          summary: "Patient summary for guideline lineage.",
          documentIds: JSON.stringify([documentId]),
          documentCount: 1,
          inputHash: contextHash,
          metadata: null,
          tokenCount: null,
          generatedAt: now,
          lastAccessedAt: now,
          createdAt: now,
        },
        language: "en",
        payload: createGuidelineAnalysisPayload(),
        latencyMs: 123,
      },
      routeContext.logger,
    );

    const lineage = await context.db.select().from(analysisLineage);
    expect(lineage).toEqual([
      expect.objectContaining({
        patientId,
        analysisType: "guideline_analysis",
        analysisRunId: stored.id,
        contextHash,
        documentId,
        documentInsightId: olderInsightJobId,
        sourceJobId: olderInsightJobId,
      }),
    ]);
  });

  it("refuses to persist a partial guideline payload as completed", async () => {
    const now = new Date();
    const patientId = randomUUID();
    const routeContext = createRouteContext();

    await expect(
      upsertAnalysisRun(
        routeContext,
        {
          patientId,
          guidelineId: "current-care-plan",
          audience: "patient",
          snapshot: {
            id: randomUUID(),
            patientId,
            snapshotLevel: "patient",
            schemaVersion: 1,
            summary: "Partial summary",
            documentIds: "[]",
            documentCount: 0,
            inputHash: "ctx-invalid-guideline",
            metadata: null,
            tokenCount: null,
            generatedAt: now,
            lastAccessedAt: now,
            createdAt: now,
          },
          language: "en",
          payload: { executiveSummary: "Partial" } as never,
          latencyMs: 10,
        },
        routeContext.logger,
      ),
    ).rejects.toThrow("Refusing to persist an invalid guideline analysis");

    expect(await context.db.select().from(guidelineAnalysisRuns)).toEqual([]);
  });

  async function seedLegacyAndCanonicalJob(input: {
    jobId: string;
    patientId: string;
    staleAt: Date;
  }) {
    await context.db.insert(guidelineJobs).values({
      id: input.jobId,
      type: "recommendation",
      patientId: input.patientId,
      guidelineId: null,
      contextHash: "ctx-guideline-runtime-v2",
      questionHash: null,
      language: "en",
      status: "queued",
      attempts: 0,
      maxAttempts: 5,
      payload: JSON.stringify({ limit: 5, language: "en" }),
      result: null,
      resultId: null,
      lastError: null,
      queuedAt: input.staleAt,
      startedAt: null,
      completedAt: null,
      nextAttemptAt: null,
      createdAt: input.staleAt,
      updatedAt: input.staleAt,
    });

    await context.db.insert(llmJobs).values({
      id: input.jobId,
      worker: "guideline",
      jobType: "recommendation",
      patientId: input.patientId,
      requestedBy: input.patientId,
      status: "queued",
      phase: "default",
      priority: "interactive",
      attempt: 0,
      maxAttempts: 5,
      sweepAttempts: 0,
      traceId: null,
      idempotencyKey: `runtime-v2-guideline-${input.jobId}`,
      payload: JSON.stringify({
        type: "recommendation",
        contextHash: "ctx-guideline-runtime-v2",
        limit: 5,
        language: "en",
      }),
      resultRef: null,
      lastError: null,
      availableAt: input.staleAt,
      queuedAt: input.staleAt,
      claimedAt: null,
      leaseExpiresAt: null,
      completedAt: null,
      legacyTable: "guideline_jobs",
      legacyJobId: input.jobId,
      createdAt: input.staleAt,
      updatedAt: input.staleAt,
    });
  }

  it("uses a caller-provided job id when scheduling an analysis job", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-guideline-supplied-job";
    const now = new Date();

    await seedPatient(patientId);
    await seedSnapshot({ snapshotId, patientId, contextHash, at: now });

    const execution = createExecutionContext();
    const response = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify({
          jobId,
          patientId,
          guidelineId: "current-care-plan",
          audience: "patient",
          force: true,
          language: "en",
        }),
      }),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();

    expect(response.status).toBe(200);
    const body = (await response.json()) as { jobId: string };
    expect(body.jobId).toBe(jobId);

    const [job] = await context.db
      .select({ id: guidelineJobs.id })
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, jobId))
      .limit(1);
    expect(job?.id).toBe(jobId);

    const queuedMessages = context.queues.ai.drain();
    expect(queuedMessages).toHaveLength(1);
    expect((queuedMessages[0] as { jobId: string }).jobId).toBe(jobId);
  });

  it("admits a forced analysis rerun after the prior generation failed", async () => {
    const patientId = randomUUID();
    const firstJobId = randomUUID();
    const rerunJobId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-guideline-forced-rerun";
    const now = new Date();

    await seedPatient(patientId);
    await seedSnapshot({ snapshotId, patientId, contextHash, at: now });

    const schedule = async (jobId: string) => {
      const execution = createExecutionContext();
      const response = await guidelineWorker.fetch(
        new Request("https://guideline.internal/v1/guidelines/jobs/analyze", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": "test-token",
          },
          body: JSON.stringify({
            jobId,
            patientId,
            guidelineId: "current-care-plan",
            audience: "caregiver",
            force: true,
            language: "en",
          }),
        }),
        context.env as unknown as Env,
        execution,
      );
      await execution.flush();
      return response;
    };

    const firstResponse = await schedule(firstJobId);
    expect(firstResponse.status).toBe(200);
    context.queues.ai.drain();
    const canonicalGenerationKey = buildVersionedAnalysisKey({
      engine: "guideline",
      promptVersion: 1,
      schemaVersion: 1,
      inputHash: contextHash,
      language: "en",
      audience: "caregiver",
      dependencyKey: "current-care-plan",
    });
    await context.db
      .update(guidelineJobs)
      .set({
        generationKey: canonicalGenerationKey,
        status: "failed",
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(guidelineJobs.id, firstJobId));

    const rerunResponse = await schedule(rerunJobId);

    expect(rerunResponse.status).toBe(200);
    expect(await rerunResponse.json()).toMatchObject({
      jobId: rerunJobId,
      queued: true,
    });
    const [rerunJob] = await context.db
      .select({
        id: guidelineJobs.id,
        status: guidelineJobs.status,
        generationKey: guidelineJobs.generationKey,
      })
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, rerunJobId));
    expect(rerunJob).toMatchObject({ id: rerunJobId, status: "queued" });
    expect(rerunJob?.generationKey).not.toBe(canonicalGenerationKey);
    expect(rerunJob?.generationKey).toContain(rerunJobId);
    const [failedJob] = await context.db
      .select({ generationKey: guidelineJobs.generationKey })
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, firstJobId));
    expect(failedJob?.generationKey).toBe(canonicalGenerationKey);
  });

  it("retries scheduling an analysis job with the same supplied job id", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-guideline-supplied-job-retry";
    const now = new Date();

    await seedPatient(patientId);
    await seedSnapshot({ snapshotId, patientId, contextHash, at: now });

    const requestBody = {
      jobId,
      patientId,
      guidelineId: "current-care-plan",
      audience: "patient",
      force: true,
      language: "en",
    };

    const firstExecution = createExecutionContext();
    const firstResponse = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify(requestBody),
      }),
      context.env as unknown as Env,
      firstExecution,
    );
    await firstExecution.flush();

    expect(firstResponse.status).toBe(200);
    const first = (await firstResponse.json()) as {
      jobId: string;
      queued: boolean;
      outcome: string;
    };
    expect(first.jobId).toBe(jobId);
    expect(first.queued).toBe(true);
    expect(first.outcome).toBe("result");
    context.queues.ai.drain();

    const secondExecution = createExecutionContext();
    const secondResponse = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify(requestBody),
      }),
      context.env as unknown as Env,
      secondExecution,
    );
    await secondExecution.flush();

    expect(secondResponse.status).toBe(200);
    const second = (await secondResponse.json()) as {
      jobId: string;
      queued: boolean;
      outcome: string;
    };
    expect(second.jobId).toBe(jobId);
    expect(second.queued).toBe(true);
    expect(second.outcome).toBe("result");

    const retriedMessages = context.queues.ai.drain();
    expect(
      retriedMessages.some(
        (message) => (message as { jobId?: string }).jobId === jobId,
      ),
    ).toBe(true);
  });

  it("reuses a snapshot-bound empty recommendation as not applicable", async () => {
    const patientId = randomUUID();
    const completedJobId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-guideline-empty-recommendation-cache";
    const now = new Date();

    await seedPatient(patientId);
    await seedSnapshot({ snapshotId, patientId, contextHash, at: now });
    await context.db.insert(guidelineJobs).values({
      id: completedJobId,
      type: "recommendation",
      patientId,
      contextHash,
      language: "en",
      status: "completed",
      attempts: 1,
      maxAttempts: 5,
      payload: JSON.stringify({
        limit: 3,
        recommendationContractVersion: 2,
        conditionFingerprint: conditionFingerprint(contextHash),
      }),
      result: JSON.stringify({
        patientId,
        contextHash,
        recommendations: [],
      }),
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const execution = createExecutionContext();
    const response = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/recommend", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify({
          patientId,
          limit: 3,
          language: "en",
          snapshotId,
          snapshotHash: contextHash,
        }),
      }),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      jobId: completedJobId,
      queued: false,
      cached: true,
      outcome: "not_applicable",
      result: { recommendations: [] },
    });
    expect(context.queues.ai.drain()).toEqual([]);

    const newerSnapshotId = randomUUID();
    const newerContextHash = "ctx-guideline-empty-recommendation-new-snapshot";
    await seedSnapshot({
      snapshotId: newerSnapshotId,
      patientId,
      contextHash: newerContextHash,
      at: new Date(now.getTime() + 1_000),
    });
    const newerExecution = createExecutionContext();
    const newerResponse = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/recommend", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify({
          patientId,
          limit: 3,
          language: "en",
          snapshotId: newerSnapshotId,
          snapshotHash: newerContextHash,
        }),
      }),
      context.env as unknown as Env,
      newerExecution,
    );
    await newerExecution.flush();
    await expect(newerResponse.json()).resolves.toMatchObject({
      queued: true,
      cached: false,
      outcome: "result",
      contextHash: newerContextHash,
    });
    expect(context.queues.ai.drain()).toHaveLength(1);

    const translatedExecution = createExecutionContext();
    const translatedResponse = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/recommend", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify({
          patientId,
          limit: 3,
          language: "zh",
          snapshotId: newerSnapshotId,
          snapshotHash: newerContextHash,
        }),
      }),
      context.env as unknown as Env,
      translatedExecution,
    );
    await translatedExecution.flush();
    await expect(translatedResponse.json()).resolves.toMatchObject({
      queued: true,
      cached: false,
      outcome: "result",
      contextHash: newerContextHash,
    });
    expect(context.queues.ai.drain()).toHaveLength(1);
  });

  it("retries scheduling a recommendation job with the same supplied job id", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-guideline-recommendation-supplied-job-retry";
    const now = new Date();

    await seedPatient(patientId);
    await seedSnapshot({ snapshotId, patientId, contextHash, at: now });

    const requestBody = {
      jobId,
      patientId,
      limit: 3,
      language: "en",
    };

    const firstExecution = createExecutionContext();
    const firstResponse = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/recommend", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify(requestBody),
      }),
      context.env as unknown as Env,
      firstExecution,
    );
    await firstExecution.flush();

    expect(firstResponse.status).toBe(200);
    const first = (await firstResponse.json()) as {
      jobId: string;
      queued: boolean;
    };
    expect(first.jobId).toBe(jobId);
    expect(first.queued).toBe(true);
    context.queues.ai.drain();

    const secondExecution = createExecutionContext();
    const secondResponse = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/recommend", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify(requestBody),
      }),
      context.env as unknown as Env,
      secondExecution,
    );
    await secondExecution.flush();

    expect(secondResponse.status).toBe(200);
    const second = (await secondResponse.json()) as {
      jobId: string;
      queued: boolean;
    };
    expect(second.jobId).toBe(jobId);
    expect(second.queued).toBe(true);

    const retriedMessages = context.queues.ai.drain();
    expect(
      retriedMessages.some(
        (message) => (message as { jobId?: string }).jobId === jobId,
      ),
    ).toBe(true);
  });

  it("rejects supplied recommendation job id reuse with a different limit", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-guideline-recommendation-limit-conflict";
    const now = new Date();

    await seedPatient(patientId);
    await seedSnapshot({ snapshotId, patientId, contextHash, at: now });

    const firstExecution = createExecutionContext();
    const firstResponse = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/recommend", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify({
          jobId,
          patientId,
          limit: 3,
          language: "en",
        }),
      }),
      context.env as unknown as Env,
      firstExecution,
    );
    await firstExecution.flush();

    expect(firstResponse.status).toBe(200);
    context.queues.ai.drain();

    const conflictExecution = createExecutionContext();
    const conflictResponse = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/recommend", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify({
          jobId,
          patientId,
          limit: 4,
          language: "en",
        }),
      }),
      context.env as unknown as Env,
      conflictExecution,
    );
    await conflictExecution.flush();

    expect(conflictResponse.status).toBe(409);
    const body = (await conflictResponse.json()) as { code?: string };
    expect(body.code).toBe("guideline_job_id_conflict");
    expect(context.queues.ai.drain()).toEqual([]);
  });

  it("rejects supplied analysis job id reuse with a different force flag", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-guideline-analysis-force-conflict";
    const now = new Date();

    await seedPatient(patientId);
    await seedSnapshot({ snapshotId, patientId, contextHash, at: now });

    const firstExecution = createExecutionContext();
    const firstResponse = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify({
          jobId,
          patientId,
          guidelineId: "current-care-plan",
          audience: "patient",
          force: false,
          language: "en",
        }),
      }),
      context.env as unknown as Env,
      firstExecution,
    );
    await firstExecution.flush();

    expect(firstResponse.status).toBe(200);
    context.queues.ai.drain();

    const conflictExecution = createExecutionContext();
    const conflictResponse = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify({
          jobId,
          patientId,
          guidelineId: "current-care-plan",
          audience: "patient",
          force: true,
          language: "en",
        }),
      }),
      context.env as unknown as Env,
      conflictExecution,
    );
    await conflictExecution.flush();

    expect(conflictResponse.status).toBe(409);
    const body = (await conflictResponse.json()) as { code?: string };
    expect(body.code).toBe("guideline_job_id_conflict");
    expect(context.queues.ai.drain()).toEqual([]);
  });

  it("aborts an in-flight recommendation at the queued job age limit and leaves it failed", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    await seedPatient(patientId);
    await seedSnapshot({
      patientId,
      snapshotId: randomUUID(),
      contextHash: "guideline-age-fixture",
      at: new Date(),
    });
    Object.assign(context.env, { LLM_JOB_RUNTIME_V2_GUIDELINE: "true" });
    const execution = createExecutionContext();
    const response = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/recommend", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify({ patientId, jobId, limit: 3, language: "en" }),
      }),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();
    expect(response.status).toBe(200);
    const [body] = context.queues.ai.drain();
    expect(assertLlmJobQueueMessage(body).jobId).toBe(jobId);
    const nowMs = Math.ceil(Date.now() / 1000) * 1000;
    await context.db
      .update(guidelineJobs)
      .set({ queuedAt: new Date(nowMs - GUIDELINE_MAX_JOB_LATENCY_MS + 1000) })
      .where(eq(guidelineJobs.id, jobId));
    let started!: (request: GenerateContentParameters) => void;
    const requested = new Promise<GenerateContentParameters>((resolve) => {
      started = resolve;
    });
    const generateContent = vi.fn((request: GenerateContentParameters) => {
      started(request);
      return new Promise((_, reject) =>
        request.config?.abortSignal?.addEventListener(
          "abort",
          () => reject(request.config?.abortSignal?.reason),
          { once: true },
        ),
      );
    });
    const client = vi.spyOn(gemini, "createGeminiClient").mockReturnValue({
      models: { generateContent },
    } as unknown as GoogleGenAI);
    try {
      vi.useFakeTimers({ now: nowMs });
      const ack = vi.fn();
      const retry = vi.fn();
      const processing = guidelineWorker.queue(
        createMessageBatch(body, { attempts: 1, ack, retry }),
        context.env as unknown as Env,
        execution,
      );
      const request = await requested;
      expect(request.config?.httpOptions?.timeout).toBe(1000);
      await vi.advanceTimersByTimeAsync(1000);
      await processing;
      expect(request.config?.abortSignal?.aborted).toBe(true);
      expect(ack).toHaveBeenCalledOnce();
      expect(retry).not.toHaveBeenCalled();
      expect(
        await context.db.query.guidelineJobs.findFirst({
          where: eq(guidelineJobs.id, jobId),
        }),
      ).toMatchObject({ status: "failed", result: null });
      expect(
        await context.db.query.llmJobs.findFirst({
          where: eq(llmJobs.id, jobId),
        }),
      ).toMatchObject({ status: "failed", resultRef: null });
    } finally {
      client.mockRestore();
      vi.useRealTimers();
    }
  });

  it("creates a missing canonical recommendation row before runtime-v2 retry dispatch", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-guideline-recommendation-missing-canonical";
    const now = new Date();

    await seedPatient(patientId);
    await seedSnapshot({ snapshotId, patientId, contextHash, at: now });

    const requestBody = {
      jobId,
      patientId,
      limit: 3,
      language: "en",
    };

    const firstExecution = createExecutionContext();
    const firstResponse = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/recommend", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify(requestBody),
      }),
      context.env as unknown as Env,
      firstExecution,
    );
    await firstExecution.flush();
    expect(firstResponse.status).toBe(200);
    context.queues.ai.drain();

    const missingCanonical = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(missingCanonical).toBeUndefined();

    (
      context.env as Env & {
        LLM_JOB_RUNTIME_V2_GUIDELINE?: string;
      }
    ).LLM_JOB_RUNTIME_V2_GUIDELINE = "true";

    const retryExecution = createExecutionContext();
    const retryResponse = await guidelineWorker.fetch(
      new Request("https://guideline.internal/v1/guidelines/jobs/recommend", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": "test-token",
        },
        body: JSON.stringify(requestBody),
      }),
      context.env as unknown as Env,
      retryExecution,
    );
    await retryExecution.flush();

    expect(retryResponse.status).toBe(200);
    const retry = (await retryResponse.json()) as {
      jobId: string;
      queued: boolean;
    };
    expect(retry.jobId).toBe(jobId);
    expect(retry.queued).toBe(true);

    const retriedMessages = context.queues.ai.drain();
    expect(retriedMessages).toHaveLength(1);
    const canonicalMessage = assertLlmJobQueueMessage(retriedMessages[0]);
    expect(canonicalMessage.jobId).toBe(jobId);
    expect(canonicalMessage.worker).toBe("guideline");
    expect(canonicalMessage.jobType).toBe("recommendation");

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(canonicalJob?.worker).toBe("guideline");
    expect(canonicalJob?.jobType).toBe("recommendation");
    expect(canonicalJob?.status).toBe("queued");
    expect(canonicalJob?.attempt).toBe(0);
    expect(canonicalJob?.claimedAt).toBeNull();
    expect(canonicalJob?.leaseExpiresAt).toBeNull();
    expect(canonicalJob?.legacyTable).toBe("guideline_jobs");
    expect(canonicalJob?.legacyJobId).toBe(jobId);
  });

  it("recovers a pending canonical dispatch before the stale-job sweep", async () => {
    const nowMs = Date.now();
    const staleAt = new Date(nowMs - 60_000);
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await seedLegacyAndCanonicalJob({ jobId, patientId, staleAt });
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_GUIDELINE?: string }
    ).LLM_JOB_RUNTIME_V2_GUIDELINE = "true";

    const execution = createExecutionContext();
    await guidelineWorker.scheduled(
      createScheduledEvent(nowMs),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();

    const drained = context.queues.ai.drain();
    expect(drained).toHaveLength(1);
    const queueMessage = assertLlmJobQueueMessage(drained[0]);
    expect(queueMessage.jobId).toBe(jobId);
    expect(queueMessage.worker).toBe("guideline");
    expect(queueMessage.jobType).toBe("recommendation");

    const [legacyJob] = await context.db
      .select({ status: guidelineJobs.status })
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, jobId))
      .limit(1);
    expect(legacyJob?.status).toBe("queued");

    const [canonicalJob] = await context.db
      .select({
        sweepAttempts: llmJobs.sweepAttempts,
        dispatchAttempts: llmJobs.dispatchAttempts,
        queueEnqueuedAt: llmJobs.queueEnqueuedAt,
      })
      .from(llmJobs)
      .where(eq(llmJobs.id, jobId))
      .limit(1);
    expect(canonicalJob?.sweepAttempts).toBe(0);
    expect(canonicalJob?.dispatchAttempts).toBe(1);
    expect(canonicalJob?.queueEnqueuedAt).not.toBeNull();
  });

  it("skips canonical sweep when runtime-v2 flag is off", async () => {
    const nowMs = Date.now();
    const staleAt = new Date(nowMs - 8 * 60_000);
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await seedLegacyAndCanonicalJob({ jobId, patientId, staleAt });
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_GUIDELINE?: string }
    ).LLM_JOB_RUNTIME_V2_GUIDELINE = "false";

    const execution = createExecutionContext();
    await guidelineWorker.scheduled(
      createScheduledEvent(nowMs),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();

    expect(context.queues.ai.drain()).toHaveLength(0);

    const [canonicalJob] = await context.db
      .select({ sweepAttempts: llmJobs.sweepAttempts })
      .from(llmJobs)
      .where(eq(llmJobs.id, jobId))
      .limit(1);
    expect(canonicalJob?.sweepAttempts).toBe(0);
  });

  it.each([true, false])(
    "recovers only the owning execution at the same timestamp: %s",
    async (ownsArtifact) => {
      const patientId = randomUUID();
      const jobId = randomUUID();
      const runId = ownsArtifact
        ? analysisArtifactId("guideline", jobId)
        : randomUUID();
      const snapshotId = randomUUID();
      const guidelineId = "current-care-plan";
      const contextHash = "ctx-guideline-analysis-recovered";
      const queuedAt = new Date(Date.now() - 60_000);
      const completedAt = queuedAt;

      await seedPatient(patientId);
      await seedSnapshot({ snapshotId, patientId, contextHash, at: queuedAt });
      await seedCompletedAnalysisRun({
        runId,
        snapshotId,
        patientId,
        guidelineId,
        contextHash,
        at: completedAt,
      });

      await context.db.insert(guidelineJobs).values({
        id: jobId,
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
        payload: JSON.stringify({ force: true, audience: "patient" }),
        result: null,
        resultId: null,
        lastError: null,
        queuedAt,
        startedAt: queuedAt,
        completedAt: null,
        nextAttemptAt: null,
        createdAt: queuedAt,
        updatedAt: queuedAt,
      });

      const ack = vi.fn();
      const retry = vi.fn();
      const message = createGuidelineQueueMessage({
        jobId,
        type: "analysis",
        patientId,
        guidelineId,
        audience: "patient",
        contextHash,
        force: true,
        language: "en",
      });

      const execution = createExecutionContext();
      await guidelineWorker.queue(
        createMessageBatch(message, { attempts: 1, ack, retry }),
        context.env as unknown as Env,
        execution,
      );
      await execution.flush();

      const [job] = await context.db
        .select({
          status: guidelineJobs.status,
          resultId: guidelineJobs.resultId,
          result: guidelineJobs.result,
        })
        .from(guidelineJobs)
        .where(eq(guidelineJobs.id, jobId))
        .limit(1);

      if (!ownsArtifact) {
        expect(job?.status).toBe("processing");
        expect(job?.resultId).toBeNull();
        expect(context.queues.pdf.drain()).toHaveLength(0);
        return;
      }
      expect(job?.status).toBe("completed");
      expect(job?.resultId).toBe(runId);
      expect(JSON.parse(job?.result ?? "{}")).toMatchObject({
        id: runId,
        status: "completed",
      });
      expect(context.queues.pdf.drain()).toHaveLength(1);
      expect(ack).toHaveBeenCalledOnce();
      expect(retry).not.toHaveBeenCalled();
    },
  );
});
