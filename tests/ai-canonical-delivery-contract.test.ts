import aiWorker from "@workers/ai";
import { AiTransportError } from "@workers/ai/errors";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { aiTaskOutputs, aiTasks, llmJobs, user } from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

const provider = vi.hoisted(() => vi.fn());
vi.mock("@workers/ai/adapters/gemini", () => ({
  GeminiAdapter: class {
    generateText = provider;
  },
}));
const jobId = "fixture-document-job";
const patientId = "fixture-patient";
let context: Awaited<ReturnType<typeof createTestContext>>;
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  provider.mockReset().mockResolvedValue({
    text: "Synthetic output",
    cached: false,
    model: "fixture",
    metadata: {},
    cacheKey: "fixture",
  });
  const now = new Date();
  await context.db.insert(user).values({
    id: patientId,
    email: "fixture@example.test",
    name: "Fixture",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(aiTasks).values({
    id: jobId,
    patientId,
    taskType: "document_summary",
    status: "queued",
    queuedAt: now,
    updatedAt: now,
  });
  await context.db.insert(llmJobs).values({
    id: jobId,
    patientId,
    worker: "ai",
    jobType: "document_summary",
    payload: JSON.stringify({ documentIds: [], language: "es" }),
    queuedAt: now,
    availableAt: now,
    updatedAt: now,
    createdAt: now,
  });
});
afterEach(() => context.dispose());
async function deliver() {
  const ack = vi.fn();
  const retry = vi.fn();
  const body = createLlmJobQueueMessage({
    worker: "ai",
    jobId,
    jobType: "document_summary",
    phase: "default",
    attempt: 0,
  });
  await aiWorker.queue(
    {
      queue: "ai",
      messages: [
        { id: "fixture", attempts: 1, timestamp: new Date(), body, ack, retry },
      ],
      ackAll: vi.fn(),
      retryAll: vi.fn(),
    } as unknown as MessageBatch,
    { ...context.env, LLM_JOB_RUNTIME_V2_AI: "true" },
    { waitUntil: vi.fn() } as unknown as ExecutionContext,
  );
  return { ack, retry };
}
it("reschedules transport errors, fences the owner projection and defers early delivery", async () => {
  provider.mockRejectedValueOnce(new AiTransportError("synthetic timeout"));
  const first = await deliver();
  expect(first.retry).toHaveBeenCalledWith({ delaySeconds: 30 });
  expect(first.ack).not.toHaveBeenCalled();
  expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
    status: "queued",
    attempt: 1,
    lastError: "synthetic timeout",
  });
  expect(await context.db.query.aiTasks.findFirst()).toMatchObject({
    status: "queued",
    traceId: null,
    lastError: null,
    startedAt: null,
    completedAt: null,
  });
  const early = await deliver();
  expect(early.retry).toHaveBeenCalledOnce();
  expect(early.ack).not.toHaveBeenCalled();
  expect(provider).toHaveBeenCalledOnce();
  await context.db
    .update(llmJobs)
    .set({ availableAt: new Date(Date.now() - 1_000) })
    .where(eq(llmJobs.id, jobId));
  expect((await deliver()).ack).toHaveBeenCalledOnce();
  expect((await deliver()).ack).toHaveBeenCalledOnce();
  expect(provider).toHaveBeenCalledTimes(2);
  expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
    status: "completed",
    attempt: 2,
  });
  expect(await context.db.select().from(aiTaskOutputs)).toHaveLength(1);
});
it("does not clear a newer owner's projection after a retry transition", async () => {
  context.sqlite.exec(`CREATE TRIGGER simulate_claim AFTER UPDATE OF status ON llm_jobs
 WHEN OLD.status='processing' AND NEW.status='queued'
 BEGIN
   UPDATE llm_jobs SET status='processing', attempt=NEW.attempt+1, trace_id='winning-trace' WHERE id=NEW.id;
   UPDATE ai_tasks SET status='processing', trace_id='winning-trace', started_at=123 WHERE id=NEW.id;
 END;`);
  provider.mockRejectedValueOnce(new AiTransportError("synthetic timeout"));
  await deliver();
  expect(await context.db.query.aiTasks.findFirst()).toMatchObject({
    status: "processing",
    traceId: "winning-trace",
    startedAt: new Date(123000),
  });
});
it("settles a permanent provider failure once and leaves redelivery harmless", async () => {
  provider.mockRejectedValueOnce(new Error("synthetic permanent failure"));
  const result = await deliver();
  expect(result.ack).toHaveBeenCalledOnce();
  expect(result.retry).not.toHaveBeenCalled();
  expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
    status: "failed",
    lastError: "analysis_failed",
  });
  await deliver();
  expect(provider).toHaveBeenCalledOnce();
  expect(await context.db.select().from(aiTaskOutputs)).toHaveLength(0);
});

it("finishes a durable terminal intent after a failed final write without rerunning the provider", async () => {
  context.sqlite.exec(`CREATE TRIGGER fail_terminal BEFORE UPDATE OF status ON llm_jobs WHEN NEW.status='completed'
 BEGIN SELECT RAISE(ABORT,'terminal write unavailable'); END;`);
  await expect(deliver()).rejects.toThrow();
  expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
    status: "processing",
    terminalOutcome: JSON.stringify({ status: "completed" }),
  });
  expect(await context.db.select().from(aiTaskOutputs)).toHaveLength(1);
  context.sqlite.exec("DROP TRIGGER fail_terminal");
  await context.db
    .update(llmJobs)
    .set({ leaseExpiresAt: new Date(Date.now() - 60_000) })
    .where(eq(llmJobs.id, jobId));
  await aiWorker.scheduled(
    { cron: "* * * * *", scheduledTime: Date.now() } as ScheduledEvent,
    { ...context.env, LLM_JOB_RUNTIME_V2_AI: "true" },
    { waitUntil: vi.fn() } as unknown as ExecutionContext,
  );
  expect((await deliver()).ack).toHaveBeenCalledOnce();
  expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
    status: "completed",
  });
  expect(provider).toHaveBeenCalledOnce();
  expect(await context.db.select().from(aiTaskOutputs)).toHaveLength(1);
});
