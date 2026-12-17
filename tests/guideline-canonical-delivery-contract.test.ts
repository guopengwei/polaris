import worker from "@workers/guideline";
import { createGuidelineOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import { sweepStuckLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { analysisArtifactId } from "~/lib/analysis-report/artifact-identity";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  integrationDeadLetters,
  jobPaymentRecords,
  llmJobs,
  patientContextSnapshots,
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

it.each(["delivery", "sweep", "audited repair"])(
  "recovers a persisted final-attempt guideline result through %s",
  async (path) => {
    const now = new Date();
    const stale = new Date(now.getTime() - 60 * 60_000);
    await context.db.insert(patientContextSnapshots).values({
      id: "persisted-snapshot",
      patientId,
      snapshotLevel: "patient",
      inputHash: "snapshot-hash",
      documentCount: 1,
      summary: "fixture",
      generatedAt: stale,
      createdAt: stale,
      lastAccessedAt: stale,
    });
    const owner = await context.db.query.guidelineJobs.findFirst({
      where: eq(guidelineJobs.id, jobId),
    });
    const canonical = await readJob();
    if (!owner || !canonical) throw new Error("Fixture missing");
    await context.db
      .update(guidelineJobs)
      .set({
        promptVersion: canonical.promptVersion,
        schemaVersion: canonical.schemaVersion,
      })
      .where(eq(guidelineJobs.id, jobId));
    await context.db.insert(guidelineAnalysisRuns).values({
      id: artifactId,
      generationKey: artifactId,
      patientId,
      guidelineId: "care-plan",
      snapshotId: "persisted-snapshot",
      contextHash: "snapshot-hash",
      language: "en",
      promptVersion: canonical.promptVersion,
      schemaVersion: canonical.schemaVersion,
      analysis: JSON.stringify({ executiveSummary: "Synthetic result" }),
      status: "completed",
      model: "fixture",
      generatedAt: stale,
      createdAt: stale,
      updatedAt: stale,
    });
    await context.db.insert(jobPaymentRecords).values({
      id: "guideline-payment",
      jobId,
      userId: patientId,
      serviceType: "guideline_analysis",
      paymentStatus: "reserved",
      creditsCharged: 1,
      createdAt: stale,
      updatedAt: stale,
    });
    await context.db
      .update(llmJobs)
      .set({
        status: path === "delivery" ? "queued" : "processing",
        attempt: 3,
        availableAt: stale,
        queuedAt: stale,
        updatedAt: stale,
        leaseExpiresAt: path === "delivery" ? null : stale,
        ...(path === "audited repair"
          ? {
              terminalOutcome: JSON.stringify({
                status: "failed",
                code: "attempt_budget_exhausted",
              }),
            }
          : {}),
      })
      .where(eq(llmJobs.id, jobId));

    if (path === "audited repair") {
      context.sqlite.exec(`INSERT INTO llm_terminal_repairs
      (job_id, previous_outcome, previous_attempt, previous_trace_id, reason, created_at)
      SELECT id,terminal_outcome,attempt,trace_id,'fixture',unixepoch()
      FROM llm_jobs WHERE id='guideline-execution'`);
    }
    const sweep = () =>
      sweepStuckLlmJobs(context.db, context.env.GUIDELINE_QUEUE, {
        worker: "guideline",
        ownerTerminalizer: createGuidelineOwnerTerminalizer(context.db),
      });
    if (path === "delivery")
      expect((await deliver()).ack).toHaveBeenCalledOnce();
    else await sweep();
    expect(await readJob()).toMatchObject({
      status: "completed",
      attempt: 3,
      resultRef: artifactId,
      terminalOutcome: JSON.stringify({
        status: "completed",
        resultRef: artifactId,
      }),
    });
    expect(
      await context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.id, "guideline-payment"),
      }),
    ).toMatchObject({ paymentStatus: "charged" });
    expect(context.queues.pdf.drain()).toMatchObject([
      { reportId: artifactId },
    ]);
    await sweep();
    expect((await deliver()).ack).toHaveBeenCalledOnce();
    expect(context.queues.pdf.drain()).toHaveLength(0);
  },
);
