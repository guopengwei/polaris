import { randomUUID } from "node:crypto";
import { recoverPendingLlmJobDispatches } from "@workers/shared/llm-jobs/dispatch";
import {
  assertLlmJobQueueMessage,
  createLlmJobQueueMessage,
  createSingleTrialAssessmentQueueMessage,
  createTrialMatchingQueueMessage,
  type TrialMatchingQueueMessage,
} from "@workers/shared/queues";
import trialMatcherWorker, {
  hydrateTrialMatchingMessageFromCanonicalJob,
} from "@workers/trial-matcher";
import * as modelRequest from "@workers/trial-matcher/model-request";
import { TrialMatchPhaseRunner } from "@workers/trial-matcher/runner";
import { TrialSearchDiscovery } from "@workers/trial-matcher/search-discovery";
import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { TRIAL_GUIDELINE_SEED_MAX_CHARS } from "~/../workers/trial-matcher/constants";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import {
  analysisLineage,
  clinicalTrialMatches,
  creditBalances,
  creditTransactions,
  documentInsights,
  documentProcessingJobs,
  documents,
  guidelineAnalysisRuns,
  jobPaymentRecords,
  llmJobs,
  patientContextSnapshots,
  trialMatchingJobs,
  user,
} from "~/lib/database/schema";
import { processJobPayment } from "~/lib/services/payment-gate.server";
import { serializeTrialRanking } from "~/lib/trial-ranking-evidence";

import {
  seedLineageDocumentWithInsights,
  seedLineageSnapshot,
} from "./utils/analysis-lineage-fixtures";
import { createTestContext } from "./utils/test-env";

function createExecutionContext() {
  const tasks: Promise<unknown>[] = [];
  const execution: ExecutionContext & { flush(): Promise<void> } = {
    waitUntil(promise: Promise<unknown>) {
      tasks.push(promise);
    },
    passThroughOnException() {
      // no-op for tests
    },
    async flush() {
      await Promise.all(tasks);
    },
  } as ExecutionContext & { flush(): Promise<void> };
  return execution;
}

