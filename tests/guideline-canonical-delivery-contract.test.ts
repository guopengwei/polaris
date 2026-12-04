import worker from "@workers/guideline";
import { createGuidelineOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import { sweepStuckLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { analysisArtifactId } from "~/lib/analysis-report/artifact-identity";
import {
  guidelineJobs,
  integrationDeadLetters,
  llmJobs,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
const envHolder = globalThis as typeof globalThis & {
  __CLOUDFLARE_ENV__?: Env;
};
const jobId = "guideline-execution";
const patientId = "guideline-patient";
const artifactId = analysisArtifactId("guideline", jobId);
const envelope = createLlmJobQueueMessage({
  worker: "guideline",
  jobType: "analysis",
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
  context.env.LLM_JOB_RUNTIME_V2_GUIDELINE = "true";
  envHolder.__CLOUDFLARE_ENV__ = context.env;
  const now = new Date();
  await context.db.insert(user).values({
    id: patientId,
    name: "Test",
    email: "fixture@example.invalid",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  // Execution has persisted the owner artifact but canonical settlement has not run yet.
  await context.db.insert(guidelineJobs).values({
    id: jobId,
    type: "analysis",
    patientId,
    contextHash: "snapshot-hash",
    guidelineId: "care-plan",
    language: "en",
    status: "completed",
    resultId: artifactId,
    result: JSON.stringify({ id: artifactId }),
    attempts: 1,
    maxAttempts: 3,
    queuedAt: now,
    completedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await createLlmJob(context.db, {
    worker: "guideline",
    jobType: "analysis",
    id: jobId,
    patientId,
    payload: {
      type: "analysis",
      contextHash: "snapshot-hash",
      guidelineId: "care-plan",
    },
    maxAttempts: 3,
  });
});
afterEach(() => {
  delete envHolder.__CLOUDFLARE_ENV__;
  context.dispose();
});
async function deliver(body: unknown = envelope) {
  const ack = vi.fn();
  const retry = vi.fn();
  const batch = {
    queue: "guideline",
    messages: [
      {
        body,
        id: "guideline-delivery",
        attempts: 1,
        timestamp: new Date(),
        ack,
        retry,
      },
    ],
  } as unknown as MessageBatch<unknown>;
  await worker.queue(batch, context.env, execution);
  return { ack, retry };
}
const readJob = () =>
  context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, jobId) });

it("retries early canonical delivery and only enqueues the immutable PDF once after successful settlement", async () => {
  await context.db
    .update(llmJobs)
    .set({ availableAt: new Date(Date.now() + 60_000) })
    .where(eq(llmJobs.id, jobId));
  const early = await deliver();
  expect(early.ack).not.toHaveBeenCalled();
  expect(early.retry).toHaveBeenCalledWith({
    delaySeconds: expect.any(Number),
  });
  expect(await readJob()).toMatchObject({ status: "queued", attempt: 0 });
  expect(context.queues.pdf.drain()).toHaveLength(0);
  await context.db
    .update(llmJobs)
    .set({ availableAt: new Date(0) })
    .where(eq(llmJobs.id, jobId));
  expect((await deliver()).ack).toHaveBeenCalledOnce();
  expect(await readJob()).toMatchObject({
    status: "completed",
    attempt: 1,
    resultRef: artifactId,
  });
  expect(context.queues.pdf.drain()).toMatchObject([{ reportId: artifactId }]);
  expect((await deliver()).ack).toHaveBeenCalledOnce();
  expect(context.queues.pdf.drain()).toHaveLength(0);
});

it("does not publish a failed artifact or dead letter when canonical settlement cannot persist its intent", async () => {
  await context.db
    .update(guidelineJobs)
    .set({
      status: "queued",
      result: null,
      resultId: null,
      completedAt: null,
      queuedAt: new Date(Date.now() - 20 * 60_000),
    })
    .where(eq(guidelineJobs.id, jobId));
  context.sqlite.exec(`CREATE TRIGGER reject_guideline_intent BEFORE UPDATE OF terminal_outcome ON llm_jobs
    WHEN NEW.terminal_outcome IS NOT NULL BEGIN SELECT RAISE(ABORT, 'interrupted settlement'); END`);
  await expect(deliver()).rejects.toThrow();
  expect(await readJob()).toMatchObject({
    status: "processing",
    terminalOutcome: null,
  });
  expect(await context.db.query.integrationDeadLetters.findMany()).toHaveLength(
    0,
  );
  expect(
    await context.db.query.guidelineJobs.findFirst({
      where: eq(guidelineJobs.id, jobId),
    }),
  ).toMatchObject({ status: "processing" });
  expect(context.queues.pdf.drain()).toHaveLength(0);

  context.sqlite.exec("DROP TRIGGER reject_guideline_intent");
  await context.db
    .update(llmJobs)
    .set({ leaseExpiresAt: new Date(0) })
    .where(eq(llmJobs.id, jobId));
  const reclaimed = await sweepStuckLlmJobs(
    context.db,
    context.env.GUIDELINE_QUEUE,
    {
      worker: "guideline",
      ownerTerminalizer: createGuidelineOwnerTerminalizer(context.db),
    },
  );
  expect(reclaimed.requeued).toBe(1);
  const messages = context.queues.guideline.drain();
  expect(messages).toHaveLength(1);
  expect((await deliver(messages[0])).ack).toHaveBeenCalledOnce();
  expect(await readJob()).toMatchObject({ status: "failed" });
  expect(await context.db.select().from(integrationDeadLetters)).toMatchObject([
    { id: "guideline:" + jobId },
  ]);
  expect(context.queues.pdf.drain()).toHaveLength(0);
});
