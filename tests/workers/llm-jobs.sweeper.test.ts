import { randomUUID } from "node:crypto";
import { sweepStuckLlmJobs } from "@workers/shared/llm-jobs/sweeper";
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
  analysisReportUpgradeGrants,
  llmJobs,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "../utils/test-env";

describe("shared llm job sweeper", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const ownerTerminalizer = {
    async complete() {
      return { repaired: false };
    },
    async fail() {
      return { repaired: true };
    },
  };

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
    await context.db.delete(analysisReportUpgradeGrants).run();
    await context.db.delete(llmJobs).run();
  });

  async function seedPatient(patientId: string) {
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "LLM Job Sweeper Patient",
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

  async function insertJob(input: {
    patientId: string;
    jobId?: string;
    worker?: string;
    jobType?: string;
    status: "queued" | "processing" | "completed" | "failed" | "canceled";
    attempt?: number;
    maxAttempts?: number;
    sweepAttempts?: number;
    traceId?: string | null;
    availableAt: Date;
    queuedAt: Date;
    claimedAt?: Date | null;
    leaseExpiresAt?: Date | null;
  }) {
    const now = input.queuedAt;
    const jobId = input.jobId ?? randomUUID();

    await context.db.insert(llmJobs).values({
      id: jobId,
      worker: input.worker ?? "ai",
      jobType: input.jobType ?? "document_summary",
      patientId: input.patientId,
      requestedBy: input.patientId,
      status: input.status,
      phase: "default",
      priority: "interactive",
      attempt: input.attempt ?? 0,
      maxAttempts: input.maxAttempts ?? 5,
      sweepAttempts: input.sweepAttempts ?? 0,
      traceId: input.traceId ?? null,
      idempotencyKey: `llm-sweeper-${jobId}`,
      payload: JSON.stringify({ source: "unit-test" }),
      resultRef: null,
      lastError: null,
      availableAt: input.availableAt,
      queuedAt: input.queuedAt,
      claimedAt: input.claimedAt ?? null,
      leaseExpiresAt: input.leaseExpiresAt ?? null,
      completedAt: null,
      legacyTable: null,
      legacyJobId: null,
      createdAt: now,
      updatedAt: now,
    });

    return jobId;
  }

  async function readJob(jobId: string) {
    const [job] = await context.db
      .select()
      .from(llmJobs)
      .where(eq(llmJobs.id, jobId))
      .limit(1);
    return job;
  }

  it("re-enqueues stale queued jobs", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const jobId = randomUUID();
    const staleTime = new Date(now - 6 * 60_000);

    await seedPatient(patientId);
    await insertJob({
      jobId,
      patientId,
      status: "queued",
      queuedAt: staleTime,
      availableAt: staleTime,
    });

    const result = await sweepStuckLlmJobs(context.db, context.queues.ai, {
      worker: "ai",
      nowMs: now,
      maxQueuedStalenessMs: 5 * 60_000,
      maxSweepAttempts: 3,
      ownerTerminalizer,
    });

    const job = await readJob(jobId);
    const message = assertLlmJobQueueMessage(context.queues.ai.drain()[0]);

    expect(result).toEqual({ requeued: 1, markedFailed: 0 });
    expect(job?.status).toBe("queued");
    expect(job?.sweepAttempts).toBe(1);
    expect(message.jobId).toBe(jobId);
    expect(message.worker).toBe("ai");
    expect(message.jobType).toBe("document_summary");
  });

  it("reclaims stale processing jobs back to queued", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const jobId = randomUUID();
    const staleQueuedAt = new Date(now - 20 * 60_000);
    const staleClaimedAt = new Date(now - 12 * 60_000);
    const staleLeaseExpiresAt = new Date(now - 2 * 60_000);

    await seedPatient(patientId);
    await insertJob({
      jobId,
      patientId,
      status: "processing",
      attempt: 1,
      traceId: randomUUID(),
      queuedAt: staleQueuedAt,
      availableAt: staleQueuedAt,
      claimedAt: staleClaimedAt,
      leaseExpiresAt: staleLeaseExpiresAt,
    });

    const result = await sweepStuckLlmJobs(context.db, context.queues.ai, {
      worker: "ai",
      nowMs: now,
      maxProcessingStalenessMs: 5 * 60_000,
      maxSweepAttempts: 3,
      ownerTerminalizer,
    });

    const job = await readJob(jobId);

    expect(result).toEqual({ requeued: 1, markedFailed: 0 });
    expect(job?.status).toBe("queued");
    expect(job?.claimedAt).toBeNull();
    expect(job?.leaseExpiresAt).toBeNull();
    expect(job?.sweepAttempts).toBe(1);
    expect(context.queues.ai.drain()).toHaveLength(1);
  });

  it("does not reclaim a processing job with an active lease", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const jobId = randomUUID();
    const staleTime = new Date(now - 20 * 60_000);

    await seedPatient(patientId);
    await insertJob({
      jobId,
      patientId,
      status: "processing",
      attempt: 1,
      traceId: randomUUID(),
      queuedAt: staleTime,
      availableAt: staleTime,
      claimedAt: staleTime,
      leaseExpiresAt: new Date(now + 5 * 60_000),
    });

    const result = await sweepStuckLlmJobs(context.db, context.queues.ai, {
      worker: "ai",
      nowMs: now,
      maxProcessingStalenessMs: 5 * 60_000,
      maxSweepAttempts: 3,
      ownerTerminalizer,
    });

    expect(result).toEqual({ requeued: 0, markedFailed: 0 });
    expect((await readJob(jobId))?.status).toBe("processing");
    expect(context.queues.ai.drain()).toHaveLength(0);
  });

  it("marks stale jobs as failed at the sweep retry cap", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const jobId = randomUUID();
    const staleTime = new Date(now - 6 * 60_000);

    await seedPatient(patientId);
    await insertJob({
      jobId,
      patientId,
      status: "queued",
      sweepAttempts: 3,
      queuedAt: staleTime,
      availableAt: staleTime,
    });

    const result = await sweepStuckLlmJobs(context.db, context.queues.ai, {
      worker: "ai",
      nowMs: now,
      maxQueuedStalenessMs: 5 * 60_000,
      maxSweepAttempts: 3,
      ownerTerminalizer,
    });

    const job = await readJob(jobId);

    expect(result).toEqual({ requeued: 0, markedFailed: 1 });
    expect(job?.status).toBe("failed");
    expect(job?.lastError).toBe("stuck_job_exhausted");
    expect(job?.completedAt).not.toBeNull();
    expect(context.queues.ai.drain()).toHaveLength(0);
  });

  it("releases a free-upgrade grant after terminal sweep failure", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const jobId = randomUUID();
    const staleTime = new Date(now - 6 * 60_000);

    await seedPatient(patientId);
    await insertJob({
      jobId,
      patientId,
      worker: "guideline",
      jobType: "analysis",
      status: "queued",
      sweepAttempts: 3,
      queuedAt: staleTime,
      availableAt: staleTime,
    });
    await context.db.insert(analysisReportUpgradeGrants).values({
      id: randomUUID(),
      patientId,
      actorId: patientId,
      engine: "guideline",
      legacyArtifactId: randomUUID(),
      targetPromptVersion: 2,
      targetSchemaVersion: 2,
      status: "active",
      jobId,
      createdAt: staleTime,
      updatedAt: staleTime,
    });

    const result = await sweepStuckLlmJobs(context.db, context.queues.ai, {
      worker: "guideline",
      nowMs: now,
      maxQueuedStalenessMs: 5 * 60_000,
      maxSweepAttempts: 3,
      ownerTerminalizer,
    });
    const [grant] = await context.db
      .select()
      .from(analysisReportUpgradeGrants)
      .limit(1);

    expect(result.markedFailed).toBe(1);
    expect(grant?.status).toBe("active");
    expect(grant?.jobId).toBeNull();
    expect(grant?.lastError).toBe("stuck_job_exhausted");
  });

  it("keeps rows queued for the next sweep when queue send fails", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const jobId = randomUUID();
    const staleTime = new Date(now - 6 * 60_000);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const queue = {
      send: vi.fn().mockRejectedValue(new Error("queue unavailable")),
    } as unknown as Queue;

    await seedPatient(patientId);
    await insertJob({
      jobId,
      patientId,
      status: "queued",
      queuedAt: staleTime,
      availableAt: staleTime,
    });

    try {
      const result = await sweepStuckLlmJobs(context.db, queue, {
        worker: "ai",
        nowMs: now,
        maxQueuedStalenessMs: 5 * 60_000,
        maxSweepAttempts: 3,
        ownerTerminalizer,
      });
      const job = await readJob(jobId);

      expect(result).toEqual({ requeued: 0, markedFailed: 0 });
      expect(job?.status).toBe("queued");
      expect(job?.sweepAttempts).toBe(1);
      expect(job?.queuedAt?.getTime()).toBeLessThanOrEqual(
        staleTime.getTime() + 1_000,
      );
      expect(job?.availableAt?.getTime()).toBeLessThanOrEqual(
        staleTime.getTime() + 1_000,
      );
      expect(job?.updatedAt?.getTime()).toBeGreaterThanOrEqual(now - 1_000);
      expect(
        queue.send as unknown as ReturnType<typeof vi.fn>,
      ).toHaveBeenCalledTimes(1);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("clears traceId when reclaiming stale processing jobs", async () => {
    const now = Date.now();
    const patientId = randomUUID();
    const jobId = randomUUID();
    const staleQueuedAt = new Date(now - 15 * 60_000);
    const staleClaimedAt = new Date(now - 11 * 60_000);
    const staleLeaseExpiresAt = new Date(now - 3 * 60_000);

    await seedPatient(patientId);
    await insertJob({
      jobId,
      patientId,
      status: "processing",
      attempt: 2,
      traceId: "stale-processing-trace",
      queuedAt: staleQueuedAt,
      availableAt: staleQueuedAt,
      claimedAt: staleClaimedAt,
      leaseExpiresAt: staleLeaseExpiresAt,
    });

    const result = await sweepStuckLlmJobs(context.db, context.queues.ai, {
      worker: "ai",
      nowMs: now,
      maxProcessingStalenessMs: 5 * 60_000,
      maxSweepAttempts: 3,
      ownerTerminalizer,
    });
    const job = await readJob(jobId);

    expect(result).toEqual({ requeued: 1, markedFailed: 0 });
    expect(job?.status).toBe("queued");
    expect(job?.traceId).toBeNull();
  });
});
