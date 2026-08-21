import { randomUUID } from "node:crypto";
import aiWorker from "@workers/ai";
import {
  assertAiQueueMessage,
  assertLlmJobQueueMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { aiTasks, llmJobs, user } from "~/lib/database/schema";

import { createTestContext } from "../../utils/test-env";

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

describe("ai worker runtime-v2 scheduled sweep", () => {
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
    await context.db.delete(aiTasks).run();
    await context.db.delete(llmJobs).run();
    context.queues.ai.drain();
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_AI?: string }
    ).LLM_JOB_RUNTIME_V2_AI = "false";
  });

  async function seedPatient(patientId: string) {
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "AI Runtime V2 Patient",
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
    taskId: string;
    patientId: string;
    staleAt: Date;
  }) {
    await context.db.insert(aiTasks).values({
      id: input.taskId,
      patientId: input.patientId,
      taskType: "document_summary",
      status: "queued",
      priority: "interactive",
      attempts: 0,
      lastError: null,
      idempotencyKey: `runtime-v2-ai-${input.taskId}`,
      payload: JSON.stringify({
        documentIds: ["document-0001"],
      }),
      traceId: randomUUID(),
      queuedAt: input.staleAt,
      startedAt: null,
      completedAt: null,
      updatedAt: input.staleAt,
    });

    await context.db.insert(llmJobs).values({
      id: input.taskId,
      worker: "ai",
      jobType: "document_summary",
      patientId: input.patientId,
      requestedBy: input.patientId,
      status: "queued",
      phase: "default",
      priority: "interactive",
      attempt: 0,
      maxAttempts: 5,
      sweepAttempts: 0,
      traceId: null,
      idempotencyKey: `runtime-v2-llm-${input.taskId}`,
      payload: JSON.stringify({
        documentIds: ["document-0001"],
        payload: {},
        language: "en",
      }),
      resultRef: null,
      lastError: null,
      availableAt: input.staleAt,
      queuedAt: input.staleAt,
      claimedAt: null,
      leaseExpiresAt: null,
      completedAt: null,
      legacyTable: "ai_tasks",
      legacyJobId: input.taskId,
      createdAt: input.staleAt,
      updatedAt: input.staleAt,
    });
  }

  it("uses canonical llm sweep when runtime-v2 flag is on", async () => {
    const nowMs = Date.now();
    const staleAt = new Date(nowMs - 8 * 60_000);
    const patientId = randomUUID();
    const taskId = randomUUID();

    await seedPatient(patientId);
    await seedLegacyAndCanonicalJob({ taskId, patientId, staleAt });
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_AI?: string }
    ).LLM_JOB_RUNTIME_V2_AI = "true";

    const execution = createExecutionContext();
    await aiWorker.scheduled(
      createScheduledEvent(nowMs),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();

    const drained = context.queues.ai.drain();
    expect(drained).toHaveLength(1);
    const queueMessage = assertLlmJobQueueMessage(drained[0]);
    expect(queueMessage.jobId).toBe(taskId);
    expect(queueMessage.worker).toBe("ai");

    const [legacyTask] = await context.db
      .select({ status: aiTasks.status })
      .from(aiTasks)
      .where(eq(aiTasks.id, taskId))
      .limit(1);
    expect(legacyTask?.status).toBe("queued");
  });

  it("keeps legacy ai sweep path when runtime-v2 flag is off", async () => {
    const nowMs = Date.now();
    const staleAt = new Date(nowMs - 8 * 60_000);
    const patientId = randomUUID();
    const taskId = randomUUID();

    await seedPatient(patientId);
    await seedLegacyAndCanonicalJob({ taskId, patientId, staleAt });
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_AI?: string }
    ).LLM_JOB_RUNTIME_V2_AI = "false";

    const execution = createExecutionContext();
    await aiWorker.scheduled(
      createScheduledEvent(nowMs),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();

    const drained = context.queues.ai.drain();
    expect(drained).toHaveLength(1);
    const queueMessage = assertAiQueueMessage(drained[0]);
    expect(queueMessage.taskId).toBe(taskId);
    expect(queueMessage.taskType).toBe("document_summary");
  });

  it("protects the primary condition tie route with service authentication", async () => {
    const execution = createExecutionContext();
    const response = await aiWorker.fetch(
      new Request(
        "https://polaris-ai.test/v1/clinical/primary-condition/resolve-tie",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({}),
        },
      ),
      context.env as unknown as Env,
      execution,
    );

    expect(response.status).toBe(401);
  });

  it("validates authenticated primary condition tie payloads", async () => {
    const execution = createExecutionContext();
    const response = await aiWorker.fetch(
      new Request(
        "https://polaris-ai.test/v1/clinical/primary-condition/resolve-tie",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": "test-token",
          },
          body: JSON.stringify({}),
        },
      ),
      context.env as unknown as Env,
      execution,
    );

    expect(response.status).toBe(400);
  });
});
