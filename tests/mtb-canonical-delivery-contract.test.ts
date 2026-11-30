import worker from "@workers/molecular-tumor-board";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  aiTasks,
  llmJobs,
  molecularTumorBoardReports,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };
const patientId = "board-patient";
const jobId = "board-report";
const envelope = createLlmJobQueueMessage({
  worker: "molecular-tumor-board",
  jobType: "molecular_tumor_board",
  jobId,
  attempt: 0,
  phase: "default",
});
const execution = {
  waitUntil() {},
  passThroughOnException() {},
} as unknown as ExecutionContext;
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  Object.assign(context.env, {
    LLM_JOB_RUNTIME_V2_MTB: "true",
    MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED: "false",
  });
  runtime.__CLOUDFLARE_ENV__ = context.env;
  const now = new Date();
  await context.db.insert(user).values({
    id: patientId,
    name: "Test",
    email: "board@example.invalid",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(aiTasks).values({
    id: jobId,
    patientId,
    taskType: "molecular_tumor_board",
    status: "queued",
    queuedAt: now,
    updatedAt: now,
  });
  await context.db.insert(molecularTumorBoardReports).values({
    id: jobId,
    patientId,
    pathologyDocumentId: "pathology",
    genomicsDocumentId: "genomics",
    inputHash: "synthetic",
    agent: "test",
    status: "queued",
    createdAt: now,
    updatedAt: now,
  });
  await createLlmJob(context.db, {
    worker: "molecular-tumor-board",
    jobType: "molecular_tumor_board",
    id: jobId,
    patientId,
    payload: { language: "en" },
    maxAttempts: 3,
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  delete runtime.__CLOUDFLARE_ENV__;
  context.dispose();
});
async function consume(message = envelope) {
  const ack = vi.fn();
  const retry = vi.fn();
  const batch = {
    queue: "mtb",
    messages: [
      {
        body: message,
        id: "delivery",
        attempts: 1,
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
const read = () =>
  context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, jobId) });

it("defers an early canonical message and discards superseded dispatch generations", async () => {
  await context.db
    .update(llmJobs)
    .set({ availableAt: new Date(Date.now() + 90_000) })
    .where(eq(llmJobs.id, jobId));
  const early = await consume();
  expect(early.retry).toHaveBeenCalledWith({
    delaySeconds: expect.any(Number),
  });
  expect(early.ack).not.toHaveBeenCalled();
  await context.db
    .update(llmJobs)
    .set({ availableAt: new Date(0), dispatchGeneration: 2 })
    .where(eq(llmJobs.id, jobId));
  const stale = await consume({ ...envelope, dispatchGeneration: 1 });
  expect(stale.ack).toHaveBeenCalledOnce();
  expect(stale.retry).not.toHaveBeenCalled();
  expect(await read()).toMatchObject({ status: "queued", attempt: 0 });
});

it("recovers owner failure via cron and repeats the terminal delivery without model or R2 access", async () => {
  const r2 = vi.spyOn(context.env.R2, "get");
  const fetch = vi.spyOn(globalThis, "fetch");
  context.sqlite.exec(
    "CREATE TRIGGER owner_down BEFORE UPDATE OF status ON molecular_tumor_board_reports WHEN NEW.status='failed' BEGIN SELECT RAISE(ABORT,'owner unavailable'); END;",
  );
  await expect(consume()).rejects.toThrow();
  expect(await read()).toMatchObject({
    status: "processing",
    terminalOutcome: JSON.stringify({
      status: "failed",
      code: "mtb_provider_error",
    }),
  });
  context.sqlite.exec("DROP TRIGGER owner_down");
  const event = {
    scheduledTime: Date.now() + 5 * 60 * 60_000,
    cron: "*/10 * * * *",
    noRetry() {},
  } as ScheduledEvent;
  await worker.scheduled(event, context.env, execution);
  expect(await read()).toMatchObject({ status: "failed", attempt: 1 });
  expect(await context.db.query.aiTasks.findFirst()).toMatchObject({
    status: "failed",
  });
  expect(
    await context.db.query.molecularTumorBoardReports.findFirst(),
  ).toMatchObject({ status: "failed" });
  expect((await consume()).ack).toHaveBeenCalledOnce();
  expect(r2).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});
