import { randomUUID } from "node:crypto";
import { consumeLlmJobDelivery } from "@workers/shared/llm-jobs/delivery";
import { createSecondOpinionOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import { sweepStuckLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { finalizeJobPayment } from "@workers/shared/payment";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import {
  creditBalances,
  creditTransactions,
  guidelineJobs,
  llmJobs,
  user,
} from "~/lib/database/schema";
import { processJobPayment } from "~/lib/services/payment-gate.server";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };
const jobId = "opinion-job";
const patientId = "opinion-patient";
const message = createLlmJobQueueMessage({
  jobId,
  worker: "second-opinion",
  jobType: "second-opinion",
  phase: "default",
  attempt: 0,
  traceId: randomUUID(),
});
const readJob = () =>
  context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, jobId) });
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  runtime.__CLOUDFLARE_ENV__ = context.env;
  const now = new Date();
  await context.db.insert(user).values({
    id: patientId,
    name: "Synthetic patient",
    email: "fixture@example.invalid",
    emailVerified: true,
    role: "patient",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(creditBalances).values({
    userId: patientId,
    balance: CREDITS_PER_ANALYSIS,
    reservedBalance: 0,
    lifetimePurchased: CREDITS_PER_ANALYSIS,
    lifetimeUsed: 0,
    freeTrialUsed: 200,
    createdAt: now,
    updatedAt: now,
  });
  expect(
    (await processJobPayment(patientId, "patient", jobId, "second_opinion"))
      .canProceed,
  ).toBe(true);
  await context.db.insert(guidelineJobs).values({
    id: jobId,
    type: "second-opinion",
    patientId,
    status: "processing",
    language: "en",
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await createLlmJob(context.db, {
    id: jobId,
    worker: "second-opinion",
    jobType: "second-opinion",
    patientId,
    legacyJobId: jobId,
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  delete runtime.__CLOUDFLARE_ENV__;
  context.dispose();
});

function deliver(
  execute: Parameters<typeof consumeLlmJobDelivery>[3]["execute"],
  delivery = { ack: vi.fn(), retry: vi.fn() },
) {
  return consumeLlmJobDelivery(context.db, delivery, message, {
    worker: "second-opinion",
    leaseMs: 60_000,
    retryDelaySeconds: 15,
    owner: createSecondOpinionOwnerTerminalizer(context.db),
    execute,
  });
}

it("recovers a failed owner write through the sweeper and refunds only once", async () => {
  const execute = vi.fn(async () => ({
    status: "failed" as const,
    code: "invalid_response",
  }));
  const delivery = { ack: vi.fn(), retry: vi.fn() };
  context.sqlite.exec(
    `CREATE TRIGGER fail_owner BEFORE UPDATE OF status ON guideline_jobs WHEN NEW.status='failed' BEGIN SELECT RAISE(ABORT,'owner unavailable'); END;`,
  );
  await expect(deliver(execute, delivery)).rejects.toThrow();
  expect(delivery.ack).not.toHaveBeenCalled();
  expect(await readJob()).toMatchObject({
    status: "processing",
    terminalOutcome: JSON.stringify({
      status: "failed",
      code: "invalid_response",
    }),
  });
  context.sqlite.exec("DROP TRIGGER fail_owner");
  await sweepStuckLlmJobs(context.db, context.queues.ai, {
    worker: "second-opinion",
    nowMs: Date.now() + 120_000,
    ownerTerminalizer: createSecondOpinionOwnerTerminalizer(context.db),
  });
  await deliver(execute, delivery);
  expect(execute).toHaveBeenCalledOnce();
  expect(delivery.ack).toHaveBeenCalledOnce();
  expect(await readJob()).toMatchObject({ status: "failed", attempt: 1 });
  expect(await context.db.query.guidelineJobs.findFirst()).toMatchObject({
    status: "failed",
  });
  expect(
    (await context.db.select().from(creditTransactions))
      .map((row) => row.type)
      .sort(),
  ).toEqual(["refund", "reservation"]);
});

it("preserves a settled charge and publishes an artifact only once across terminal redelivery", async () => {
  await finalizeJobPayment(context.db, jobId, "second_opinion", true);
  const before = await context.db.select().from(creditTransactions);
  const afterCommit = vi.fn(async () => {
    expect((await readJob())?.status).toBe("completed");
  });
  const execute = vi.fn(async () => {
    await context.db
      .update(guidelineJobs)
      .set({ status: "completed", resultId: "immutable-report" })
      .where(eq(guidelineJobs.id, jobId));
    return { status: "completed" as const, afterCommit };
  });
  const delivery = { ack: vi.fn(), retry: vi.fn() };
  await deliver(execute, delivery);
  await deliver(execute, delivery);
  expect(delivery.ack).toHaveBeenCalledTimes(2);
  expect(execute).toHaveBeenCalledOnce();
  expect(afterCommit).toHaveBeenCalledOnce();
  expect(await context.db.select().from(creditTransactions)).toEqual(before);
  expect(await context.db.query.guidelineJobs.findFirst()).toMatchObject({
    resultId: "immutable-report",
  });
});

it("skips publication after a newer attempt takes over", async () => {
  const afterCommit = vi.fn();
  const delivery = { ack: vi.fn(), retry: vi.fn() };
  await deliver(async (job) => {
    await context.db
      .update(llmJobs)
      .set({ attempt: job.attempt + 1, traceId: randomUUID() })
      .where(eq(llmJobs.id, jobId));
    return { status: "completed", afterCommit };
  }, delivery);
  expect(delivery.ack).toHaveBeenCalledOnce();
  expect(afterCommit).not.toHaveBeenCalled();
  expect(await readJob()).toMatchObject({
    attempt: 2,
    status: "processing",
    terminalOutcome: null,
  });
});

it("suppresses an old attempt's completion hook after a newer attempt already finalized", async () => {
  const afterCommit = vi.fn();
  const delivery = { ack: vi.fn(), retry: vi.fn() };
  await deliver(async (job) => {
    await context.db
      .update(llmJobs)
      .set({
        attempt: job.attempt + 1,
        status: "completed",
        traceId: null,
        terminalOutcome: '{"status":"completed"}',
      })
      .where(eq(llmJobs.id, jobId));
    return { status: "completed", afterCommit };
  }, delivery);
  expect(afterCommit).not.toHaveBeenCalled();
  expect(delivery.ack).toHaveBeenCalledOnce();
});

it("renews a long-running execution's lease until the family work returns", async () => {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
  let markStarted!: () => void;
  let release!: () => void;
  const started = new Promise<void>((resolve) => {
    markStarted = resolve;
  });
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  try {
    const consumption = deliver(async () => {
      markStarted();
      await waiting;
      return { status: "retry", code: "temporary", delaySeconds: 15 };
    });
    await started;
    const first = await readJob();
    await vi.advanceTimersByTimeAsync(30_000);
    const renewed = await readJob();
    expect(renewed?.leaseExpiresAt?.getTime()).toBe(
      (first?.leaseExpiresAt?.getTime() ?? 0) + 30_000,
    );
    release();
    await consumption;
    expect(await readJob()).toMatchObject({
      status: "queued",
      attempt: 1,
      leaseExpiresAt: null,
    });
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    release();
    vi.useRealTimers();
  }
});
