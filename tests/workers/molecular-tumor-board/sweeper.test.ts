import { randomUUID } from "node:crypto";
import {
  STALE_MOLECULAR_TUMOR_BOARD_TASK_ERROR,
  sweepStuckMolecularTumorBoardTasks,
} from "@workers/molecular-tumor-board/sweeper";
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
  aiTasks,
  llmJobs,
  molecularTumorBoardReports,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "../../utils/test-env";

const MOLECULAR_TUMOR_BOARD_TASK_TYPE = "molecular_tumor_board";

describe("molecular tumor board stuck-job sweeper", () => {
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
    context.queues.molecularTumorBoard.drain();
    await context.db.delete(molecularTumorBoardReports).run();
    await context.db.delete(aiTasks).run();
    await context.db.delete(llmJobs).run();
  });

  async function seedPatient(
    patientId: string,
    preferredLanguage?: string | null,
  ) {
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "MTB Sweeper Patient",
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
    taskId?: string;
    patientId: string;
    status: "queued" | "processing" | "completed" | "failed";
    reportStatus?: "queued" | "processing" | "completed" | "failed";
    attempts?: number;
    payload?: Record<string, unknown>;
    rawPayload?: string | null;
    queuedAt: Date;
    startedAt?: Date | null;
    completedAt?: Date | null;
  }) {
    const taskId = input.taskId ?? randomUUID();
    const now = input.startedAt ?? input.queuedAt;

    await context.db.insert(aiTasks).values({
      id: taskId,
      patientId: input.patientId,
      taskType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
      status: input.status,
      priority: "interactive",
      attempts: input.attempts ?? 0,
      lastError: null,
      idempotencyKey: randomUUID(),
      payload:
        input.rawPayload === undefined
          ? JSON.stringify(
              input.payload ?? {
                agent: "gemini-3.1-pro-preview",
                promptVersion: 5,
                language: "en",
                sourceDocuments: {
                  pathologyDocumentId: "pathology-1",
                  genomicsDocumentId: "genomics-1",
                },
              },
            )
          : input.rawPayload,
      traceId: null,
      queuedAt: input.queuedAt,
      startedAt: input.startedAt ?? null,
      completedAt: input.completedAt ?? null,
      updatedAt: now,
    });

    await context.db.insert(molecularTumorBoardReports).values({
      id: taskId,
      patientId: input.patientId,
      pathologyDocumentId: "pathology-1",
      genomicsDocumentId: "genomics-1",
      inputHash: randomUUID(),
      status: input.reportStatus ?? input.status,
      agent: "gemini-3.1-pro-preview",
      language: "en",
      promptVersion: 5,
      startedAt: input.startedAt ?? null,
      completedAt: input.completedAt ?? null,
      createdAt: input.queuedAt,
      updatedAt: now,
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

  async function readReport(taskId: string) {
    const [report] = await context.db
      .select()
      .from(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.id, taskId))
      .limit(1);
    return report;
  }

  function readPayload(payload: string | null) {
    return payload ? (JSON.parse(payload) as Record<string, unknown>) : null;
  }

  it("re-queues stale queued MTB tasks and resets attempts", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const taskId = randomUUID();

    await seedPatient(patientId, "fr");
    await insertTask({
      taskId,
      patientId,
      status: "queued",
      attempts: 2,
      queuedAt: new Date(now - 6 * 60_000),
    });

    const result = await sweepStuckMolecularTumorBoardTasks(
      context.db,
      context.queues.molecularTumorBoard,
      {
        nowMs: now,
      },
    );

    const task = await readTask(taskId);
    const report = await readReport(taskId);
    const [message] = context.queues.molecularTumorBoard.drain() as Array<{
      taskId: string;
      patientId: string;
      language?: string;
      action: string;
    }>;

    expect(result).toEqual({ requeued: 1, markedFailed: 0 });
    expect(task?.status).toBe("queued");
    expect(task?.attempts).toBe(0);
    expect(task?.startedAt).toBeNull();
    expect(readPayload(task?.payload ?? null)).toMatchObject({
      language: "en",
      sweepAttempts: 1,
      sourceDocuments: {
        pathologyDocumentId: "pathology-1",
        genomicsDocumentId: "genomics-1",
      },
    });
    expect(report?.status).toBe("queued");
    expect(report?.startedAt).toBeNull();
    expect(message).toEqual({
      taskId,
      patientId,
      language: "en",
      action: "start",
    });
  });

  it("re-queues stale processing MTB tasks", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const taskId = randomUUID();

    await seedPatient(patientId);
    await insertTask({
      taskId,
      patientId,
      status: "processing",
      reportStatus: "processing",
      attempts: 3,
      queuedAt: new Date(now - 70 * 60_000),
      startedAt: new Date(now - 55 * 60_000),
    });

    const result = await sweepStuckMolecularTumorBoardTasks(
      context.db,
      context.queues.molecularTumorBoard,
      {
        nowMs: now,
        maxProcessingStalenessMs: 50 * 60_000,
      },
    );

    const task = await readTask(taskId);
    const report = await readReport(taskId);

    expect(result).toEqual({ requeued: 1, markedFailed: 0 });
    expect(task?.status).toBe("queued");
    expect(task?.attempts).toBe(0);
    expect(task?.startedAt).toBeNull();
    expect(report?.status).toBe("queued");
    expect(report?.startedAt).toBeNull();
    expect(context.queues.molecularTumorBoard.drain()).toHaveLength(1);
  });

  it("marks MTB tasks failed after the sweep retry cap", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const taskId = randomUUID();

    await seedPatient(patientId);
    await insertTask({
      taskId,
      patientId,
      status: "queued",
      queuedAt: new Date(now - 6 * 60_000),
      payload: {
        agent: "gemini-3.1-pro-preview",
        promptVersion: 5,
        language: "en",
        sweepAttempts: 3,
        sourceDocuments: {
          pathologyDocumentId: "pathology-1",
          genomicsDocumentId: "genomics-1",
        },
      },
    });

    const result = await sweepStuckMolecularTumorBoardTasks(
      context.db,
      context.queues.molecularTumorBoard,
      {
        nowMs: now,
      },
    );

    const task = await readTask(taskId);
    const report = await readReport(taskId);

    expect(result).toEqual({ requeued: 0, markedFailed: 1 });
    expect(task?.status).toBe("failed");
    expect(task?.lastError).toContain(STALE_MOLECULAR_TUMOR_BOARD_TASK_ERROR);
    expect(report?.status).toBe("failed");
    expect(report?.lastError).toContain(STALE_MOLECULAR_TUMOR_BOARD_TASK_ERROR);
    expect(context.queues.molecularTumorBoard.drain()).toHaveLength(0);
  });

  it("marks malformed payload rows failed without overwriting payload", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const taskId = randomUUID();
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await seedPatient(patientId);
    await insertTask({
      taskId,
      patientId,
      status: "queued",
      queuedAt: new Date(now - 6 * 60_000),
      rawPayload: "{not-json",
    });

    try {
      const result = await sweepStuckMolecularTumorBoardTasks(
        context.db,
        context.queues.molecularTumorBoard,
        {
          nowMs: now,
        },
      );

      const task = await readTask(taskId);
      const report = await readReport(taskId);

      expect(result).toEqual({ requeued: 0, markedFailed: 1 });
      expect(task?.status).toBe("failed");
      expect(task?.payload).toBe("{not-json");
      expect(report?.status).toBe("failed");
      expect(context.queues.molecularTumorBoard.drain()).toHaveLength(0);
    } finally {
      warnSpy.mockRestore();
    }
  });

  it("leaves fresh MTB tasks untouched", async () => {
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

    const result = await sweepStuckMolecularTumorBoardTasks(
      context.db,
      context.queues.molecularTumorBoard,
      {
        nowMs: now,
      },
    );

    const task = await readTask(taskId);
    const report = await readReport(taskId);

    expect(result).toEqual({ requeued: 0, markedFailed: 0 });
    expect(task?.status).toBe("queued");
    expect(report?.status).toBe("queued");
    expect(context.queues.molecularTumorBoard.drain()).toHaveLength(0);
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
      status: "queued",
      queuedAt: staleTime,
    });
    await context.db.insert(llmJobs).values({
      id: taskId,
      worker: "molecular-tumor-board",
      jobType: "molecular_tumor_board",
      patientId,
      requestedBy: patientId,
      status: "queued",
      phase: "default",
      priority: "interactive",
      attempt: 0,
      maxAttempts: 5,
      sweepAttempts: 0,
      traceId: null,
      idempotencyKey: `mtb-sweeper-skip-canonical-${taskId}`,
      payload: JSON.stringify({
        language: "en",
        sourceDocuments: {
          pathologyDocumentId: "pathology-1",
          genomicsDocumentId: "genomics-1",
        },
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

    const result = await sweepStuckMolecularTumorBoardTasks(
      context.db,
      context.queues.molecularTumorBoard,
      {
        nowMs: now,
        skipCanonicalOwned: true,
      },
    );

    const task = await readTask(taskId);
    const report = await readReport(taskId);
    expect(result).toEqual({ requeued: 0, markedFailed: 0 });
    expect(task?.status).toBe("queued");
    expect(report?.status).toBe("queued");
    expect(context.queues.molecularTumorBoard.drain()).toHaveLength(0);
  });

  it("keeps stale queued MTB tasks available for the next sweep when send fails", async () => {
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
    });

    try {
      const result = await sweepStuckMolecularTumorBoardTasks(
        context.db,
        queue,
        {
          nowMs: now,
        },
      );

      const task = await readTask(taskId);
      const report = await readReport(taskId);

      expect(result).toEqual({ requeued: 0, markedFailed: 0 });
      expect(task?.status).toBe("queued");
      expect(task?.attempts).toBe(0);
      expect(task?.queuedAt?.getTime()).toBeGreaterThanOrEqual(
        now - 6 * 60_000 - 1_000,
      );
      expect(task?.queuedAt?.getTime()).toBeLessThanOrEqual(now - 6 * 60_000);
      expect(report?.status).toBe("queued");
      expect(
        queue.send as unknown as ReturnType<typeof vi.fn>,
      ).toHaveBeenCalledTimes(1);
    } finally {
      errorSpy.mockRestore();
    }
  });
});
