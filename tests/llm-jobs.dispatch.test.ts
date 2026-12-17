import { randomUUID } from "node:crypto";
import {
  dispatchLlmJob,
  recoverPendingLlmJobDispatches,
} from "@workers/shared/llm-jobs/dispatch";
import {
  claimLlmJob,
  createLlmJob,
  rescheduleLlmJob,
} from "@workers/shared/llm-jobs/runtime";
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

describe("durable LLM job dispatch", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  afterAll(() => {
    context.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(llmJobs).run();
    await context.db.delete(user).run();
    context.queues.ai.drain();
  });

  async function createPatientAndJob(at: Date) {
    const patientId = randomUUID();
    const jobId = randomUUID();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Dispatch Test Patient",
      preferredLanguage: null,
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: at,
      updatedAt: at,
    });
    await createLlmJob(context.db, {
      id: jobId,
      worker: "ai",
      jobType: "admin_clinical_summary",
      patientId,
      requestedBy: patientId,
      payload: { snapshotId: randomUUID() },
      availableAt: at,
      queuedAt: at,
      createdAt: at,
      updatedAt: at,
    });
    return { jobId, patientId };
  }

  it("dispatches the original phase of a previously accepted row", async () => {
    const now = new Date();
    const { jobId } = await createPatientAndJob(now);
    await context.db
      .update(llmJobs)
      .set({ phase: "historical-phase" })
      .where(eq(llmJobs.id, jobId));
    await dispatchLlmJob(
      context.db,
      context.queues.ai,
      { jobId, worker: "ai" },
      { nowMs: now.getTime() },
    );
    expect(context.queues.ai.drain()).toEqual([
      expect.objectContaining({
        phase: "historical-phase",
        dispatchGeneration: 1,
      }),
    ]);
  });

  it("sends a delayed continuation once, keeps its due time, and does not need a sweep", async () => {
    const at = new Date("2026-08-30T09:08:00.000Z");
    const due = new Date(at.getTime() + 15000);
    const { jobId } = await createPatientAndJob(due);
    const target = { jobId, worker: "ai" as const };
    const send = vi.spyOn(context.queues.ai, "send");
    try {
      expect(
        (
          await dispatchLlmJob(context.db, context.queues.ai, target, {
            nowMs: at.getTime(),
          })
        ).disposition,
      ).toBe("not_dispatchable");
      const options = { nowMs: at.getTime(), scheduleFor: due };
      expect(
        (await dispatchLlmJob(context.db, context.queues.ai, target, options))
          .disposition,
      ).toBe("enqueued");
      expect(
        (await dispatchLlmJob(context.db, context.queues.ai, target, options))
          .disposition,
      ).toBe("already_enqueued");
      expect(send).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ jobId, dispatchGeneration: 1 }),
        { delaySeconds: 15 },
      );
      expect(
        (
          await context.db.query.llmJobs.findFirst({
            where: eq(llmJobs.id, jobId),
          })
        )?.availableAt,
      ).toEqual(due);
    } finally {
      send.mockRestore();
    }
  });

  it("recovers a job when execution stops after persistence but before queue delivery", async () => {
    const createdAt = new Date("2026-08-30T09:08:00.000Z");
    const { jobId } = await createPatientAndJob(createdAt);
    const unavailableQueue = {
      async send() {
        throw new Error("queue temporarily unavailable");
      },
    } as unknown as Queue;

    const firstDispatch = await dispatchLlmJob(
      context.db,
      unavailableQueue,
      { jobId, worker: "ai" },
      { nowMs: createdAt.getTime() },
    );

    expect(firstDispatch.disposition).toBe("pending_recovery");

    const recovered = await recoverPendingLlmJobDispatches(
      context.db,
      context.queues.ai,
      { worker: "ai", nowMs: createdAt.getTime() + 31_000 },
    );
    const [message] = context.queues.ai.drain();

    expect(recovered).toEqual({ scanned: 1, enqueued: 1, pending: 0 });
    expect(message).toMatchObject({
      jobId,
      worker: "ai",
      dispatchGeneration: 1,
    });
  });

  it("lets receipt confirm delivery when the producer acknowledgement write was lost", async () => {
    const createdAt = new Date("2026-08-30T09:08:00.000Z");
    const { jobId } = await createPatientAndJob(createdAt);
    const result = await dispatchLlmJob(
      context.db,
      context.queues.ai,
      { jobId, worker: "ai" },
      { nowMs: createdAt.getTime() },
    );

    const claimed = await claimLlmJob(context.db, {
      jobId,
      worker: "ai",
      traceId: "dispatch-receipt-trace",
      dispatchGeneration: result.job.dispatchGeneration,
      leaseMs: 60_000,
      nowMs: createdAt.getTime() + 1_000,
    });

    expect(claimed?.job.status).toBe("processing");
    expect(claimed?.job.queueEnqueuedAt?.toISOString()).toBe(
      "2026-08-30T09:08:00.000Z",
    );
    expect(claimed?.job.dispatchPendingAt).toBeNull();
  });

  it("rejects a delayed message from an older dispatch generation", async () => {
    const createdAt = new Date("2026-08-30T09:08:00.000Z");
    const { jobId } = await createPatientAndJob(createdAt);
    const first = await dispatchLlmJob(
      context.db,
      context.queues.ai,
      { jobId, worker: "ai" },
      { nowMs: createdAt.getTime() },
    );
    const firstClaim = await claimLlmJob(context.db, {
      jobId,
      worker: "ai",
      traceId: "first-generation-trace",
      dispatchGeneration: first.job.dispatchGeneration,
      leaseMs: 60_000,
      nowMs: createdAt.getTime() + 1_000,
    });
    expect(firstClaim).not.toBeNull();

    await rescheduleLlmJob(context.db, {
      jobId,
      attempt: firstClaim?.job.attempt ?? 1,
      traceId: "first-generation-trace",
      availableAt: new Date(createdAt.getTime() + 2_000),
      nowMs: createdAt.getTime() + 2_000,
      continuationPhase: "next_phase",
      error: "retryable_failure",
    });
    const staleClaim = await claimLlmJob(context.db, {
      jobId,
      worker: "ai",
      traceId: "stale-generation-trace",
      dispatchGeneration: first.job.dispatchGeneration,
      leaseMs: 60_000,
      nowMs: createdAt.getTime() + 3_000,
    });

    expect(staleClaim?.kind).toBe("not-claimable");
  });
});
