import { randomUUID } from "node:crypto";

import type { ApiWorkerEnv } from "@workers/api";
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
import { llmJobs, user } from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

describe("api assistant aggregate enqueue recovery", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let dispose: () => void;
  let apiWorker: typeof import("@workers/api").default;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    dispose = context.dispose;
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = context.env as unknown as Env;
    ({ default: apiWorker } = await import("@workers/api"));
  });

  afterAll(() => {
    dispose?.();
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
      .__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    await context.db.delete(llmJobs).run();
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_AI?: string }
    ).LLM_JOB_RUNTIME_V2_AI = "false";
    context.metrics.drain();
  });

  async function seedPatient(patientId: string) {
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Assistant Aggregate Patient",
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

  it("fails canonical jobs when runtime-v2 enqueue throws", async () => {
    const patientId = randomUUID();
    const idempotencyKey = `aggregate-${patientId}`;
    const failingQueue = {
      send: vi.fn().mockRejectedValue(new Error("queue unavailable")),
    } as unknown as Queue;

    await seedPatient(patientId);
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_AI?: string }
    ).LLM_JOB_RUNTIME_V2_AI = "true";

    const env: ApiWorkerEnv = {
      ...(context.env as unknown as ApiWorkerEnv),
      DOCUMENT_QUEUE: context.queues.document,
      AI_QUEUE: failingQueue,
      PAYMENT_QUEUE: context.queues.payment,
      ALLOWED_ORIGINS: "http://localhost:5173",
      API_AUTH_TOKEN: "test-token",
    };
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = env as unknown as Env;

    const requestBody = {
      patientId,
      taskType: "document_summary",
      priority: "interactive",
      documentIds: [],
      idempotencyKey,
    };
    const request = new Request("https://api.test/v1/assistant/aggregate", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer test-token",
      },
      body: JSON.stringify(requestBody),
    });

    const response = await apiWorker.fetch(
      request,
      env,
      createExecutionContext(),
    );

    const [job] = await context.db
      .select()
      .from(llmJobs)
      .where(eq(llmJobs.patientId, patientId))
      .limit(1);
    const metricPoints = context.metrics.drain();

    expect(response.status).toBe(503);
    expect(job?.status).toBe("failed");
    expect(job?.lastError).toContain("queue unavailable");
    expect(
      metricPoints.some((point) => point.indexes?.[0] === "api:llm_job.failed"),
    ).toBe(true);

    const retryEnv: ApiWorkerEnv = {
      ...env,
      AI_QUEUE: context.queues.ai,
    };
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = retryEnv as unknown as Env;

    const retryRequest = new Request(
      "https://api.test/v1/assistant/aggregate",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer test-token",
        },
        body: JSON.stringify(requestBody),
      },
    );
    const retryResponse = await apiWorker.fetch(
      retryRequest,
      retryEnv,
      createExecutionContext(),
    );
    const retryBody = (await retryResponse.json()) as {
      taskId: string;
      status: string;
    };
    const [retriedJob] = await context.db
      .select()
      .from(llmJobs)
      .where(eq(llmJobs.patientId, patientId))
      .limit(1);
    const queuedMessage = assertLlmJobQueueMessage(
      context.queues.ai.drain()[0],
    );

    expect(retryResponse.status).toBe(202);
    expect(retryBody.taskId).toBe(job?.id);
    expect(retriedJob?.status).toBe("queued");
    expect(retriedJob?.lastError).toBeNull();
    expect(queuedMessage.jobId).toBe(job?.id);
  });
});

function createExecutionContext() {
  const tasks: Promise<unknown>[] = [];
  const context: ExecutionContext & { flush(): Promise<void> } = {
    waitUntil(promise: Promise<unknown>) {
      tasks.push(promise);
    },
    passThroughOnException() {},
    async flush() {
      await Promise.all(tasks);
    },
  } as ExecutionContext & { flush(): Promise<void> };
  return context;
}
