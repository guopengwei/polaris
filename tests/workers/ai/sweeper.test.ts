import { randomUUID } from "node:crypto";
import { STALE_AI_TASK_ERROR, sweepStuckAiTasks } from "@workers/ai/sweeper";
import { assertAiQueueMessage } from "@workers/shared/queues";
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
import { aiTasks, llmJobs, user } from "~/lib/database/schema";

import { createTestContext } from "../../utils/test-env";

describe("AI stuck-job sweeper", () => {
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
    context.queues.ai.drain();
    await context.db.delete(aiTasks).run();
  });

  async function seedPatient(
    patientId: string,
    preferredLanguage?: string | null,
  ) {
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "AI Sweeper Patient",
      preferredLanguage: preferredLanguage ?? null,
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

  async function insertTask(input: {
    patientId: string;
    taskId?: string;
    taskType?: string;
    status: "queued" | "processing" | "completed" | "failed";
    priority?: "background" | "interactive";
    attempts?: number;
    payload?: Record<string, unknown>;
    rawPayload?: string | null;
    traceId?: string | null;
    queuedAt: Date;
    startedAt?: Date | null;
    completedAt?: Date | null;
  }) {
    const taskId = input.taskId ?? randomUUID();
    await context.db.insert(aiTasks).values({
      id: taskId,
      patientId: input.patientId,
      taskType: input.taskType ?? "document_summary",
      status: input.status,
      priority: input.priority ?? "interactive",
      attempts: input.attempts ?? 0,
      lastError: null,
      idempotencyKey: null,
      payload:
        input.rawPayload === undefined
          ? JSON.stringify(input.payload ?? {})
          : input.rawPayload,
      traceId: input.traceId ?? randomUUID(),
      queuedAt: input.queuedAt,
      startedAt: input.startedAt ?? null,
      completedAt: input.completedAt ?? null,
      updatedAt: input.startedAt ?? input.queuedAt,
    });
    return taskId;
  }

  async function readTask(taskId: string) {
    const [task] = await context.db
      .select()
      .from(aiTasks)
      .where(eq(aiTasks.id, taskId))
      .limit(1);
    return task;
  }

  function readPayload(payload: string | null) {
    return payload ? (JSON.parse(payload) as Record<string, unknown>) : null;
  }

  it("re-queues stale queued tasks and increments sweep attempts", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const taskId = randomUUID();

    await seedPatient(patientId, "fr");
    await insertTask({
      taskId,
      patientId,
      status: "queued",
      queuedAt: new Date(now - 6 * 60_000),
      payload: {
        documentIds: ["document-1", "document-2"],
        metadata: { source: "unit-test" },
      },
    });

    const result = await sweepStuckAiTasks(context.db, context.queues.ai, {
      nowMs: now,
    });

    const task = await readTask(taskId);
    const message = assertAiQueueMessage(context.queues.ai.drain()[0]);

    expect(result).toEqual({ requeued: 1, markedFailed: 0 });
    expect(task?.status).toBe("queued");
    expect(task?.startedAt).toBeNull();
    expect(task?.queuedAt?.getTime()).toBeGreaterThanOrEqual(now - 1_000);
    expect(task?.queuedAt?.getTime()).toBeLessThanOrEqual(now);
    expect(readPayload(task?.payload ?? null)).toMatchObject({
      documentIds: ["document-1", "document-2"],
      metadata: { source: "unit-test" },
      sweepAttempts: 1,
    });
    expect(message.taskId).toBe(taskId);
    expect(message.patientId).toBe(patientId);
    expect(message.documentIds).toEqual(["document-1", "document-2"]);
    expect(message.language).toBe("fr");
    expect(message.payload).toMatchObject({
      documentIds: ["document-1", "document-2"],
      metadata: { source: "unit-test" },
      sweepAttempts: 1,
    });
  });

  it("resets stale processing tasks to queued and re-enqueues them", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const taskId = randomUUID();

    await seedPatient(patientId);
    await insertTask({
      taskId,
      patientId,
      status: "processing",
      attempts: 1,
      queuedAt: new Date(now - 20 * 60_000),
      startedAt: new Date(now - 11 * 60_000),
      payload: {
        snapshotId: "snapshot-1234",
        snapshotHash: "hash-1234",
        promptVersion: 2,
      },
    });

    const result = await sweepStuckAiTasks(context.db, context.queues.ai, {
      nowMs: now,
    });

    const task = await readTask(taskId);
    const message = assertAiQueueMessage(context.queues.ai.drain()[0]);

    expect(result).toEqual({ requeued: 1, markedFailed: 0 });
    expect(task?.status).toBe("queued");
    expect(task?.startedAt).toBeNull();
    expect(task?.attempts).toBe(1);
    expect(readPayload(task?.payload ?? null)).toMatchObject({
      snapshotId: "snapshot-1234",
      snapshotHash: "hash-1234",
      promptVersion: 2,
      sweepAttempts: 1,
    });
    expect(message.payload).toMatchObject({
      snapshotId: "snapshot-1234",
      snapshotHash: "hash-1234",
      promptVersion: 2,
      sweepAttempts: 1,
    });
  });

  it("marks tasks as failed after the sweep retry cap", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const taskId = randomUUID();

    await seedPatient(patientId);
    await insertTask({
      taskId,
      patientId,
      status: "queued",
      queuedAt: new Date(now - 6 * 60_000),
      payload: { sweepAttempts: 3 },
    });

    const result = await sweepStuckAiTasks(context.db, context.queues.ai, {
      nowMs: now,
    });

    const task = await readTask(taskId);

    expect(result).toEqual({ requeued: 0, markedFailed: 1 });
    expect(task?.status).toBe("failed");
    expect(task?.lastError).toContain(STALE_AI_TASK_ERROR);
    expect(task?.completedAt).not.toBeNull();
    expect(context.queues.ai.drain()).toHaveLength(0);
  });

  it("leaves recently queued tasks untouched", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const taskId = randomUUID();

    await seedPatient(patientId);
    await insertTask({
      taskId,
      patientId,
      status: "queued",
      queuedAt: new Date(now - 2 * 60_000),
    });

    const result = await sweepStuckAiTasks(context.db, context.queues.ai, {
      nowMs: now,
    });

    const task = await readTask(taskId);

    expect(result).toEqual({ requeued: 0, markedFailed: 0 });
    expect(task?.status).toBe("queued");
    expect(task?.startedAt).toBeNull();
    expect(readPayload(task?.payload ?? null)).toEqual({});
    expect(context.queues.ai.drain()).toHaveLength(0);
  });

  it("ignores stale molecular tumor board tasks owned by another worker", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const taskId = randomUUID();

    await seedPatient(patientId);
    await insertTask({
      taskId,
      patientId,
      taskType: "molecular_tumor_board",
      status: "queued",
      queuedAt: new Date(now - 10 * 60_000),
      payload: {
        sourceDocuments: {
          pathologyDocumentId: "pathology-1",
          genomicsDocumentId: "genomics-1",
        },
      },
    });

    const result = await sweepStuckAiTasks(context.db, context.queues.ai, {
      nowMs: now,
    });

    const task = await readTask(taskId);

    expect(result).toEqual({ requeued: 0, markedFailed: 0 });
    expect(task?.status).toBe("queued");
    expect(readPayload(task?.payload ?? null)).toMatchObject({
      sourceDocuments: {
        pathologyDocumentId: "pathology-1",
        genomicsDocumentId: "genomics-1",
      },
    });
    expect(context.queues.ai.drain()).toHaveLength(0);
  });

  it("skips legacy sweep for tasks owned by canonical llm jobs", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const taskId = randomUUID();
    const staleTime = new Date(now - 8 * 60_000);

    await seedPatient(patientId);
    await insertTask({
      taskId,
      patientId,
      taskType: "document_summary",
      status: "queued",
      queuedAt: staleTime,
      payload: {
        documentIds: ["doc-1"],
      },
    });
    await context.db.insert(llmJobs).values({
      id: taskId,
      worker: "ai",
      jobType: "document_summary",
      patientId,
      requestedBy: patientId,
      status: "queued",
      phase: "default",
      priority: "interactive",
      attempt: 0,
      maxAttempts: 5,
      sweepAttempts: 0,
      traceId: null,
      idempotencyKey: `sweeper-skip-canonical-${taskId}`,
      payload: JSON.stringify({
        documentIds: ["doc-1"],
      }),
      resultRef: null,
      lastError: null,
      availableAt: staleTime,
      queuedAt: staleTime,
      claimedAt: null,
      leaseExpiresAt: null,
      completedAt: null,
      legacyTable: "ai_tasks",
      legacyJobId: taskId,
      createdAt: staleTime,
      updatedAt: staleTime,
    });

    const result = await sweepStuckAiTasks(context.db, context.queues.ai, {
      nowMs: now,
      skipCanonicalOwned: true,
    });

    const task = await readTask(taskId);
    expect(result).toEqual({ requeued: 0, markedFailed: 0 });
    expect(task?.status).toBe("queued");
    expect(context.queues.ai.drain()).toHaveLength(0);
  });

  it("ignores completed and failed tasks", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const completedTaskId = randomUUID();
    const failedTaskId = randomUUID();

    await seedPatient(patientId);
    await insertTask({
      taskId: completedTaskId,
      patientId,
      status: "completed",
      queuedAt: new Date(now - 30 * 60_000),
      completedAt: new Date(now - 20 * 60_000),
    });
    await insertTask({
      taskId: failedTaskId,
      patientId,
      status: "failed",
      queuedAt: new Date(now - 30 * 60_000),
      completedAt: new Date(now - 20 * 60_000),
    });

    const result = await sweepStuckAiTasks(context.db, context.queues.ai, {
      nowMs: now,
    });

    const completedTask = await readTask(completedTaskId);
    const failedTask = await readTask(failedTaskId);

    expect(result).toEqual({ requeued: 0, markedFailed: 0 });
    expect(completedTask?.status).toBe("completed");
    expect(failedTask?.status).toBe("failed");
    expect(context.queues.ai.drain()).toHaveLength(0);
  });

  it("keeps tasks queued when the re-enqueue send fails", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const taskId = randomUUID();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const queue = {
      send: vi.fn().mockRejectedValue(new Error("queue unavailable")),
    } as unknown as Queue;

    await seedPatient(patientId);
    await insertTask({
      taskId,
      patientId,
      status: "queued",
      queuedAt: new Date(now - 6 * 60_000),
      payload: {
        metadata: { source: "unit-test" },
      },
    });

    try {
      const result = await sweepStuckAiTasks(context.db, queue, {
        nowMs: now,
      });

      const task = await readTask(taskId);

      expect(result).toEqual({ requeued: 0, markedFailed: 0 });
      expect(task?.status).toBe("queued");
      expect(task?.lastError).toBeNull();
      expect(task?.queuedAt?.getTime()).toBeGreaterThanOrEqual(
        now - 6 * 60_000 - 1_000,
      );
      expect(task?.queuedAt?.getTime()).toBeLessThanOrEqual(now - 6 * 60_000);
      expect(readPayload(task?.payload ?? null)).toMatchObject({
        metadata: { source: "unit-test" },
        sweepAttempts: 1,
      });
      expect(queue.send).toHaveBeenCalledTimes(1);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("fails malformed payload rows without overwriting their payload", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const taskId = randomUUID();
    const errorSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await seedPatient(patientId);
    await insertTask({
      taskId,
      patientId,
      status: "queued",
      queuedAt: new Date(now - 6 * 60_000),
      rawPayload: "{not-json",
    });

    try {
      const result = await sweepStuckAiTasks(context.db, context.queues.ai, {
        nowMs: now,
      });

      const task = await readTask(taskId);

      expect(result).toEqual({ requeued: 0, markedFailed: 1 });
      expect(task?.status).toBe("failed");
      expect(task?.lastError).toContain("invalid payload");
      expect(task?.payload).toBe("{not-json");
      expect(context.queues.ai.drain()).toHaveLength(0);
    } finally {
      errorSpy.mockRestore();
    }
  });
});
