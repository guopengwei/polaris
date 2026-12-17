import { randomUUID } from "node:crypto";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import trialMatcherWorker from "@workers/trial-matcher";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  llmJobs,
  trialCandidateAssessments,
  user,
} from "~/lib/database/schema";
import * as assessment from "~/lib/services/trial-candidate-assessment-request.server";
import { TRIAL_CANDIDATE_ASSESSMENT_CONTRACT } from "~/lib/trial-candidate-assessment/contracts";
import { createTestContext } from "./utils/test-env";

describe("current candidate assessment canonical queue delivery", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  beforeEach(async () => {
    context = await createTestContext({ seed: false });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    context.dispose();
  });
  async function delivery() {
    const jobId = randomUUID();
    const patientId = randomUUID();
    const traceId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      role: "patient",
      name: "Synthetic patient",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(llmJobs).values({
      id: jobId,
      worker: "trial-matcher",
      jobType: "trial-candidate-assessment",
      phase: "assess",
      priority: "interactive",
      patientId,
      requestedBy: patientId,
      idempotencyKey: jobId,
      traceId,
      status: "queued",
      payload: JSON.stringify({
        patientId,
        expectedSnapshotId: "snapshot-1",
        admissionId: "admission-1",
        admissionEvidenceDigest: "digest-1",
        runtime: { environment: "test" },
      }),
      queuedAt: now,
      availableAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const body = createLlmJobQueueMessage({
      jobId,
      traceId,
      worker: "trial-matcher",
      jobType: "trial-candidate-assessment",
      phase: "assess",
      attempt: 0,
    });
    const ack = vi.fn();
    const retry = vi.fn();
    const run = () =>
      trialMatcherWorker.queue(
        {
          queue: "trial",
          messages: [
            { id: randomUUID(), timestamp: now, body, attempts: 1, ack, retry },
          ],
          ackAll() {},
          retryAll() {},
        } as unknown as MessageBatch<unknown>,
        { ...context.env, LLM_JOB_RUNTIME_V2_TRIAL_MATCHER: "true" },
        {
          waitUntil() {},
          passThroughOnException() {},
        } as unknown as ExecutionContext,
      );
    const read = () =>
      context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, jobId) });
    return { jobId, patientId, now, run, read, ack, retry };
  }
  it("records the published assessment as the canonical result on completion", async () => {
    const task = await delivery();
    const contractVersion = TRIAL_CANDIDATE_ASSESSMENT_CONTRACT;
    const payload = JSON.stringify({
      id: task.jobId,
      patientId: task.patientId,
      snapshotId: "snapshot-1",
      contractVersion,
      lifecycle: "current",
      candidates: [],
      coverage: [],
      patientSnapshot: {},
      registryVersions: [],
    });
    await context.db.insert(trialCandidateAssessments).values({
      id: task.jobId,
      patientId: task.patientId,
      snapshotId: "snapshot-1",
      contractVersion,
      lifecycle: "current",
      payload,
      payloadDigest: await sha256Hex(payload),
      storageFormat: "inline-json/1",
      createdAt: task.now,
    });
    const generate = vi
      .spyOn(assessment, "generateCurrentTrialCandidateAssessmentForPatient")
      .mockImplementation(vi.fn());
    await task.run();
    expect(await task.read()).toMatchObject({
      status: "completed",
      resultRef: task.jobId,
      attempt: 1,
    });
    expect(task.ack).toHaveBeenCalledOnce();
    expect(task.retry).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
  });
  it("settles admission failure and ignores a duplicate terminal delivery", async () => {
    const generate = vi.spyOn(
      assessment,
      "generateCurrentTrialCandidateAssessmentForPatient",
    );
    const task = await delivery();
    await task.run();
    await task.run();
    expect(await task.read()).toMatchObject({
      status: "failed",
      attempt: 1,
      lastError: "trial_assessment_contract_failed",
    });
    expect(generate).toHaveBeenCalledTimes(1);
    expect(task.ack).toHaveBeenCalledTimes(2);
    expect(task.retry).not.toHaveBeenCalled();
  });
  it("reschedules a transient generation failure without acknowledging the attempt", async () => {
    vi.spyOn(
      assessment,
      "generateCurrentTrialCandidateAssessmentForPatient",
    ).mockRejectedValue(new Error("temporary source interruption"));
    const task = await delivery();
    await task.run();
    expect(await task.read()).toMatchObject({
      status: "queued",
      attempt: 1,
      lastError: "current-trial-assessment-transient-failure",
    });
    expect(task.ack).not.toHaveBeenCalled();
    expect(task.retry).toHaveBeenCalledOnce();
  });
  it("keeps the delivery retryable when terminal persistence fails", async () => {
    const task = await delivery();
    context.sqlite.exec(
      `CREATE TRIGGER candidate_terminal_failure BEFORE UPDATE OF status ON llm_jobs WHEN NEW.status='failed' BEGIN SELECT RAISE(ABORT,'synthetic terminal failure'); END;`,
    );
    await task.run();
    expect(task.ack).not.toHaveBeenCalled();
    expect(task.retry).toHaveBeenCalledOnce();
    expect((await task.read())?.status).not.toBe("failed");
  });
});
