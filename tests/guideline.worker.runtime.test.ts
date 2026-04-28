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
import { guidelineJobs, llmJobs, user } from "~/lib/database/schema";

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
  NCCN_GUIDELINE_IDS: ["current-care-plan"],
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
    await context.db.delete(guidelineJobs).run();
    await context.db.delete(llmJobs).run();
    context.queues.ai.drain();
    (
      context.env as Env & {
        LLM_JOB_RUNTIME_V2_GUIDELINE?: string;
      }
    ).LLM_JOB_RUNTIME_V2_GUIDELINE = "false";
  });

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
  }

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

  it("uses canonical llm sweep when runtime-v2 flag is on", async () => {
    const nowMs = Date.now();
    const staleAt = new Date(nowMs - 8 * 60_000);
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
      .select({ sweepAttempts: llmJobs.sweepAttempts })
      .from(llmJobs)
      .where(eq(llmJobs.id, jobId))
      .limit(1);
    expect(canonicalJob?.sweepAttempts).toBe(1);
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
});
