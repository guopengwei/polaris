import { randomUUID } from "node:crypto";
import {
  cancelLlmJob,
  claimLlmJob,
  completeLlmJob,
  createLlmJob,
  failLlmJob,
  LlmJobEarlyDeliveryError,
  rescheduleLlmJob,
  terminalizeLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { createMetricsDispatcher } from "@workers/shared/metrics";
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

import { createTestContext } from "../utils/test-env";

describe("shared llm job runtime contract", () => {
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
    await context.db.delete(llmJobs).run();
    context.metrics.drain();
  });

  async function seedPatient(patientId: string) {
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "LLM Job Runtime Patient",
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

  async function readJob(jobId: string) {
    const [job] = await context.db
      .select()
      .from(llmJobs)
      .where(eq(llmJobs.id, jobId))
      .limit(1);
    return job;
  }

  async function createQueuedJob(patientId: string, jobId = randomUUID()) {
    const now = new Date();
    await createLlmJob(context.db, {
      id: jobId,
      worker: "ai",
      jobType: "document_summary",
      patientId,
      requestedBy: patientId,
      phase: "default",
      priority: "interactive",
      maxAttempts: 5,
      idempotencyKey: `llm-runtime-${jobId}`,
      payload: { source: "unit-test" },
      availableAt: now,
      queuedAt: now,
      legacyTable: "ai_tasks",
      legacyJobId: jobId,
    });
    return jobId;
  }

  async function claimJob(jobId: string) {
    return claimLlmJob(context.db, {
      jobId,
      worker: "ai",
      traceId: randomUUID(),
      leaseMs: 5 * 60_000,
      nowMs: Date.now(),
      ownerTerminalizer: {
        async complete() {
          return { repaired: false };
        },
        async fail() {
          return { repaired: true };
        },
      },
    });
  }

  it("creates the canonical llm job row", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await createQueuedJob(patientId, jobId);

    const job = await readJob(jobId);

    expect(job?.id).toBe(jobId);
    expect(job?.worker).toBe("ai");
    expect(job?.jobType).toBe("document_summary");
    expect(job?.status).toBe("queued");
    expect(job?.attempt).toBe(0);
    expect(job?.traceId).toBeNull();
  });

  it("claims queued jobs into processing state", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await createQueuedJob(patientId, jobId);

    const claimed = await claimJob(jobId);
    const job = await readJob(jobId);

    expect(claimed).not.toBeNull();
    expect(claimed?.job.id).toBe(jobId);
    expect(claimed?.job.status).toBe("processing");
    expect(claimed?.job.attempt).toBe(1);
    expect(claimed?.job.traceId).toBeTruthy();
    expect(job?.status).toBe("processing");
    expect(job?.attempt).toBe(1);
  });

  it("fails an exhausted queued job without exceeding its attempt budget", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await createLlmJob(context.db, {
      id: jobId,
      worker: "ai",
      jobType: "document_summary",
      patientId,
      requestedBy: patientId,
      maxAttempts: 3,
      attempt: 3,
      availableAt: new Date(),
      queuedAt: new Date(),
    });

    const claimed = await claimJob(jobId);
    const job = await readJob(jobId);

    expect(claimed?.kind).toBe("exhausted");
    expect(job?.status).toBe("failed");
    expect(job?.attempt).toBe(3);
    expect(job?.lastError).toBe("attempt_budget_exhausted");
  });

  it("claims a continuation without consuming the attempt budget", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await createLlmJob(context.db, {
      id: jobId,
      worker: "ai",
      jobType: "document_summary",
      patientId,
      requestedBy: patientId,
      phase: "continuation",
      maxAttempts: 3,
      attempt: 3,
      availableAt: new Date(),
      queuedAt: new Date(),
    });

    const claimed = await claimLlmJob(context.db, {
      jobId,
      worker: "ai",
      traceId: randomUUID(),
      leaseMs: 60_000,
      consumeAttempt: false,
    });

    expect(claimed?.job).toMatchObject({
      status: "processing",
      attempt: 3,
    });
    expect(await readJob(jobId)).toMatchObject({
      status: "processing",
      attempt: 3,
    });
  });

  it("rejects early delivery with the canonical remaining retry delay", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const nowMs = Date.parse("2026-08-14T12:00:00.000Z");
    await seedPatient(patientId);
    await createLlmJob(context.db, {
      id: jobId,
      worker: "ai",
      jobType: "document_summary",
      patientId,
      maxAttempts: 3,
      availableAt: new Date(nowMs + 60_000),
      queuedAt: new Date(nowMs),
    });

    const claim = claimLlmJob(context.db, {
      jobId,
      worker: "ai",
      traceId: randomUUID(),
      leaseMs: 60_000,
      nowMs,
    });
    await expect(claim).rejects.toMatchObject({
      name: LlmJobEarlyDeliveryError.name,
      retryDelaySeconds: 60,
    });
    expect((await readJob(jobId))?.status).toBe("queued");
  });

  it("rejects early delivery before settling an exhausted queued job", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const nowMs = Date.parse("2026-08-14T12:00:00.000Z");
    await seedPatient(patientId);
    await createLlmJob(context.db, {
      id: jobId,
      worker: "ai",
      jobType: "document_summary",
      patientId,
      maxAttempts: 3,
      attempt: 3,
      availableAt: new Date(nowMs + 60_000),
      queuedAt: new Date(nowMs),
    });

    const claim = claimLlmJob(context.db, {
      jobId,
      worker: "ai",
      traceId: randomUUID(),
      leaseMs: 60_000,
      nowMs,
    });
    await expect(claim).rejects.toMatchObject({
      name: LlmJobEarlyDeliveryError.name,
      retryDelaySeconds: 60,
    });
    expect(await readJob(jobId)).toMatchObject({
      status: "queued",
      attempt: 3,
    });
  });

  it("completes only when attempt and traceId both match", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await createQueuedJob(patientId, jobId);

    const claimed = await claimJob(jobId);
    expect(claimed).not.toBeNull();

    const staleCompletion = await completeLlmJob(context.db, {
      jobId,
      attempt: (claimed?.job.attempt ?? 0) + 1,
      traceId: claimed?.job.traceId ?? randomUUID(),
      resultRef: "r2://llm-jobs/runtime/stale",
    });
    const staleCompletionWrongTraceId = await completeLlmJob(context.db, {
      jobId,
      attempt: claimed?.job.attempt ?? 0,
      traceId: randomUUID(),
      resultRef: "r2://llm-jobs/runtime/stale-trace",
    });
    const completed = await completeLlmJob(context.db, {
      jobId,
      attempt: claimed?.job.attempt ?? 0,
      traceId: claimed?.job.traceId ?? randomUUID(),
      resultRef: "r2://llm-jobs/runtime/success",
    });
    const job = await readJob(jobId);

    expect(staleCompletion).toBe(false);
    expect(staleCompletionWrongTraceId).toBe(false);
    expect(completed).toBe(true);
    expect(job?.status).toBe("completed");
    expect(job?.completedAt).not.toBeNull();
  });

  it("fails only when attempt and traceId both match", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await createQueuedJob(patientId, jobId);

    const claimed = await claimJob(jobId);
    expect(claimed).not.toBeNull();

    const staleFailure = await failLlmJob(context.db, {
      jobId,
      attempt: claimed?.job.attempt ?? 0,
      traceId: randomUUID(),
      error: "stale failure write should be skipped",
    });
    const staleFailureWrongAttempt = await failLlmJob(context.db, {
      jobId,
      attempt: (claimed?.job.attempt ?? 0) + 1,
      traceId: claimed?.job.traceId ?? randomUUID(),
      error: "stale failure wrong attempt should be skipped",
    });
    const failed = await failLlmJob(context.db, {
      jobId,
      attempt: claimed?.job.attempt ?? 0,
      traceId: claimed?.job.traceId ?? randomUUID(),
      error: "runtime failure",
    });
    const job = await readJob(jobId);

    expect(staleFailure).toBe(false);
    expect(staleFailureWrongAttempt).toBe(false);
    expect(failed).toBe(true);
    expect(job?.status).toBe("failed");
    expect(job?.lastError).toContain("runtime failure");
  });

  it("returns false for stale guarded writes and leaves state unchanged", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await createQueuedJob(patientId, jobId);

    const claimed = await claimJob(jobId);
    expect(claimed).not.toBeNull();

    const staleWrite = await completeLlmJob(context.db, {
      jobId,
      attempt: claimed?.job.attempt ?? 0,
      traceId: randomUUID(),
      resultRef: "r2://llm-jobs/runtime/stale-guard",
    });
    const job = await readJob(jobId);

    expect(staleWrite).toBe(false);
    expect(job?.status).toBe("processing");
    expect(job?.completedAt).toBeNull();
  });

  it("reschedules by clearing claim fields and preserving incremented attempt", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const nextAvailableAt = new Date(Date.now() + 2 * 60_000);

    await seedPatient(patientId);
    await createQueuedJob(patientId, jobId);

    const claimed = await claimJob(jobId);
    expect(claimed).not.toBeNull();

    const rescheduled = await rescheduleLlmJob(context.db, {
      jobId,
      attempt: claimed?.job.attempt ?? 0,
      traceId: claimed?.job.traceId ?? randomUUID(),
      availableAt: nextAvailableAt,
      error: "retry later",
    });
    const job = await readJob(jobId);

    expect(rescheduled).toBe(true);
    expect(job?.status).toBe("queued");
    expect(job?.attempt).toBe(claimed?.job.attempt);
    expect(job?.traceId).toBeNull();
    expect(job?.claimedAt).toBeNull();
    expect(job?.leaseExpiresAt).toBeNull();
    expect(
      Math.abs((job?.availableAt?.getTime() ?? 0) - nextAvailableAt.getTime()),
    ).toBeLessThan(1_000);
  });

  it("advances the attempt when rescheduling a failed continuation", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await createQueuedJob(patientId, jobId);
    const claimed = await claimJob(jobId);
    expect(claimed?.job.attempt).toBe(1);

    const rescheduled = await rescheduleLlmJob(context.db, {
      jobId,
      attempt: claimed?.job.attempt ?? 0,
      traceId: claimed?.job.traceId ?? randomUUID(),
      availableAt: new Date(),
      error: "retry continuation",
      incrementAttempt: true,
    });

    expect(rescheduled).toBe(true);
    expect(await readJob(jobId)).toMatchObject({
      status: "queued",
      attempt: 2,
    });
  });

  it("queues a new phase and dispatch generation under one attempt fence", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await createQueuedJob(patientId, jobId);

    const claimed = await claimJob(jobId);
    expect(claimed).not.toBeNull();

    const staleAdvance = await rescheduleLlmJob(context.db, {
      jobId,
      attempt: (claimed?.job.attempt ?? 0) + 1,
      traceId: claimed?.job.traceId ?? randomUUID(),
      availableAt: new Date(),
      continuationPhase: "stale_phase",
    });
    const advanced = await rescheduleLlmJob(context.db, {
      jobId,
      attempt: claimed?.job.attempt ?? 0,
      traceId: claimed?.job.traceId ?? randomUUID(),
      availableAt: new Date(),
      continuationPhase: "gemini_extraction",
    });
    const job = await readJob(jobId);

    expect(staleAdvance).toBe(false);
    expect(advanced).toBe(true);
    expect(job).toMatchObject({
      status: "queued",
      phase: "gemini_extraction",
      dispatchGeneration: (claimed?.job.dispatchGeneration ?? 0) + 1,
      queueEnqueuedAt: null,
      dispatchPendingAt: expect.any(Date),
      traceId: null,
    });
  });

  it("skips stale completion after the job is reclaimed", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await createQueuedJob(patientId, jobId);

    const firstClaim = await claimJob(jobId);
    expect(firstClaim).not.toBeNull();

    await rescheduleLlmJob(context.db, {
      jobId,
      attempt: firstClaim?.job.attempt ?? 0,
      traceId: firstClaim?.job.traceId ?? randomUUID(),
      availableAt: new Date(),
      error: "reclaim for retry",
    });

    const reclaimed = await claimJob(jobId);
    expect(reclaimed).not.toBeNull();

    const completed = await completeLlmJob(context.db, {
      jobId: firstClaim?.job.id ?? jobId,
      attempt: firstClaim?.job.attempt ?? 0,
      traceId: firstClaim?.job.traceId ?? randomUUID(),
      resultRef: "r2://llm-jobs/runtime/stale-after-reclaim",
    });
    const job = await readJob(jobId);

    expect(completed).toBe(false);
    expect(job?.status).toBe("processing");
    expect(job?.attempt).toBe(reclaimed?.job.attempt);
    expect(job?.traceId).toBe(reclaimed?.job.traceId);
  });

  it("cancels processing jobs, mirrors the cancellation, and records metrics", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const onCanceled = vi.fn();
    const metrics = createMetricsDispatcher({
      dataset: context.metrics,
      scope: "ai",
    });

    await seedPatient(patientId);
    await createQueuedJob(patientId, jobId);

    const claimed = await claimJob(jobId);
    expect(claimed).not.toBeNull();

    const canceled = await cancelLlmJob(
      context.db,
      {
        jobId,
        attempt: claimed?.job.attempt ?? 0,
        traceId: claimed?.job.traceId ?? randomUUID(),
        reason: "user requested stop",
      },
      {
        metrics,
        mirror: {
          onCanceled,
        },
      },
    );
    const job = await readJob(jobId);
    const metricPoints = context.metrics.drain();

    expect(canceled).toBe(true);
    expect(job?.status).toBe("canceled");
    expect(job?.lastError).toBe("user requested stop");
    expect(job?.completedAt).not.toBeNull();
    expect(job?.traceId).toBeNull();
    expect(onCanceled).toHaveBeenCalledTimes(1);
    expect(onCanceled).toHaveBeenCalledWith(
      expect.objectContaining({
        job: expect.objectContaining({
          id: jobId,
          status: "canceled",
        }),
      }),
    );
    expect(
      metricPoints.some(
        (point) => point.indexes?.[0] === "ai:llm_job.canceled",
      ),
    ).toBe(true);
  });

  it("keeps canonical state claimable until owner terminalization succeeds", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    await seedPatient(patientId);
    await createQueuedJob(patientId, jobId);
    const claimed = await claimJob(jobId);
    if (!claimed || claimed.kind !== "claimed" || !claimed.job.traceId) {
      throw new Error("Expected claimed job");
    }
    const metrics = createMetricsDispatcher({
      dataset: context.metrics,
      scope: "ai",
    });
    const ownerFailure = new Error("owner write unavailable");

    await expect(
      terminalizeLlmJob(
        context.db,
        {
          jobId,
          attempt: claimed.job.attempt,
          traceId: claimed.job.traceId,
          owner: {
            complete: vi.fn().mockRejectedValue(ownerFailure),
            fail: vi.fn(),
          },
          outcome: { status: "completed" },
        },
        { metrics },
      ),
    ).rejects.toBe(ownerFailure);
    expect(await readJob(jobId)).toMatchObject({ status: "processing" });

    await expect(
      terminalizeLlmJob(
        context.db,
        {
          jobId,
          attempt: claimed.job.attempt,
          traceId: claimed.job.traceId,
          owner: {
            complete: vi.fn().mockResolvedValue({ repaired: true }),
            fail: vi.fn(),
          },
          outcome: { status: "completed", resultRef: "result:test" },
        },
        { metrics },
      ),
    ).resolves.toBe(true);
    expect(await readJob(jobId)).toMatchObject({
      status: "completed",
      resultRef: "result:test",
    });
    const names = context.metrics.drain().map((point) => point.indexes?.[0]);
    expect(names).toContain("ai:llm_job.terminal_sync_failed");
    expect(names).toContain("ai:llm_job.owner_state_repaired");
    expect(names).toContain("ai:llm_job.terminalized");
  });
});
