import worker from "@workers/deep-search";
import { DEEP_SEARCH_ATTEMPT_BUDGET_MS } from "@workers/deep-search/gemini-grounding";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import {
  createDeepSearchQueueMessage,
  createLlmJobQueueMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { deepSearchReports, llmJobs, user } from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };
const patientId = "research-patient";
const reportId = "research-report";
const payload = createDeepSearchQueueMessage({
  patientId,
  reportId,
  userQuery: "Synthetic evidence query",
});
const envelope = createLlmJobQueueMessage({
  worker: "deep-search",
  jobType: "deep-search",
  jobId: reportId,
  attempt: 0,
  phase: "default",
});
const execution = {
  waitUntil() {},
  passThroughOnException() {},
} as unknown as ExecutionContext;
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  runtime.__CLOUDFLARE_ENV__ = context.env;
  await context.db.insert(user).values({
    id: patientId,
    name: "Test",
    email: "test@example.invalid",
    role: "patient",
    emailVerified: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  await context.db.insert(deepSearchReports).values({
    id: reportId,
    patientId,
    userQuery: payload.userQuery,
    status: "completed",
    fullReport: "Verified research artifact.",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  await createLlmJob(context.db, {
    worker: "deep-search",
    jobType: "deep-search",
    id: reportId,
    patientId,
    payload,
    maxAttempts: 3,
  });
});
afterEach(() => {
  delete runtime.__CLOUDFLARE_ENV__;
  context.dispose();
});
async function deliver(attempts = 1) {
  const ack = vi.fn();
  const retry = vi.fn();
  const batch = {
    queue: "research",
    messages: [
      {
        body: envelope,
        id: "delivery",
        attempts,
        ack,
        retry,
        timestamp: new Date(),
      },
    ],
    ackAll() {},
    retryAll() {},
  } as unknown as MessageBatch<unknown>;
  await worker.queue(batch, context.env, execution);
  return { ack, retry };
}
const readJob = () =>
  context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, reportId) });

it("retries a stalled V3 search without publishing a report or PDF", async () => {
  Object.assign(context.env, { GROUNDED_EVIDENCE_V1_DEEP_SEARCH: "true" });
  await context.db
    .update(deepSearchReports)
    .set({
      promptVersion: 3,
      status: "queued",
      fullReport: null,
    })
    .where(eq(deepSearchReports.id, reportId));
  await context.db
    .update(llmJobs)
    .set({
      payload: JSON.stringify({
        ...payload,
        promptVersion: 3,
        userQuery: "Synthetic evidence query for lung cancer",
        contextSummary: "Synthetic lung cancer context",
      }),
    })
    .where(eq(llmJobs.id, reportId));
  vi.useFakeTimers();
  let started!: () => void;
  const collecting = new Promise<void>((resolve) => {
    started = resolve;
  });
  const fetcher = vi.spyOn(globalThis, "fetch").mockImplementation(() => {
    started();
    return new Promise<Response>(() => {});
  });
  try {
    const pending = deliver();
    await Promise.race([
      collecting,
      pending.then(() => {
        throw new Error("Deep Search completed before starting collection");
      }),
    ]);
    await vi.advanceTimersByTimeAsync(DEEP_SEARCH_ATTEMPT_BUDGET_MS);
    const delivery = await pending;
    expect(fetcher.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    expect(delivery.retry).toHaveBeenCalledWith({ delaySeconds: 15 });
    expect(delivery.ack).not.toHaveBeenCalled();
    expect(await readJob()).toMatchObject({ status: "queued", attempt: 1 });
    expect(await context.db.query.deepSearchReports.findFirst()).toMatchObject({
      status: "queued",
      fullReport: null,
      citationCount: 0,
    });
    expect(context.queues.pdf.drain()).toEqual([]);
  } finally {
    fetcher.mockRestore();
    vi.useRealTimers();
  }
});

it("defers early delivery without consuming an attempt, then acknowledges terminal repeats", async () => {
  await context.db
    .update(llmJobs)
    .set({ availableAt: new Date(Date.now() + 120_000) })
    .where(eq(llmJobs.id, reportId));
  const early = await deliver();
  expect(early.retry).toHaveBeenCalledWith({
    delaySeconds: expect.any(Number),
  });
  expect(early.ack).not.toHaveBeenCalled();
  expect(await readJob()).toMatchObject({ status: "queued", attempt: 0 });
  await context.db
    .update(llmJobs)
    .set({ availableAt: new Date(0) })
    .where(eq(llmJobs.id, reportId));
  expect((await deliver()).ack).toHaveBeenCalledOnce();
  expect((await deliver()).ack).toHaveBeenCalledOnce();
  expect(await readJob()).toMatchObject({ status: "completed", attempt: 1 });
  expect(context.queues.pdf.drain()).toEqual([]);
  expect(
    (await context.db.query.deepSearchReports.findFirst())?.fullReport,
  ).toBe("Verified research artifact.");
});

it("keeps the full-report completion check and historic broker-count backoff", async () => {
  await context.db
    .update(deepSearchReports)
    .set({ fullReport: null })
    .where(eq(deepSearchReports.id, reportId));
  const delivery = await deliver(5);
  expect(delivery.ack).not.toHaveBeenCalled();
  expect(delivery.retry).toHaveBeenCalledWith({ delaySeconds: 60 });
  expect(await readJob()).toMatchObject({
    status: "queued",
    attempt: 1,
    terminalOutcome: null,
  });
});

it("keeps a completed terminal intent recoverable after a database failure", async () => {
  context.sqlite.exec(
    "CREATE TRIGGER fail_final BEFORE UPDATE OF status ON llm_jobs WHEN NEW.status='completed' BEGIN SELECT RAISE(ABORT,'write unavailable'); END;",
  );
  await expect(deliver()).rejects.toThrow();
  expect(await readJob()).toMatchObject({
    status: "processing",
    attempt: 1,
    terminalOutcome: '{"status":"completed"}',
  });
  context.sqlite.exec("DROP TRIGGER fail_final");
  const event = {
    scheduledTime: Date.now() + 20 * 60_000,
    cron: "*/10 * * * *",
    noRetry() {},
  } as ScheduledEvent;
  await worker.scheduled(event, context.env, execution);
  expect(await readJob()).toMatchObject({ status: "completed", attempt: 1 });
  expect((await deliver()).ack).toHaveBeenCalledOnce();
  expect(context.queues.deepSearch.drain()).toEqual([]);
});
