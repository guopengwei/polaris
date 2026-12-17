import { randomUUID } from "node:crypto";
import deepSearchWorker from "@workers/deep-search";
import * as deepSearchGrounding from "@workers/deep-search/gemini-grounding";
import { createDeepSearchOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { sweepStuckLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import {
  createDeepSearchQueueMessage,
  createLlmJobQueueMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, onTestFinished, vi } from "vitest";
import { deepSearchReports, llmJobs, user } from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
beforeAll(async () => {
  context = await createTestContext({ seed: false });
  (globalThis as any).__CLOUDFLARE_ENV__ = context.env;
});
afterAll(() => {
  delete (globalThis as any).__CLOUDFLARE_ENV__;
  context.dispose();
});
it("does not publish completed intent for unfinished Deep Search", async () => {
  const round = vi
    .spyOn(deepSearchGrounding, "runDeepSearchRound")
    .mockRejectedValueOnce(new Error("Synthetic provider failure"));
  onTestFinished(() => round.mockRestore());
  const id = randomUUID();
  const patientId = randomUUID();
  const old = new Date(Date.now() - 20 * 60_000);
  await context.db.insert(user).values({
    id: patientId,
    email: `${patientId}@example.test`,
    name: "Review",
    role: "patient",
    emailVerified: true,
    createdAt: old,
    updatedAt: old,
  });
  const payload = createDeepSearchQueueMessage({
    reportId: id,
    patientId,
    userQuery: "NSCLC evidence",
    contextSummary: "Test patient context",
    language: "en",
  });
  await context.db.insert(deepSearchReports).values({
    id,
    patientId,
    userQuery: "NSCLC evidence",
    status: "processing",
    metadata: JSON.stringify({ attempts: 1 }),
    createdAt: old,
    updatedAt: old,
    startedAt: old,
  });
  await context.db.insert(llmJobs).values({
    id,
    patientId,
    worker: "deep-search",
    jobType: "deep-search",
    status: "queued",
    attempt: 1,
    payload: JSON.stringify(payload),
    dispatchGeneration: 2,
    availableAt: old,
    queuedAt: old,
    createdAt: old,
    updatedAt: old,
  });
  const ack = vi.fn();
  const retry = vi.fn();
  const body = createLlmJobQueueMessage({
    jobId: id,
    worker: "deep-search",
    jobType: "deep-search",
    phase: "default",
    attempt: 1,
    dispatchGeneration: 2,
  });
  await deepSearchWorker.queue(
    {
      queue: "review",
      messages: [
        {
          id: randomUUID(),
          body,
          attempts: 1,
          timestamp: new Date(),
          ack,
          retry,
        },
      ],
    } as any,
    { ...context.env, GROUNDED_EVIDENCE_V1_DEEP_SEARCH: "true" },
    { waitUntil() {}, passThroughOnException() {} } as any,
  );
  const job = await context.db.query.llmJobs.findFirst({
    where: eq(llmJobs.id, id),
  });
  const report = await context.db.query.deepSearchReports.findFirst({
    where: eq(deepSearchReports.id, id),
  });
  expect(round).toHaveBeenCalledOnce();
  expect(job?.terminalOutcome).not.toBe('{"status":"completed"}');
  expect(report?.fullReport).toBeNull();
  await expect(
    sweepStuckLlmJobs(context.db, { send: vi.fn() } as any, {
      worker: "deep-search",
      ownerTerminalizer: createDeepSearchOwnerTerminalizer(context.db),
      nowMs: Date.now() + 20 * 60_000,
    }),
  ).resolves.toBeDefined();
});

import { markPdfFailed } from "@workers/pdf/data-loaders";
import { createReportPdfQueueMessage } from "@workers/shared/queues";
import { consumeCurrentTrialCandidateAssessment } from "@workers/trial-matcher/current-assessment-consumer";

const assessmentMock = vi.hoisted(() => ({ generate: vi.fn() }));
vi.mock("~/lib/services/trial-candidate-assessment-request.server", () => ({
  generateCurrentTrialCandidateAssessmentForPatient: assessmentMock.generate,
}));
it("preserves a newer assessment claim after an old exception", async () => {
  const id = randomUUID();
  const patientId = randomUUID();
  const now = new Date();
  await context.db.insert(user).values({
    id: patientId,
    email: `${patientId}@example.test`,
    name: "Review",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(llmJobs).values({
    id,
    patientId,
    worker: "trial-matcher",
    jobType: "trial-candidate-assessment",
    payload: JSON.stringify({
      expectedSnapshotId: "snapshot",
      admissionId: "admission",
      admissionEvidenceDigest: "digest",
      runtime: {},
    }),
    status: "queued",
    availableAt: now,
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  assessmentMock.generate.mockImplementationOnce(async () => {
    // Model expiration/sweep/claim while the first invocation is waiting for its provider.
    await context.db
      .update(llmJobs)
      .set({ attempt: 2, traceId: "new-owner", status: "processing" })
      .where(eq(llmJobs.id, id));
    throw new Error("snapshot-changed");
  });
  const ack = vi.fn();
  const retry = vi.fn();
  await consumeCurrentTrialCandidateAssessment({
    db: context.db,
    env: context.env,
    message: {
      id: randomUUID(),
      body: {},
      attempts: 1,
      timestamp: now,
      ack,
      retry,
    } as any,
    canonicalMessage: createLlmJobQueueMessage({
      jobId: id,
      worker: "trial-matcher",
      jobType: "trial-candidate-assessment",
      phase: "default",
      attempt: 0,
      dispatchGeneration: 1,
    }),
    metrics: { record: vi.fn() },
    requestId: "review",
  });
  expect(
    await context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, id) }),
  ).toMatchObject({ attempt: 2, status: "processing", traceId: "new-owner" });
});
it("preserves a successful PDF key after a late failure", async () => {
  const id = randomUUID();
  const patientId = randomUUID();
  const now = new Date();
  await context.db.insert(user).values({
    id: patientId,
    email: `${patientId}@example.test`,
    name: "Review",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(deepSearchReports).values({
    id,
    patientId,
    userQuery: "evidence",
    status: "completed",
    fullReport: "finished",
    pdfKey: "reports/success.pdf",
    createdAt: now,
    updatedAt: now,
  });
  await markPdfFailed(
    context.env,
    createReportPdfQueueMessage({
      reportId: id,
      patientId,
      reportType: "deep-search",
      language: "en",
    }),
  );
  expect(
    await context.db.query.deepSearchReports.findFirst({
      where: eq(deepSearchReports.id, id),
    }),
  ).toMatchObject({ pdfKey: "reports/success.pdf" });
});

import { createTrialMatcherOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { createSingleTrialAssessmentQueueMessage } from "@workers/shared/queues";
import trialWorker from "@workers/trial-matcher";

it("terminalizes single-trial failures without a nonexistent batch owner", async () => {
  const id = randomUUID();
  const patientId = randomUUID();
  const now = new Date();
  await context.db.insert(user).values({
    id: patientId,
    email: `${patientId}@example.test`,
    name: "Review",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  const payload = createSingleTrialAssessmentQueueMessage({
    jobId: id,
    patientId,
    trialId: randomUUID(),
    nctId: "NCT12345678",
    requestedBy: patientId,
    contextHash: "missing-context",
    language: "en",
  });
  await context.db.insert(llmJobs).values({
    id,
    patientId,
    worker: "trial-matcher",
    jobType: "single-trial-assessment",
    payload: JSON.stringify(payload),
    status: "queued",
    availableAt: now,
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  const body = createLlmJobQueueMessage({
    jobId: id,
    worker: "trial-matcher",
    jobType: "single-trial-assessment",
    phase: "default",
    attempt: 0,
    dispatchGeneration: 1,
  });
  const ack = vi.fn();
  const retry = vi.fn();
  await trialWorker.queue(
    {
      queue: "review",
      messages: [
        { id: randomUUID(), body, attempts: 1, timestamp: now, ack, retry },
      ],
    } as any,
    { ...context.env, LLM_JOB_RUNTIME_V2_TRIAL_MATCHER: "true" } as any,
    { waitUntil() {}, passThroughOnException() {} } as any,
  );
  const job = await context.db.query.llmJobs.findFirst({
    where: eq(llmJobs.id, id),
  });
  expect(job?.status).toBe("failed");
  expect(JSON.parse(job?.terminalOutcome ?? "{}")).toMatchObject({
    status: "failed",
  });
  expect(ack).toHaveBeenCalled();
  await expect(
    sweepStuckLlmJobs(context.db, { send: vi.fn() } as any, {
      worker: "trial-matcher",
      ownerTerminalizer: createTrialMatcherOwnerTerminalizer(context.db),
      nowMs: Date.now() + 20 * 60_000,
    }),
  ).resolves.toBeDefined();
});

import {
  patientContextSnapshots,
  patientSnapshotHeads,
} from "~/lib/database/schema";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";
import { schedulePatientEducationJob } from "~/lib/services/pro-reports.server";

it("pins patient education to the authoritative snapshot head", async () => {
  const patientId = randomUUID();
  const a = randomUUID();
  const b = randomUUID();
  const old = new Date(Date.now() - 60_000);
  const now = new Date();
  await context.db.insert(user).values({
    id: patientId,
    email: `${patientId}@example.test`,
    name: "Review",
    role: "admin",
    isProfessional: true,
    emailVerified: true,
    createdAt: old,
    updatedAt: old,
  });
  for (const [id, at] of [
    [a, old],
    [b, now],
  ] as const)
    await context.db.insert(patientContextSnapshots).values({
      id,
      patientId,
      snapshotLevel: "full",
      inputHash: id,
      documentCount: 0,
      summary: `snapshot ${id}`,
      generatedAt: at,
      lastAccessedAt: at,
      createdAt: at,
    });
  await context.db
    .insert(patientSnapshotHeads)
    .values({ patientId, snapshotId: a, revision: 3 });
  expect((await getLatestPatientSnapshot(context.db, patientId))?.id).toBe(a);
  const jobId = await schedulePatientEducationJob(context.env, {
    patientId,
    userId: patientId,
    userRole: "admin",
    language: "en",
  });
  const job = await context.db.query.llmJobs.findFirst({
    where: eq(llmJobs.id, jobId),
  });
  expect(JSON.parse(job?.payload ?? "{}")).toMatchObject({
    snapshotId: a,
    snapshotHash: a,
  });
});

import { markGuidelineJobFailure } from "@workers/guideline/persistence";
import { createGuidelineOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { terminalizeLlmJob } from "@workers/shared/llm-jobs/runtime";
import { guidelineJobs } from "~/lib/database/schema";

it("fences legacy owner writes from stale canonical attempts", async () => {
  const id = randomUUID();
  const patientId = randomUUID();
  const now = new Date();
  await context.db.insert(user).values({
    id: patientId,
    email: `${patientId}@example.test`,
    name: "Review",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(guidelineJobs).values({
    id,
    patientId,
    type: "recommendation",
    status: "processing",
    attempts: 2,
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(llmJobs).values({
    id,
    patientId,
    worker: "guideline",
    jobType: "recommendation",
    status: "processing",
    attempt: 2,
    traceId: "new-owner",
    availableAt: now,
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  const oldJob = {
    ...(await context.db.query.guidelineJobs.findFirst({
      where: eq(guidelineJobs.id, id),
    }))!,
    attempts: 1,
  };
  // Same ordering as guideline/index.ts:375-414.
  await markGuidelineJobFailure(
    {
      env: context.env,
      executionGuard: { jobId: id, attempt: 1, traceId: "old-owner" },
    } as any,
    oldJob,
    new Error("old attempt failed"),
    { retry: false },
    "recommendation",
  );
  expect(
    await terminalizeLlmJob(context.db, {
      jobId: id,
      attempt: 1,
      traceId: "old-owner",
      owner: createGuidelineOwnerTerminalizer(context.db),
      outcome: { status: "failed", code: "old attempt failed" },
    }),
  ).toBe(false);
  expect(
    await context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, id) }),
  ).toMatchObject({ status: "processing", attempt: 2 });
  expect(
    await context.db.query.guidelineJobs.findFirst({
      where: eq(guidelineJobs.id, id),
    }),
  ).toMatchObject({ status: "processing", attempts: 2 });
});
