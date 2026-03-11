import { randomUUID } from "node:crypto";
import { assertLlmJobQueueMessage } from "@workers/shared/queues";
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
  guidelineJobs,
  llmJobs,
  secondOpinionReports,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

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
    cron: "*/10 * * * *",
    scheduledTime: nowMs,
    noRetry() {
      // no-op in tests
    },
  } as ScheduledEvent;
}

describe("second-opinion worker runtime-v2 scheduled sweep", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let secondOpinionWorker: typeof import("@workers/second-opinion").default;

  beforeAll(async () => {
    vi.mock("@workers/shared/guideline-content", () => ({
      resolveGuidelineContent() {
        return "mock-guideline-content";
      },
    }));
    secondOpinionWorker = (await import("@workers/second-opinion")).default;
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    (
      context.env as Env & {
        SECOND_OPINION_QUEUE?: Queue;
      }
    ).SECOND_OPINION_QUEUE = context.queues.ai;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(secondOpinionReports).run();
    await context.db.delete(guidelineJobs).run();
    await context.db.delete(llmJobs).run();
    context.queues.ai.drain();
    (
      context.env as Env & {
        LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string;
      }
    ).LLM_JOB_RUNTIME_V2_SECOND_OPINION = "false";
  });

  async function seedPatient(patientId: string) {
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Second Opinion Runtime V2 Patient",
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
  }

  async function seedLegacyAndCanonicalJob(input: {
    jobId: string;
    patientId: string;
    staleAt: Date;
  }) {
    await context.db.insert(guidelineJobs).values({
      id: input.jobId,
      type: "second-opinion",
      patientId: input.patientId,
      guidelineId: "current-care-plan",
      contextHash: "ctx-second-opinion-runtime-v2",
      questionHash: "question-hash-runtime-v2",
      language: "en",
      status: "queued",
      attempts: 0,
      maxAttempts: 5,
      payload: JSON.stringify({
        questions: [],
        force: false,
        language: "en",
      }),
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

    await context.db.insert(secondOpinionReports).values({
      id: randomUUID(),
      analysisRunId: null,
      patientId: input.patientId,
      guidelineId: "current-care-plan",
      contextHash: "ctx-second-opinion-runtime-v2",
      questionHash: "question-hash-runtime-v2",
      language: "en",
      questions: JSON.stringify([]),
      report: JSON.stringify(null),
      status: "pending",
      currentStage: "loading_analysis",
      model: "gemini-3.1-pro-preview",
      latencyMs: 0,
      metadata: null,
      generatedAt: input.staleAt,
      createdAt: input.staleAt,
      updatedAt: input.staleAt,
    });

    await context.db.insert(llmJobs).values({
      id: input.jobId,
      worker: "second-opinion",
      jobType: "second-opinion",
      patientId: input.patientId,
      requestedBy: input.patientId,
      status: "queued",
      phase: "default",
      priority: "interactive",
      attempt: 0,
      maxAttempts: 5,
      sweepAttempts: 0,
      traceId: null,
      idempotencyKey: `runtime-v2-second-opinion-${input.jobId}`,
      payload: JSON.stringify({
        guidelineId: "current-care-plan",
        contextHash: "ctx-second-opinion-runtime-v2",
        questionHash: "question-hash-runtime-v2",
        questions: [],
        force: false,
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

  it("uses canonical llm sweep when runtime-v2 flag is on", async () => {
    const nowMs = Date.now();
    const staleAt = new Date(nowMs - 8 * 60_000);
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await seedLegacyAndCanonicalJob({ jobId, patientId, staleAt });
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string }
    ).LLM_JOB_RUNTIME_V2_SECOND_OPINION = "true";

    const execution = createExecutionContext();
    await secondOpinionWorker.scheduled(
      createScheduledEvent(nowMs),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();

    const drained = context.queues.ai.drain();
    expect(drained).toHaveLength(1);
    const queueMessage = assertLlmJobQueueMessage(drained[0]);
    expect(queueMessage.jobId).toBe(jobId);
    expect(queueMessage.worker).toBe("second-opinion");
    expect(queueMessage.jobType).toBe("second-opinion");

    const [legacyJob] = await context.db
      .select({ status: guidelineJobs.status })
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, jobId))
      .limit(1);
    expect(legacyJob?.status).toBe("queued");
  });

  it("keeps legacy stale sweep path when runtime-v2 flag is off", async () => {
    const nowMs = Date.now();
    const staleAt = new Date(nowMs - 12 * 60_000);
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await seedLegacyAndCanonicalJob({ jobId, patientId, staleAt });
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string }
    ).LLM_JOB_RUNTIME_V2_SECOND_OPINION = "false";

    const execution = createExecutionContext();
    await secondOpinionWorker.scheduled(
      createScheduledEvent(nowMs),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();

    expect(context.queues.ai.drain()).toHaveLength(0);

    const [legacyJob] = await context.db
      .select({ status: guidelineJobs.status })
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, jobId))
      .limit(1);
    expect(legacyJob?.status).toBe("failed");
  });
});