function createMessageBatch(
  body: unknown,
  options: { attempts: number; ack: () => void; retry: () => void },
): MessageBatch<unknown> {
  return {
    queue: "test-trial-matching",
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

describe("trial matcher worker payment settlement", () => {
  it("normalizes legacy and canonical ingress to equivalent trial payloads", () => {
    const input = {
      jobId: "parity-job",
      patientId: "patient-1",
      requestedBy: "user-0001",
      contextHash: "context-hash",
      snapshotId: "snapshot-1",
      assessmentLimit: 12,
      language: "en",
      promptVersion: 2,
      schemaVersion: 3,
      traceId: "trace-0001",
      metadata: { phase: "search" },
    } as const;
    const legacy = createTrialMatchingQueueMessage(input);
    const canonical = hydrateTrialMatchingMessageFromCanonicalJob(
      {
        id: input.jobId,
        patientId: input.patientId,
        requestedBy: input.requestedBy,
        payload: JSON.stringify({
          patientId: input.patientId,
          requestedBy: input.requestedBy,
          contextHash: input.contextHash,
          snapshotId: input.snapshotId,
          assessmentLimit: input.assessmentLimit,
          language: input.language,
          metadata: input.metadata,
        }),
        promptVersion: input.promptVersion,
        schemaVersion: input.schemaVersion,
        traceId: input.traceId,
        phase: "search",
      } as never,
      "search",
    );
    const { queuedAt: legacyQueuedAt, ...legacyPayload } = legacy;
    const { queuedAt: canonicalQueuedAt, ...canonicalPayload } = canonical;
    expect(canonicalPayload).toEqual(legacyPayload);
    expect(canonicalQueuedAt).toBeGreaterThanOrEqual(legacyQueuedAt);
  });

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
    const { db } = context;
    await db.delete(jobPaymentRecords).run();
    await db.delete(creditTransactions).run();
    await db.delete(creditBalances).run();
    await db.delete(analysisLineage).run();
    await db.delete(clinicalTrialMatches).run();
    await db.delete(llmJobs).run();
    await db.delete(trialMatchingJobs).run();
    await db.delete(guidelineAnalysisRuns).run();
    await db.delete(documentInsights).run();
    await db.delete(documentProcessingJobs).run();
    await db.delete(documents).run();
    await db.delete(patientContextSnapshots).run();
    await db.delete(user).run();
    context.queues.trialMatching.drain();
    context.queues.pdf.drain();
    context.metrics.drain();
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "false";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function seedPatient(): Promise<string> {
    const patientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Trial Worker Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    return patientId;
  }

  async function seedTrialMatch(input: {
    trialId: string;
    patientId: string;
    nctId: string;
    contextHash?: string;
    resultSetId?: string;
  }): Promise<void> {
    const now = new Date();
    await context.db.insert(clinicalTrialMatches).values({
      id: input.trialId,
      patientId: input.patientId,
      nctId: input.nctId,
      trialTitle: "Mock Trial",
      trialStatus: "Recruiting",
      location: "Boston, Massachusetts, United States",
      decision: "Potential Fit",
      rankingScore: 70,
      rationale: "Initial rationale",
      matchedCriteria: JSON.stringify(["Initial criterion"]),
      missingInformation: JSON.stringify(["Initial missing data"]),
      scoreBreakdown: serializeTrialRanking([], [], {
        strictLocation: true,
        searchTerms: {
          condition: "Lung Cancer",
          location: "London",
          biomarkers: [],
          conditionKeywords: [],
          keywords: [],
          mutationKeywords: [],
          negativeKeywords: [],
          demographics: {},
        },
      }),
      contextHash: input.contextHash ?? "ctx-initial",
      resultSetId: input.resultSetId,
      matchedAt: now,
      createdAt: now,
    });
  }

  async function seedSnapshot(input: {
    snapshotId: string;
    patientId: string;
    contextHash: string;
  }): Promise<void> {
    const now = new Date();
    await context.db.insert(patientContextSnapshots).values({
      id: input.snapshotId,
      patientId: input.patientId,
      snapshotLevel: "patient",
      summary: "Patient summary with EGFR mutation and stage II disease.",
      documentIds: JSON.stringify([]),
      documentCount: 0,
      inputHash: input.contextHash,
      metadata: JSON.stringify({
        condition: {
          label: "Lung Cancer",
          source: "profile",
          selectionRule: "explicit_profile",
        },
      }),
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
  }

  async function seedGuidelineAnalysis(input: {
    runId: string;
    patientId: string;
    snapshotId: string;
    contextHash: string;
    summary?: string | null;
    analysis: string;
    language?: string;
  }): Promise<void> {
    const now = new Date();
    await context.db.insert(guidelineAnalysisRuns).values({
      id: input.runId,
      patientId: input.patientId,
      guidelineId: "nccn-lung-v1",
      audience: "patient",
      snapshotId: input.snapshotId,
      contextHash: input.contextHash,
      language: input.language ?? "en",
      summary: input.summary ?? null,
      sections: null,
      analysis: input.analysis,
      pdfKey: null,
      status: "completed",
      currentStage: "completed",
      model: "test-model",
      latencyMs: 12,
      metadata: null,
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    });
  }

  async function seedTrialMatchingJob(input: {
    jobId: string;
    patientId: string;
    contextHash: string;
    snapshotId?: string | null;
    status?: (typeof trialMatchingJobs.$inferInsert)["status"];
    promptVersion?: number;
    schemaVersion?: number;
  }): Promise<void> {
    const now = new Date();
    await context.db.insert(trialMatchingJobs).values({
      id: input.jobId,
      patientId: input.patientId,
      requestedBy: input.patientId,
      snapshotId: input.snapshotId ?? null,
      contextHash: input.contextHash,
      promptVersion: input.promptVersion ?? 1,
      schemaVersion: input.schemaVersion ?? 1,
      assessmentLimit: 5,
      matchCount: 0,
      status: input.status ?? "queued",
      queuedAt: now,
      traceId: randomUUID(),
      createdAt: now,
      updatedAt: now,
    });
  }

  async function seedCanonicalTrialMatcherJob(input: {
    jobId: string;
    patientId: string;
    requestedBy: string;
    contextHash: string;
    snapshotId?: string | null;
    phase: "search" | "assess" | "finalize";
    traceId?: string | null;
    status?: "queued" | "processing" | "completed" | "failed" | "canceled";
    attempt?: number;
    maxAttempts?: number;
    promptVersion?: number;
    schemaVersion?: number;
    availableAt?: Date;
    payloadMetadata?: Record<string, unknown>;
  }): Promise<void> {
    const now = new Date();
    await context.db.insert(llmJobs).values({
      id: input.jobId,
      worker: "trial-matcher",
      jobType: "trial-matching",
      patientId: input.patientId,
      requestedBy: input.requestedBy,
      status: input.status ?? "queued",
      phase: input.phase,
      priority: "interactive",
      attempt: input.attempt ?? 0,
      maxAttempts: input.maxAttempts ?? 5,
      promptVersion: input.promptVersion ?? 1,
      schemaVersion: input.schemaVersion ?? 1,
      sweepAttempts: 0,
      traceId: input.traceId ?? null,
      idempotencyKey: `trial-runtime-v2-${input.jobId}`,
      payload: JSON.stringify({
        patientId: input.patientId,
        requestedBy: input.requestedBy,
        contextHash: input.contextHash,
        snapshotId: input.snapshotId ?? undefined,
        assessmentLimit: 5,
        language: "en",
        metadata: {
          phase: input.phase,
          ...(input.payloadMetadata ?? {}),
        },
      }),
      resultRef: null,
      lastError: null,
      availableAt: input.availableAt ?? now,
      queuedAt: now,
      claimedAt: null,
      leaseExpiresAt: null,
      completedAt: null,
      legacyTable: "trial_matching_jobs",
      legacyJobId: input.jobId,
      createdAt: now,
      updatedAt: now,
    });
  }

  it.each(["legacy", "canonical", "interrupted"])(
    "publishes and charges only a complete consistent %s single-trial attempt",
    async (mode) => {
      const patientId = await seedPatient();
      const trialId = randomUUID();
      const nctId = "NCT00000001";
      const snapshotId = randomUUID();
      const contextHash = "ctx-success";
      const jobId = randomUUID();

      const oldId = randomUUID();
      await seedSnapshot({ snapshotId, patientId, contextHash });
      await seedTrialMatchingJob({
        jobId: oldId,
        patientId,
        snapshotId,
        contextHash,
        status: "completed",
      });
      await context.db
        .update(trialMatchingJobs)
        .set({ matchCount: 2, completedAt: new Date(Date.now() - 5000) })
        .where(eq(trialMatchingJobs.id, oldId));
      await seedTrialMatch({
        trialId,
        patientId,
        nctId,
        contextHash,
        resultSetId: oldId,
      });
      await seedTrialMatch({
        trialId: randomUUID(),
        patientId,
        nctId: "NCT00000045",
        contextHash,
        resultSetId: oldId,
      });

      if (mode === "interrupted") {
        await seedTrialMatch({
          trialId: randomUUID(),
          patientId,
          nctId,
          contextHash,
          resultSetId: jobId,
        });
      }
      const payment = await processJobPayment(
        patientId,
        "patient",
        jobId,
        "trial_matcher",
      );
      expect(payment.canProceed).toBe(true);

      const assessSpy = vi
        .spyOn(TrialMatchPhaseRunner.prototype, "assessSingleTrial")
        .mockResolvedValue({
          registry: {
            nct_id: nctId,
            title: "Updated title",
            status: "Recruiting",
            statusKey: "recruiting",
            location: "London",
            eligibility_criteria: "Inclusion: Adults",
            registryUpdatedAt: "2025-04-25",
          },
          decision: "Potential Fit",
          rationale: "Meets key criteria.",
          matchedCriteria: ["EGFR mutation"],
          missingInformation: [],
          rankingScore: 94,
        });

      const message = createSingleTrialAssessmentQueueMessage({
        jobId,
        patientId,
        trialId,
        nctId,
        requestedBy: patientId,
        contextHash,
        snapshotId,
        language: "en",
      });

      const ack = vi.fn();
      const retry = vi.fn();
      let body: unknown = message;
      if (mode === "canonical") {
        Object.assign(context.env, {
          LLM_JOB_RUNTIME_V2_TRIAL_MATCHER: "true",
        });
        await seedCanonicalTrialMatcherJob({
          jobId,
          patientId,
          requestedBy: patientId,
          contextHash,
          snapshotId,
          phase: "assess",
          traceId: message.traceId,
        });
        await context.db
          .update(llmJobs)
          .set({
            jobType: "single-trial-assessment",
            legacyTable: null,
            legacyJobId: null,
            payload: JSON.stringify(message),
          })
          .where(eq(llmJobs.id, jobId));
        body = createLlmJobQueueMessage({
          jobId,
          worker: "trial-matcher",
          jobType: "single-trial-assessment",
          phase: "assess",
          attempt: 0,
          traceId: message.traceId,
        });
      }
      const batch = createMessageBatch(body, { attempts: 1, ack, retry });
      const execution = createExecutionContext();

      await trialMatcherWorker.queue(batch, context.env, execution);
      await execution.flush();

      expect(assessSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          policy: expect.objectContaining({
            strictLocation: true,
            searchTerms: expect.objectContaining({ location: "London" }),
          }),
        }),
      );
      if (mode === "interrupted") {
        expect(
          await context.db.query.trialMatchingJobs.findFirst({
            where: eq(trialMatchingJobs.id, jobId),
          }),
        ).toBeUndefined();
        expect(
          await context.db.query.clinicalTrialMatches.findFirst({
            where: eq(clinicalTrialMatches.id, trialId),
          }),
        ).toMatchObject({ resultSetId: oldId, trialTitle: "Mock Trial" });
        expect(
          await context.db.query.jobPaymentRecords.findFirst({
            where: eq(jobPaymentRecords.jobId, jobId),
          }),
        ).not.toMatchObject({ paymentStatus: "charged" });
        return;
      }
      if (mode === "canonical") {
        const job = await context.db.query.llmJobs.findFirst({
          where: eq(llmJobs.id, jobId),
        });
        expect(job).toMatchObject({
          status: "completed",
          attempt: 1,
          resultRef: jobId,
        });
        await trialMatcherWorker.queue(
          createMessageBatch(body, {
            attempts: 2,
            ack: vi.fn(),
            retry: vi.fn(),
          }),
          context.env,
          execution,
        );
      }
      expect(assessSpy).toHaveBeenCalledOnce();
      expect(ack).toHaveBeenCalledOnce();
      expect(retry).not.toHaveBeenCalled();

      const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
        where: (table, { and, eq }) =>
          and(eq(table.jobId, jobId), eq(table.serviceType, "trial_matcher")),
      });
      expect(paymentRecord?.paymentStatus).toBe("charged");

      const balance = await context.db.query.creditBalances.findFirst({
        where: (table, { eq }) => eq(table.userId, patientId),
      });
      expect(balance?.freeTrialUsed).toBe(CREDITS_PER_ANALYSIS);

      const updatedMatch =
        await context.db.query.clinicalTrialMatches.findFirst({
          where: (table, { eq }) => eq(table.id, trialId),
        });
      expect(updatedMatch).toMatchObject({
        rankingScore: 70,
        trialTitle: "Mock Trial",
        resultSetId: oldId,
      });
      const successor = await context.db.query.trialMatchingJobs.findFirst({
        where: eq(trialMatchingJobs.id, jobId),
      });
      expect(successor).toMatchObject({
        status: "completed",
        snapshotId,
        matchCount: 2,
      });
      const rows = await context.db.query.clinicalTrialMatches.findMany({
        where: eq(clinicalTrialMatches.resultSetId, jobId),
      });
      expect(rows).toHaveLength(2);
      expect(rows.find((row) => row.nctId === nctId)).toMatchObject({
        rankingScore: 94,
        trialTitle: "Updated title",
        location: "London",
        registryUpdatedAt: new Date("2025-04-25"),
      });
      expect(rows.find((row) => row.nctId !== nctId)?.rankingScore).toBe(70);
    },
  );

  it("retries and keeps payment reserved on retryable single-trial failures", async () => {
    const patientId = await seedPatient();
    const trialId = randomUUID();
    const nctId = "NCT00000002";
    const snapshotId = randomUUID();
    const contextHash = "ctx-failure";
    const jobId = randomUUID();

    await seedTrialMatch({ trialId, patientId, nctId, contextHash });
    await seedSnapshot({ snapshotId, patientId, contextHash });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    vi.spyOn(
      TrialMatchPhaseRunner.prototype,
      "assessSingleTrial",
    ).mockRejectedValue(new TypeError("fetch failed"));

    const message = createSingleTrialAssessmentQueueMessage({
      jobId,
      patientId,
      trialId,
      nctId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      language: "en",
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledOnce();

    const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
      where: (table, { and, eq }) =>
        and(eq(table.jobId, jobId), eq(table.serviceType, "trial_matcher")),
    });
    expect(paymentRecord?.paymentStatus).toBe("free_trial");

    const balance = await context.db.query.creditBalances.findFirst({
      where: (table, { eq }) => eq(table.userId, patientId),
    });
    expect(balance?.freeTrialUsed).toBe(CREDITS_PER_ANALYSIS);

    const persistedMatch =
      await context.db.query.clinicalTrialMatches.findFirst({
        where: (table, { eq }) => eq(table.id, trialId),
      });
    expect(persistedMatch?.decision).toBe("Potential Fit");
    expect(persistedMatch?.rankingScore).toBe(70);
  });

  it("does not mark trial-matching jobs failed before retrying", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-retry-processing";
    const jobId = randomUUID();

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({
      jobId,
      patientId,
      contextHash,
      snapshotId,
    });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    vi.spyOn(TrialSearchDiscovery.prototype, "run").mockRejectedValue(
      new TypeError("fetch failed"),
    );

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId,
      requestedBy: patientId,
      snapshotId,
      contextHash,
      assessmentLimit: 5,
      language: "en",
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledOnce();

    const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
      where: (table, { and, eq }) =>
        and(eq(table.jobId, jobId), eq(table.serviceType, "trial_matcher")),
    });
    expect(paymentRecord?.paymentStatus).toBe("free_trial");

    const job = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(job?.status).toBe("processing");
    expect(job?.lastError).toBeNull();
  });

  it("does not retry trailing ClinicalTrials.gov 404 errors", async () => {
    const patientId = await seedPatient();
    const trialId = randomUUID();
    const nctId = "NCT00000004";
    const snapshotId = randomUUID();
    const contextHash = "ctx-terminal-404";
    const jobId = randomUUID();

    await seedTrialMatch({ trialId, patientId, nctId, contextHash });
    await seedSnapshot({ snapshotId, patientId, contextHash });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    vi.spyOn(
      TrialMatchPhaseRunner.prototype,
      "assessSingleTrial",
    ).mockRejectedValue(new Error("ClinicalTrials.gov responded with 404"));

    const message = createSingleTrialAssessmentQueueMessage({
      jobId,
      patientId,
      trialId,
      nctId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      language: "en",
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();

    const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
      where: (table, { and, eq }) =>
        and(eq(table.jobId, jobId), eq(table.serviceType, "trial_matcher")),
    });
    expect(paymentRecord?.paymentStatus).toBe("refunded");

    const balance = await context.db.query.creditBalances.findFirst({
      where: (table, { eq }) => eq(table.userId, patientId),
    });
    expect(balance?.freeTrialUsed).toBe(0);
  });

  it("does not retry evidence packets that cannot satisfy the safe bound", async () => {
    const patientId = await seedPatient();
    const trialId = randomUUID();
    const nctId = "NCT00000005";
    const snapshotId = randomUUID();
    const contextHash = "ctx-terminal-evidence-bound";
    const jobId = randomUUID();

    await seedTrialMatch({ trialId, patientId, nctId, contextHash });
    await seedSnapshot({ snapshotId, patientId, contextHash });
    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    vi.spyOn(
      TrialMatchPhaseRunner.prototype,
      "assessSingleTrial",
    ).mockRejectedValue(
      new Error("Enhanced trial evidence packet exceeded the safe bound"),
    );

    const message = createSingleTrialAssessmentQueueMessage({
      jobId,
      patientId,
      trialId,
      nctId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      language: "en",
    });
    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
    const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
      where: (table, { and, eq }) =>
        and(eq(table.jobId, jobId), eq(table.serviceType, "trial_matcher")),
    });
    expect(paymentRecord?.paymentStatus).toBe("refunded");
  });

  it("acknowledges invalid queue payloads without retrying", async () => {
    const ack = vi.fn();
    const retry = vi.fn();
    const invalidPayload = {
      version: 1,
      jobId: randomUUID(),
    } as unknown as TrialMatchingQueueMessage;
    const batch = createMessageBatch(invalidPayload, {
      attempts: 1,
      ack,
      retry,
    });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
  });

  it("refunds malformed payloads with job IDs and marks jobs failed", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-malformed-payload";
    const jobId = randomUUID();

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({
      jobId,
      patientId,
      contextHash,
      snapshotId,
    });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    const invalidPayload = {
      version: 1,
      jobId,
      patientId,
      traceId: randomUUID(),
    } as unknown as TrialMatchingQueueMessage;
    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(invalidPayload, {
      attempts: 1,
      ack,
      retry,
    });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();

    const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
      where: (table, { and, eq }) =>
        and(eq(table.jobId, jobId), eq(table.serviceType, "trial_matcher")),
    });
    expect(paymentRecord?.paymentStatus).toBe("refunded");

    const job = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(job?.status).toBe("failed");

    const balance = await context.db.query.creditBalances.findFirst({
      where: (table, { eq }) => eq(table.userId, patientId),
    });
    expect(balance?.freeTrialUsed).toBe(0);
  });

  it("refunds and stops retrying on terminal trial-matching failures", async () => {
    const patientId = await seedPatient();
    const jobId = randomUUID();
    const contextHash = "missing-snapshot-hash";
    const now = new Date();

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    await context.db.insert(trialMatchingJobs).values({
      id: jobId,
      patientId,
      requestedBy: patientId,
      snapshotId: null,
      contextHash,
      assessmentLimit: 5,
      matchCount: 0,
      status: "queued",
      queuedAt: now,
      traceId: randomUUID(),
      createdAt: now,
      updatedAt: now,
    });

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId,
      requestedBy: patientId,
      contextHash,
      assessmentLimit: 5,
      language: "en",
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();

    const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
      where: (table, { and, eq }) =>
        and(eq(table.jobId, jobId), eq(table.serviceType, "trial_matcher")),
    });
    expect(paymentRecord?.paymentStatus).toBe("refunded");

    const balance = await context.db.query.creditBalances.findFirst({
      where: (table, { eq }) => eq(table.userId, patientId),
    });
    expect(balance?.freeTrialUsed).toBe(0);

    const job = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(job?.status).toBe("failed");
    expect(job?.lastError).toContain("No patient context snapshot available");
  });

  it("refunds and acknowledges retryable failures after max attempts", async () => {
    const patientId = await seedPatient();
    const trialId = randomUUID();
    const nctId = "NCT00000003";
    const snapshotId = randomUUID();
    const contextHash = "ctx-max-attempts";
    const jobId = randomUUID();

    await seedTrialMatch({ trialId, patientId, nctId, contextHash });
    await seedSnapshot({ snapshotId, patientId, contextHash });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    vi.spyOn(
      TrialMatchPhaseRunner.prototype,
      "assessSingleTrial",
    ).mockRejectedValue(new TypeError("fetch failed"));

    const message = createSingleTrialAssessmentQueueMessage({
      jobId,
      patientId,
      trialId,
      nctId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      language: "en",
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 5, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();

    const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
      where: (table, { and, eq }) =>
        and(eq(table.jobId, jobId), eq(table.serviceType, "trial_matcher")),
    });
    expect(paymentRecord?.paymentStatus).toBe("refunded");
  });

  it("search phase stores checkpoint and enqueues assess:0", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-multiphase-search";
    const jobId = randomUUID();

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    const mockSearchResult = {
      searchTerms: {
        condition: "Lung Cancer",
        biomarkers: ["EGFR"],
        location: "Any location",
        conditionKeywords: ["lung cancer"],
        keywords: [],
        mutationKeywords: ["EGFR"],
        negativeKeywords: [],
        demographics: {},
      },
      trials: [
        {
          nct_id: "NCT00000001",
          title: "Test Trial",
          status: "Recruiting",
          statusKey: "RECRUITING",
          location: "Boston, MA",
          eligibility_criteria:
            "Inclusion Criteria:\nEGFR mutation required\nExclusion Criteria:\nActive uncontrolled infection",
          fitScore: 80,
        },
      ],
      pendingAssessments: [{ index: 0, trialKey: "NCT00000001-0" }],
      assessmentBatches: [
        [
          {
            trialKey: "NCT00000001-0",
            trialTitle: "Test Trial",
            nctId: "NCT00000001",
            eligibilityCriteria: "EGFR mutation required",
          },
        ],
      ],
      provisionalCount: 1,
      preAssessmentReasons: { 0: [] },
    };

    vi.spyOn(TrialSearchDiscovery.prototype, "run").mockResolvedValue(
      mockSearchResult,
    );

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId,
      requestedBy: patientId,
      snapshotId,
      contextHash,
      assessmentLimit: 5,
      language: "en",
      metadata: { phase: "search" },
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();

    // Verify continuation message was enqueued
    const queued = context.queues.trialMatching.drain();
    expect(queued.length).toBe(1);
    const continuation = queued[0] as Record<string, unknown>;
    const meta = continuation.metadata as Record<string, unknown>;
    expect(meta.phase).toBe("assess");
    expect(meta.assessBatchIndex).toBe(0);
    expect(meta.totalBatches).toBe(1);

    // Verify job is still processing — matchCount stays 0 until assess batches
    const job = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(job?.status).toBe("processing");
    expect(job?.matchCount).toBe(0);
  });

  it("reports verified emptiness without importing prior rows or inventing findings", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-enhanced-no-matches";
    await context.db.insert(clinicalTrialMatches).values({
      id: randomUUID(),
      patientId,
      contextHash,
      promptVersion: 3,
      schemaVersion: 2,
      nctId: "NCT00000077",
      trialTitle: "Older result",
      resultSetId: randomUUID(),
      matchedAt: new Date(),
      createdAt: new Date(),
      decision: "Not Assessed",
      rankingScore: 0,
    });
    const jobId = randomUUID();

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({
      jobId,
      patientId,
      contextHash,
      snapshotId,
      promptVersion: 3,
      schemaVersion: 2,
    });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    vi.spyOn(TrialSearchDiscovery.prototype, "run").mockResolvedValue({
      searchTerms: {
        condition: "Rare cancer",
        biomarkers: [],
        location: "Any location",
        conditionKeywords: ["rare cancer"],
        keywords: [],
        mutationKeywords: [],
        negativeKeywords: [],
        demographics: {},
      },
      trials: [],
      pendingAssessments: [],
      assessmentBatches: [],
      provisionalCount: 0,
      preAssessmentReasons: {},
    });

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId,
      requestedBy: patientId,
      snapshotId,
      contextHash,
      assessmentLimit: 5,
      language: "en",
      promptVersion: 3,
      schemaVersion: 2,
      metadata: { phase: "search" },
    });
    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
    expect(context.queues.trialMatching.drain()).toHaveLength(0);

    const job = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(job?.status).toBe("completed");
    expect(job?.matchCount).toBe(0);
    expect(job?.reportManifest).toBeTruthy();
    expect(JSON.parse(job?.reportManifest ?? "{}")).toMatchObject({
      schemaVersion: 2,
      promptVersion: 3,
      engine: "trial_matcher",
      assessmentStatus: "not_assessed",
      keyFindings: [],
      sources: [expect.objectContaining({ id: "patient:1" })],
    });
  });

  it("does not expose an enhanced job as completed when manifest persistence fails", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-enhanced-manifest-failure";
    const jobId = randomUUID();

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({
      jobId,
      patientId,
      contextHash,
      snapshotId,
      promptVersion: 2,
      schemaVersion: 2,
    });
    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    vi.spyOn(TrialSearchDiscovery.prototype, "run").mockResolvedValue({
      searchTerms: {
        condition: "Rare cancer",
        biomarkers: [],
        location: "Any location",
        conditionKeywords: ["rare cancer"],
        keywords: [],
        mutationKeywords: [],
        negativeKeywords: [],
        demographics: {},
      },
      trials: [],
      pendingAssessments: [],
      assessmentBatches: [],
      provisionalCount: 0,
      preAssessmentReasons: {},
    });

    await context.env.DB.exec(`
      CREATE TRIGGER fail_trial_manifest_persistence
      BEFORE UPDATE OF report_manifest ON trial_matching_jobs
      WHEN NEW.report_manifest IS NOT NULL
      BEGIN
        SELECT RAISE(FAIL, 'manifest persistence unavailable');
      END;
    `);

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId,
      requestedBy: patientId,
      snapshotId,
      contextHash,
      assessmentLimit: 5,
      language: "en",
      promptVersion: 2,
      schemaVersion: 2,
      metadata: { phase: "search" },
    });
    const ack = vi.fn();
    const retry = vi.fn();

    try {
      await trialMatcherWorker.queue(
        createMessageBatch(message, { attempts: 1, ack, retry }),
        context.env,
        createExecutionContext(),
      );
    } finally {
      await context.env.DB.exec(
        "DROP TRIGGER fail_trial_manifest_persistence;",
      );
    }

    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledOnce();
    const job = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(job?.status).toBe("processing");
    expect(job?.reportManifest).toBeNull();
  });

  it("search phase seeds trial matching from completed guideline analysis", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-guideline-seeded-search";
    const jobId = randomUUID();

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedGuidelineAnalysis({
      runId: randomUUID(),
      patientId,
      snapshotId,
      contextHash,
      summary: "Guideline summary",
      analysis: "guideline-supported treatment path",
    });
    await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    const searchSpy = vi
      .spyOn(TrialSearchDiscovery.prototype, "run")
      .mockResolvedValue({
        searchTerms: {
          condition: "Lung Cancer",
          biomarkers: ["EGFR"],
          location: "Any location",
          conditionKeywords: ["lung cancer"],
          keywords: [],
          mutationKeywords: ["EGFR"],
          negativeKeywords: [],
          demographics: {},
        },
        trials: [
          {
            nct_id: "NCT00000012",
            title: "Guideline Seeded Trial",
            status: "Recruiting",
            statusKey: "RECRUITING",
            location: "Boston, MA",
            eligibility_criteria: "EGFR mutation required",
            fitScore: 80,
          },
        ],
        pendingAssessments: [{ index: 0, trialKey: "NCT00000012-0" }],
        assessmentBatches: [
          [
            {
              trialKey: "NCT00000012-0",
              trialTitle: "Guideline Seeded Trial",
              nctId: "NCT00000012",
              eligibilityCriteria: "EGFR mutation required",
            },
          ],
        ],
        provisionalCount: 1,
        preAssessmentReasons: { 0: [] },
      });

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId,
      requestedBy: patientId,
      snapshotId,
      contextHash,
      assessmentLimit: 5,
      language: "en",
      metadata: { phase: "search" },
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(searchSpy).toHaveBeenCalledOnce();
    expect(searchSpy.mock.calls[0]?.[0]).toMatchObject({
      guidelineSeed: expect.stringContaining(
        "guideline-supported treatment path",
      ),
    });

    const { D1R2TrialMatchCheckpointStore } = await import(
      "~/../workers/trial-matcher/checkpoint"
    );
    const checkpoint = await new D1R2TrialMatchCheckpointStore({
      db: context.env.DB,
      r2: context.env.R2,
      legacyKv: context.env.APP_KV,
    }).load(jobId);
    expect(checkpoint?.guidelineSeed).toContain(
      "guideline-supported treatment path",
    );
  });

  it("bounds guideline seed text before storing checkpoint prompts", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-guideline-seed-bounded";
    const jobId = randomUUID();
    const longAnalysis = [
      "guideline-supported treatment path",
      "A".repeat(TRIAL_GUIDELINE_SEED_MAX_CHARS + 500),
      "unbounded-tail-marker",
    ].join("\n");

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedGuidelineAnalysis({
      runId: randomUUID(),
      patientId,
      snapshotId,
      contextHash,
      summary: "Guideline summary",
      analysis: longAnalysis,
    });
    await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    const searchSpy = vi
      .spyOn(TrialSearchDiscovery.prototype, "run")
      .mockResolvedValue({
        searchTerms: {
          condition: "Lung Cancer",
          biomarkers: ["EGFR"],
          location: "Any location",
          conditionKeywords: ["lung cancer"],
          keywords: [],
          mutationKeywords: ["EGFR"],
          negativeKeywords: [],
          demographics: {},
        },
        trials: [
          {
            nct_id: "NCT00000014",
            title: "Bounded Guideline Seed Trial",
            status: "Recruiting",
            statusKey: "RECRUITING",
            location: "Boston, MA",
            eligibility_criteria: "EGFR mutation required",
            fitScore: 80,
          },
        ],
        pendingAssessments: [{ index: 0, trialKey: "NCT00000014-0" }],
        assessmentBatches: [
          [
            {
              trialKey: "NCT00000014-0",
              trialTitle: "Bounded Guideline Seed Trial",
              nctId: "NCT00000014",
              eligibilityCriteria: "EGFR mutation required",
            },
          ],
        ],
        provisionalCount: 1,
        preAssessmentReasons: { 0: [] },
      });

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId,
      requestedBy: patientId,
      snapshotId,
      contextHash,
      assessmentLimit: 5,
      language: "en",
      metadata: { phase: "search" },
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    const seedText = searchSpy.mock.calls[0]?.[0].guidelineSeed ?? "";
    expect(seedText).toContain("guideline-supported treatment path");
    expect(seedText).not.toContain("unbounded-tail-marker");
    expect(seedText.length).toBeLessThanOrEqual(TRIAL_GUIDELINE_SEED_MAX_CHARS);

    const { D1R2TrialMatchCheckpointStore } = await import(
      "~/../workers/trial-matcher/checkpoint"
    );
    const checkpoint = await new D1R2TrialMatchCheckpointStore({
      db: context.env.DB,
      r2: context.env.R2,
      legacyKv: context.env.APP_KV,
    }).load(jobId);
    expect(checkpoint?.guidelineSeed).toBe(seedText);
  });

  it("assess phase processes batch and enqueues finalize", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-multiphase-assess";
    const jobId = randomUUID();

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({
      jobId,
      patientId,
      contextHash,
      snapshotId,
      status: "processing",
    });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    // Pre-populate KV checkpoint
    const { saveCheckpoint } = await import(
      "~/../workers/trial-matcher/checkpoint"
    );
    await saveCheckpoint(context.env.APP_KV, jobId, {
      searchTerms: {
        condition: "Lung Cancer",
        biomarkers: ["EGFR"],
        location: "Any location",
        conditionKeywords: ["lung cancer"],
        keywords: [],
        mutationKeywords: ["EGFR"],
        negativeKeywords: [],
        demographics: {},
      },
      trials: [
        {
          nct_id: "NCT00000001",
          title: "Test Trial",
          status: "Recruiting",
          statusKey: "RECRUITING",
          location: "Boston, MA",
          eligibility_criteria: "EGFR mutation required",
        },
      ],
      pendingAssessments: [{ index: 0, trialKey: "NCT00000001-0" }],
      assessmentBatches: [
        [
          {
            trialKey: "NCT00000001-0",
            trialTitle: "Test Trial",
            nctId: "NCT00000001",
            eligibilityCriteria: "EGFR mutation required",
          },
        ],
      ],
      assessedResults: {},
      currentBatchIndex: 0,
      contextSummary: "Patient with EGFR mutation",
      contextHash,
      language: "en",
      patientId,
      preAssessmentReasons: { 0: [] },
    });

    vi.spyOn(modelRequest, "generateTrialModelContent").mockResolvedValue(
      JSON.stringify([
        {
          trialKey: "NCT00000001-0",
          decision: "Likely Eligible",
          rationale: "Patient meets criteria",
          matched_criteria: ["EGFR mutation"],
          missing_information: [],
          relevanceScore: 90,
        },
      ]),
    );

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId,
      requestedBy: patientId,
      snapshotId,
      contextHash,
      assessmentLimit: 5,
      language: "en",
      metadata: {
        phase: "assess",
        kvCheckpointKey: `trial-checkpoint:${jobId}`,
        assessBatchIndex: 0,
        totalBatches: 1,
      },
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();

    // Should enqueue finalize since this was the only batch
    const queued = context.queues.trialMatching.drain();
    expect(queued.length).toBe(1);
    const continuation = queued[0] as Record<string, unknown>;
    const meta = continuation.metadata as Record<string, unknown>;
    expect(meta.phase).toBe("finalize");
  });

  it("finalize phase completes job and cleans up checkpoint", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-multiphase-finalize";
    const jobId = randomUUID();

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({
      jobId,
      patientId,
      contextHash,
      snapshotId,
      status: "processing",
    });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    // Pre-populate KV checkpoint with assessed results
    const { saveCheckpoint, loadCheckpoint } = await import(
      "~/../workers/trial-matcher/checkpoint"
    );
    await saveCheckpoint(context.env.APP_KV, jobId, {
      searchTerms: {
        condition: "Lung Cancer",
        biomarkers: ["EGFR"],
        location: "Any location",
        conditionKeywords: ["lung cancer"],
        keywords: [],
        mutationKeywords: ["EGFR"],
        negativeKeywords: [],
        demographics: {},
      },
      trials: [
        {
          nct_id: "NCT00000001",
          title: "Test Trial",
          status: "Recruiting",
          statusKey: "RECRUITING",
          location: "Boston, MA",
          eligibility_criteria: "EGFR mutation required",
        },
      ],
      pendingAssessments: [{ index: 0, trialKey: "NCT00000001-0" }],
      assessmentBatches: [
        [
          {
            trialKey: "NCT00000001-0",
            trialTitle: "Test Trial",
            nctId: "NCT00000001",
            eligibilityCriteria: "EGFR mutation required",
          },
        ],
      ],
      assessedResults: {
        "NCT00000001-0": {
          decision: "Likely Eligible",
          rationale: "Patient meets criteria",
          matched_criteria: ["EGFR mutation"],
          missing_information: [],
          relevanceScore: 90,
          criteria_assessments: [
            {
              criterion: "EGFR mutation required",
              criterion_kind: "inclusion",
              result: "met",
              patient_evidence_refs: ["patient:1"],
              missing_information: [],
            },
            {
              criterion: "Active uncontrolled infection",
              criterion_kind: "exclusion",
              result: "unclear",
              patient_evidence_refs: [],
              missing_information: ["Confirm infection status"],
            },
          ],
        },
      },
      currentBatchIndex: 1,
      contextSummary: "Patient with EGFR mutation",
      contextHash,
      language: "en",
      patientId,
      preAssessmentReasons: { 0: [] },
    });

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId,
      requestedBy: patientId,
      snapshotId,
      contextHash,
      assessmentLimit: 5,
      language: "en",
      metadata: {
        phase: "finalize",
        kvCheckpointKey: `trial-checkpoint:${jobId}`,
      },
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();

    // Verify job is completed
    const job = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(job?.status).toBe("completed");
    expect(job?.matchCount).toBe(1);

    const storedMatch = await context.db.query.clinicalTrialMatches.findFirst({
      where: (table, { and, eq }) =>
        and(eq(table.patientId, patientId), eq(table.resultSetId, jobId)),
    });
    expect(JSON.parse(storedMatch?.criteriaAssessments ?? "[]")).toEqual([
      expect.objectContaining({ criterion_kind: "inclusion" }),
      expect.objectContaining({ criterion_kind: "exclusion" }),
    ]);

    // Verify checkpoint was cleaned up
    const checkpoint = await loadCheckpoint(context.env.APP_KV, jobId);
    expect(checkpoint).toBeNull();

    // Verify payment was finalized
    const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
      where: (table, { and, eq }) =>
        and(eq(table.jobId, jobId), eq(table.serviceType, "trial_matcher")),
    });
    expect(paymentRecord?.paymentStatus).toBe("charged");

    const pdfQueue = context.queues.pdf.drain();
    expect(pdfQueue.length).toBe(1);
    expect(pdfQueue[0]).toMatchObject({
      reportType: "trial-search",
      reportId: jobId,
      patientId,
      language: "en",
    });
  });

  it("finalize phase records the pinned document insight lineage", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-multiphase-lineage";
    const jobId = randomUUID();
    const documentId = randomUUID();
    const olderInsightJobId = randomUUID();
    const latestInsightJobId = randomUUID();
    const now = new Date();

    await seedLineageSnapshot(context.db, {
      snapshotId,
      patientId,
      contextHash,
      at: now,
      summary: "Patient with EGFR mutation",
      documentIds: [documentId],
      sourceInsights: [
        {
          documentId,
          documentInsightId: olderInsightJobId,
          sourceJobId: olderInsightJobId,
        },
      ],
    });
    await seedLineageDocumentWithInsights(context.db, {
      patientId,
      documentId,
      olderInsightJobId,
      latestInsightJobId,
      at: now,
    });
    await seedTrialMatchingJob({
      jobId,
      patientId,
      contextHash,
      snapshotId,
      status: "processing",
    });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    const { saveCheckpoint } = await import(
      "~/../workers/trial-matcher/checkpoint"
    );
    await saveCheckpoint(context.env.APP_KV, jobId, {
      searchTerms: {
        condition: "Lung Cancer",
        biomarkers: ["EGFR"],
        location: "Any location",
        conditionKeywords: ["lung cancer"],
        keywords: [],
        mutationKeywords: ["EGFR"],
        negativeKeywords: [],
        demographics: {},
      },
      trials: [
        {
          nct_id: "NCT00000013",
          title: "Lineage Trial",
          status: "Recruiting",
          statusKey: "RECRUITING",
          location: "Boston, MA",
          eligibility_criteria: "EGFR mutation required",
        },
      ],
      pendingAssessments: [{ index: 0, trialKey: "NCT00000013-0" }],
      assessmentBatches: [
        [
          {
            trialKey: "NCT00000013-0",
            trialTitle: "Lineage Trial",
            nctId: "NCT00000013",
            eligibilityCriteria: "EGFR mutation required",
          },
        ],
      ],
      assessedResults: {
        "NCT00000013-0": {
          decision: "Likely Eligible",
          rationale: "Patient meets criteria",
          matched_criteria: ["EGFR mutation"],
          missing_information: [],
          relevanceScore: 90,
        },
      },
      currentBatchIndex: 1,
      contextSummary: "Patient with EGFR mutation",
      contextHash,
      language: "en",
      patientId,
      preAssessmentReasons: { 0: [] },
    });

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId,
      requestedBy: patientId,
      snapshotId,
      contextHash,
      assessmentLimit: 5,
      language: "en",
      metadata: {
        phase: "finalize",
        kvCheckpointKey: `trial-checkpoint:${jobId}`,
      },
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    const lineage = await context.db.select().from(analysisLineage);
    expect(lineage).toEqual([
      expect.objectContaining({
        patientId,
        contextHash,
        analysisType: "trial_matching_job",
        analysisRunId: jobId,
        documentId,
        documentInsightId: olderInsightJobId,
      }),
    ]);
  });

  it.each([
    ["1", false],
    ["3", false],
    ["1", true],
  ] as const)(
    "runtime-v2 search and assessment respect parallelism %s with interrupted send %s",
    async (parallelism, interruptSend) => {
      Object.assign(context.env, { TRIAL_ASSESSMENT_PARALLELISM: parallelism });
      const patientId = await seedPatient();
      const snapshotId = randomUUID();
      const contextHash = "ctx-runtime-v2-search";
      const jobId = randomUUID();

      (
        context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
      ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

      await seedSnapshot({ snapshotId, patientId, contextHash });
      await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });
      await seedCanonicalTrialMatcherJob({
        jobId,
        patientId,
        requestedBy: patientId,
        contextHash,
        snapshotId,
        phase: "search",
      });

      const payment = await processJobPayment(
        patientId,
        "patient",
        jobId,
        "trial_matcher",
      );
      expect(payment.canProceed).toBe(true);

      vi.spyOn(TrialSearchDiscovery.prototype, "run").mockResolvedValue({
        searchTerms: {
          condition: "Lung Cancer",
          biomarkers: ["EGFR"],
          location: "Any location",
          conditionKeywords: ["lung cancer"],
          keywords: [],
          mutationKeywords: ["EGFR"],
          negativeKeywords: [],
          demographics: {},
        },
        trials: [
          {
            nct_id: "NCT00000009",
            title: "Canonical Trial",
            status: "Recruiting",
            statusKey: "RECRUITING",
            location: "Boston, MA",
            eligibility_criteria: "EGFR mutation required",
            fitScore: 80,
          },
        ],
        pendingAssessments: [{ index: 0, trialKey: "NCT00000009-0" }],
        assessmentBatches: [
          [
            {
              trialKey: "NCT00000009-0",
              trialTitle: "Canonical Trial",
              nctId: "NCT00000009",
              eligibilityCriteria: "EGFR mutation required",
            },
          ],
        ],
        provisionalCount: 1,
        preAssessmentReasons: { 0: [] },
      });

      const traceId = randomUUID();
      const message = createLlmJobQueueMessage({
        jobId,
        worker: "trial-matcher",
        jobType: "trial-matching",
        phase: "search",
        attempt: 0,
        traceId,
      });

      const ack = vi.fn();
      const retry = vi.fn();
      const batch = createMessageBatch(message, { attempts: 1, ack, retry });
      const execution = createExecutionContext();

      if (interruptSend)
        vi.spyOn(context.queues.trialMatching, "send").mockRejectedValueOnce(
          new Error("synthetic unavailable queue"),
        );
      await trialMatcherWorker.queue(batch, context.env, execution);
      await execution.flush();

      expect(ack).toHaveBeenCalledOnce();
      expect(retry).not.toHaveBeenCalled();

      if (interruptSend) {
        const pending = await context.db.query.llmJobs.findFirst({
          where: eq(llmJobs.id, jobId),
        });
        expect(pending).toMatchObject({
          status: "queued",
          phase: "assess",
          attempt: 1,
          dispatchGeneration: 2,
          queueEnqueuedAt: null,
          dispatchPendingAt: expect.any(Date),
        });
        const staleAck = vi.fn();
        const staleRetry = vi.fn();
        await trialMatcherWorker.queue(
          createMessageBatch(message, {
            attempts: 2,
            ack: staleAck,
            retry: staleRetry,
          }),
          context.env,
          execution,
        );
        expect(staleAck).toHaveBeenCalledOnce();
        expect(staleRetry).not.toHaveBeenCalled();
        expect(context.queues.trialMatching.drain()).toHaveLength(0);
        await recoverPendingLlmJobDispatches(
          context.db,
          context.env.TRIAL_MATCHING_QUEUE,
          {
            worker: "trial-matcher",
            maxPendingMs: 0,
            nowMs: Date.now() + 2000,
          },
        );
      }
      const queued = context.queues.trialMatching.drain();
      expect(queued).toHaveLength(1);
      const continuation = assertLlmJobQueueMessage(queued[0]);
      expect(continuation.jobId).toBe(jobId);
      expect(continuation.worker).toBe("trial-matcher");
      expect(continuation.phase).toBe("assess");
      if (!interruptSend) expect(continuation.traceId).toBe(traceId);

      const canonicalJob = await context.db.query.llmJobs.findFirst({
        where: (table, { eq }) => eq(table.id, jobId),
      });
      expect(canonicalJob?.status).toBe("queued");
      expect(canonicalJob?.attempt).toBe(1);
      expect(canonicalJob?.phase).toBe("assess");
      expect(canonicalJob?.traceId).toBeNull();
      expect(
        context.metrics
          .drain()
          .some(
            (point) =>
              point.indexes?.[0] === "trial-matcher:llm_job.phase_advanced",
          ),
      ).toBe(true);

      const legacyJob = await context.db.query.trialMatchingJobs.findFirst({
        where: (table, { eq }) => eq(table.id, jobId),
      });
      expect(legacyJob?.status).toBe("processing");
      if (parallelism === "3") {
        vi.spyOn(modelRequest, "generateTrialModelContent").mockResolvedValue(
          JSON.stringify([
            {
              trialKey: "NCT00000009-0",
              decision: "More Information Needed",
              rationale: "Synthetic finding",
              matched_criteria: [],
              missing_information: ["Age"],
            },
          ]),
        );
        const assessAck = vi.fn();
        await trialMatcherWorker.queue(
          createMessageBatch(continuation, {
            attempts: 1,
            ack: assessAck,
            retry,
          }),
          context.env,
          execution,
        );
        await execution.flush();
        expect(assessAck).toHaveBeenCalledOnce();
        expect(retry).not.toHaveBeenCalled();
        const final = assertLlmJobQueueMessage(
          context.queues.trialMatching.drain()[0],
        );
        expect(final.phase).toBe("finalize");
        const saved = await context.env.DB.prepare(
          "SELECT status, result_count FROM trial_match_assessment_batches WHERE job_id = ?",
        )
          .bind(jobId)
          .first();
        expect(saved).toMatchObject({ status: "completed", result_count: 1 });
        const { loadTrialAssessmentPreview } = await import(
          "~/lib/services/trial-assessment-preview.server"
        );
        const { getLatestTrialMatchingJob } = await import(
          "~/lib/services/trial-matching.worker.server"
        );
        const preview = await loadTrialAssessmentPreview(
          context.env,
          await getLatestTrialMatchingJob(patientId),
        );
        expect(preview?.assessed).toBe(1);
        expect(preview?.candidates[0]?.nctId).toBe("NCT00000009");
      }
    },
  );

  it("runtime-v2 discards a search result after the canonical lease is reclaimed", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-runtime-v2-stale-search";
    const jobId = randomUUID();

    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });
    await seedCanonicalTrialMatcherJob({
      jobId,
      patientId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      phase: "search",
    });

    vi.spyOn(TrialSearchDiscovery.prototype, "run").mockImplementation(
      async () => {
        const reclaimedAt = new Date();
        await context.db
          .update(llmJobs)
          .set({
            status: "queued",
            traceId: null,
            claimedAt: null,
            leaseExpiresAt: null,
            sweepAttempts: 1,
            updatedAt: reclaimedAt,
          })
          .where(eq(llmJobs.id, jobId));

        return {
          searchTerms: {
            condition: "Lung Cancer",
            biomarkers: [],
            location: "Any location",
            conditionKeywords: ["lung cancer"],
            keywords: [],
            mutationKeywords: [],
            negativeKeywords: [],
            demographics: {},
          },
          trials: [],
          pendingAssessments: [],
          assessmentBatches: [],
          provisionalCount: 0,
          preAssessmentReasons: {},
        };
      },
    );

    const message = createLlmJobQueueMessage({
      jobId,
      worker: "trial-matcher",
      jobType: "trial-matching",
      phase: "search",
      attempt: 0,
      traceId: randomUUID(),
    });
    const ack = vi.fn();
    const retry = vi.fn();

    await trialMatcherWorker.queue(
      createMessageBatch(message, { attempts: 1, ack, retry }),
      context.env,
      createExecutionContext(),
    );

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
    expect(context.queues.trialMatching.drain()).toHaveLength(0);

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(canonicalJob?.status).toBe("queued");
    expect(canonicalJob?.attempt).toBe(1);
    expect(canonicalJob?.sweepAttempts).toBe(1);
  });

  it("runtime-v2 exhausts the canonical attempt budget without leaving the trial page queued", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-runtime-v2-attempt-budget";
    const jobId = randomUUID();

    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });
    await seedCanonicalTrialMatcherJob({
      jobId,
      patientId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      phase: "search",
      attempt: 2,
      maxAttempts: 3,
    });

    vi.spyOn(TrialSearchDiscovery.prototype, "run").mockRejectedValue(
      new TypeError("fetch failed"),
    );

    const message = createLlmJobQueueMessage({
      jobId,
      worker: "trial-matcher",
      jobType: "trial-matching",
      phase: "search",
      attempt: 2,
      traceId: randomUUID(),
    });
    const ack = vi.fn();
    const retry = vi.fn();

    await trialMatcherWorker.queue(
      createMessageBatch(message, { attempts: 1, ack, retry }),
      context.env,
      createExecutionContext(),
    );

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
    expect(context.queues.trialMatching.drain()).toHaveLength(0);

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(canonicalJob?.status).toBe("failed");
    expect(canonicalJob?.attempt).toBe(3);

    const legacyJob = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(legacyJob?.status).toBe("failed");
  });

  it("runtime-v2 uses the canonical attempt for the retry delay", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-runtime-v2-retry-delay";
    const jobId = randomUUID();

    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });
    await seedCanonicalTrialMatcherJob({
      jobId,
      patientId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      phase: "search",
      attempt: 1,
      maxAttempts: 3,
    });

    vi.spyOn(TrialSearchDiscovery.prototype, "run").mockRejectedValue(
      new TypeError("fetch failed"),
    );

    const message = createLlmJobQueueMessage({
      jobId,
      worker: "trial-matcher",
      jobType: "trial-matching",
      phase: "search",
      attempt: 1,
      traceId: randomUUID(),
    });
    const ack = vi.fn();
    const retry = vi.fn();

    await trialMatcherWorker.queue(
      createMessageBatch(message, { attempts: 1, ack, retry }),
      context.env,
      createExecutionContext(),
    );

    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledWith({ delaySeconds: 60 });

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(canonicalJob?.status).toBe("queued");
    expect(canonicalJob?.attempt).toBe(2);
    expect(canonicalJob?.availableAt.getTime()).toBeGreaterThan(
      Date.now() + 55_000,
    );
  });

  it("runtime-v2 retries canonical early delivery for the remaining delay", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-runtime-v2-canonical-early";
    const jobId = randomUUID();

    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });
    await seedCanonicalTrialMatcherJob({
      jobId,
      patientId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      phase: "assess",
      attempt: 1,
      maxAttempts: 3,
      availableAt: new Date(Date.now() + 45_000),
    });

    const message = createLlmJobQueueMessage({
      jobId,
      worker: "trial-matcher",
      jobType: "trial-matching",
      phase: "assess",
      attempt: 1,
      traceId: randomUUID(),
    });
    const ack = vi.fn();
    const retry = vi.fn();

    await trialMatcherWorker.queue(
      createMessageBatch(message, { attempts: 3, ack, retry }),
      context.env,
      createExecutionContext(),
    );

    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledOnce();
    expect(retry.mock.calls[0]?.[0]?.delaySeconds).toBeGreaterThanOrEqual(44);

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(canonicalJob?.status).toBe("queued");
    expect(canonicalJob?.attempt).toBe(1);

    const legacyJob = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(legacyJob?.status).toBe("queued");
  });

  it("runtime-v2 retries legacy early delivery for the remaining delay", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-runtime-v2-legacy-early";
    const jobId = randomUUID();
    const traceId = randomUUID();

    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });
    await seedCanonicalTrialMatcherJob({
      jobId,
      patientId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      phase: "assess",
      attempt: 1,
      maxAttempts: 3,
      availableAt: new Date(Date.now() + 45_000),
    });

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      assessmentLimit: 5,
      traceId,
      language: "en",
      metadata: { phase: "assess" },
    });
    const ack = vi.fn();
    const retry = vi.fn();

    await trialMatcherWorker.queue(
      createMessageBatch(message, { attempts: 3, ack, retry }),
      context.env,
      createExecutionContext(),
    );

    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledOnce();
    expect(retry.mock.calls[0]?.[0]?.delaySeconds).toBeGreaterThanOrEqual(44);

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(canonicalJob?.status).toBe("queued");
    expect(canonicalJob?.attempt).toBe(1);

    const legacyJob = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(legacyJob?.status).toBe("queued");
  });

  it("runtime-v2 preserves legacy processing when no canonical row exists", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-runtime-v2-legacy-only";
    const jobId = randomUUID();

    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });
    const runSearch = vi
      .spyOn(TrialSearchDiscovery.prototype, "run")
      .mockResolvedValue({
        searchTerms: {
          condition: "cancer",
          biomarkers: [],
          location: "",
          conditionKeywords: [],
          keywords: [],
          mutationKeywords: [],
          negativeKeywords: [],
          demographics: {},
        },
        trials: [],
        pendingAssessments: [],
        assessmentBatches: [],
        provisionalCount: 0,
        preAssessmentReasons: {},
      });

    const message = createTrialMatchingQueueMessage({
      jobId,
      patientId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      assessmentLimit: 5,
      language: "en",
    });
    const ack = vi.fn();
    const retry = vi.fn();

    await trialMatcherWorker.queue(
      createMessageBatch(message, { attempts: 1, ack, retry }),
      context.env,
      createExecutionContext(),
    );

    expect(runSearch).toHaveBeenCalledOnce();
    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();

    const legacyJob = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(legacyJob?.status).toBe("completed");
  });

  it("runtime-v2 mirrors claim-time attempt exhaustion before acknowledging delivery", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-runtime-v2-exhausted-delivery";
    const jobId = randomUUID();

    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });
    await seedCanonicalTrialMatcherJob({
      jobId,
      patientId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      phase: "search",
      attempt: 3,
      maxAttempts: 3,
    });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    const message = createLlmJobQueueMessage({
      jobId,
      worker: "trial-matcher",
      jobType: "trial-matching",
      phase: "search",
      attempt: 3,
      traceId: randomUUID(),
    });
    const ack = vi.fn();
    const retry = vi.fn();

    await trialMatcherWorker.queue(
      createMessageBatch(message, { attempts: 1, ack, retry }),
      context.env,
      createExecutionContext(),
    );

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(canonicalJob?.status).toBe("failed");
    expect(canonicalJob?.lastError).toBe("attempt_budget_exhausted");

    const legacyJob = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(legacyJob?.status).toBe("failed");
    expect(legacyJob?.lastError).toBe("attempt_budget_exhausted");

    const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
      where: (table, { and, eq }) =>
        and(eq(table.jobId, jobId), eq(table.serviceType, "trial_matcher")),
    });
    expect(paymentRecord?.paymentStatus).toBe("refunded");
  });

  it("keeps a last-attempt assess continuation intact after stale search delivery", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-last-attempt-continuation";
    const jobId = randomUUID();
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";
    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });
    await seedCanonicalTrialMatcherJob({
      jobId,
      patientId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      phase: "assess",
      attempt: 3,
      maxAttempts: 3,
    });
    await context.env.DB.prepare(
      "UPDATE llm_jobs SET dispatch_generation=2 WHERE id=?",
    )
      .bind(jobId)
      .run();
    expect(
      (await processJobPayment(patientId, "patient", jobId, "trial_matcher"))
        .canProceed,
    ).toBe(true);
    const ack = vi.fn();
    const retry = vi.fn();
    await trialMatcherWorker.queue(
      createMessageBatch(
        createLlmJobQueueMessage({
          jobId,
          worker: "trial-matcher",
          jobType: "trial-matching",
          phase: "search",
          attempt: 3,
          dispatchGeneration: 1,
          traceId: randomUUID(),
        }),
        { attempts: 1, ack, retry },
      ),
      context.env,
      createExecutionContext(),
    );
    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
    expect(
      await context.db.query.llmJobs.findFirst({
        where: (table, { eq }) => eq(table.id, jobId),
      }),
    ).toMatchObject({
      status: "queued",
      phase: "assess",
      attempt: 3,
      dispatchGeneration: 2,
      terminalOutcome: null,
    });
    expect(
      await context.db.query.trialMatchingJobs.findFirst({
        where: (table, { eq }) => eq(table.id, jobId),
      }),
    ).toMatchObject({ status: "queued" });
    const payment = await context.db.query.jobPaymentRecords.findFirst({
      where: (table, { eq }) => eq(table.jobId, jobId),
    });
    expect(payment?.paymentStatus).not.toBe("refunded");
  });

  it("runtime-v2 retries instead of acknowledging when terminal mirroring fails", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-runtime-v2-mirror-failure";
    const jobId = randomUUID();

    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatchingJob({ jobId, patientId, contextHash, snapshotId });
    await seedCanonicalTrialMatcherJob({
      jobId,
      patientId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      phase: "assess",
      attempt: 3,
      maxAttempts: 3,
    });

    await context.env.DB.exec(`
      CREATE TRIGGER fail_trial_terminal_mirror
      BEFORE UPDATE OF status ON trial_matching_jobs
      WHEN NEW.status = 'failed'
      BEGIN
        SELECT RAISE(FAIL, 'temporarily unavailable');
      END;
    `);

    const message = createLlmJobQueueMessage({
      jobId,
      worker: "trial-matcher",
      jobType: "trial-matching",
      phase: "assess",
      attempt: 3,
      traceId: randomUUID(),
    });
    const ack = vi.fn();
    const retry = vi.fn();

    try {
      await trialMatcherWorker.queue(
        createMessageBatch(message, { attempts: 1, ack, retry }),
        context.env,
        createExecutionContext(),
      );
    } finally {
      await context.env.DB.exec("DROP TRIGGER fail_trial_terminal_mirror;");
    }

    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledOnce();

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(canonicalJob?.status).toBe("processing");

    const legacyJob = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(legacyJob?.status).toBe("queued");
  });

  it("runtime-v2 finalize phase completes canonical and legacy jobs", async () => {
    const patientId = await seedPatient();
    const snapshotId = randomUUID();
    const contextHash = "ctx-runtime-v2-finalize";
    const jobId = randomUUID();
    const trialId = randomUUID();

    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    await seedSnapshot({ snapshotId, patientId, contextHash });
    await seedTrialMatch({
      trialId,
      patientId,
      nctId: "NCT00000011",
    });
    await context.db
      .update(clinicalTrialMatches)
      .set({
        trialTitle: `Dose-intensive protocol ${"T".repeat(250)}`,
        rationale: "Consider 10 mg daily based on patient records",
        contextHash,
        promptVersion: 2,
        schemaVersion: 2,
      })
      .where(eq(clinicalTrialMatches.id, trialId));
    await seedTrialMatchingJob({
      jobId,
      patientId,
      contextHash,
      snapshotId,
      status: "processing",
      promptVersion: 2,
      schemaVersion: 2,
    });
    await seedCanonicalTrialMatcherJob({
      jobId,
      patientId,
      requestedBy: patientId,
      contextHash,
      snapshotId,
      phase: "finalize",
      attempt: 3,
      maxAttempts: 3,
      promptVersion: 2,
      schemaVersion: 2,
    });

    const payment = await processJobPayment(
      patientId,
      "patient",
      jobId,
      "trial_matcher",
    );
    expect(payment.canProceed).toBe(true);

    const { saveCheckpoint } = await import(
      "~/../workers/trial-matcher/checkpoint"
    );
    await saveCheckpoint(context.env.APP_KV, jobId, {
      searchTerms: {
        condition: "Lung Cancer",
        biomarkers: ["EGFR"],
        location: "Any location",
        conditionKeywords: ["lung cancer"],
        keywords: [],
        mutationKeywords: ["EGFR"],
        negativeKeywords: [],
        demographics: {},
      },
      trials: [
        {
          nct_id: "NCT00000011",
          title: `Dose-intensive protocol ${"T".repeat(250)}`,
          status: "Recruiting",
          statusKey: "RECRUITING",
          location: "Boston, MA",
          eligibility_criteria: "EGFR mutation required",
        },
      ],
      pendingAssessments: [{ index: 0, trialKey: "NCT00000011-0" }],
      assessmentBatches: [
        [
          {
            trialKey: "NCT00000011-0",
            trialTitle: "Finalize Trial",
            nctId: "NCT00000011",
            eligibilityCriteria: "EGFR mutation required",
          },
        ],
      ],
      assessedResults: {
        "NCT00000011-0": {
          decision: "Likely Eligible",
          rationale: "Consider 10 mg daily based on patient records",
          matched_criteria: ["EGFR mutation"],
          missing_information: [],
          relevanceScore: 90,
        },
      },
      currentBatchIndex: 1,
      contextSummary: "Patient with EGFR mutation",
      contextHash,
      language: "en",
      patientId,
      preAssessmentReasons: { 0: [] },
    });

    const message = createLlmJobQueueMessage({
      jobId,
      worker: "trial-matcher",
      jobType: "trial-matching",
      phase: "finalize",
      attempt: 0,
      traceId: randomUUID(),
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await trialMatcherWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(canonicalJob?.status).toBe("completed");
    expect(canonicalJob?.attempt).toBe(3);

    const legacyJob = await context.db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(legacyJob?.status).toBe("completed");
    const manifest = JSON.parse(legacyJob?.reportManifest ?? "{}") as {
      sources?: Array<{ title: string }>;
      keyFindings?: Array<{ statement: string }>;
    };
    expect(
      manifest.sources?.every((source) => source.title.length <= 240),
    ).toBe(true);
    expect(manifest.keyFindings?.[0]?.statement).not.toContain("10 mg");
    expect(legacyJob?.matchCount).toBe(1);
  });
});
