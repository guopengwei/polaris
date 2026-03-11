import { randomUUID } from "node:crypto";
import {
  MAX_JOB_LATENCY_MS,
  SECOND_OPINION_MODEL,
} from "@workers/second-opinion/shared";
import { sweepStaleSecondOpinionJobs } from "@workers/second-opinion/sweeper";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  guidelineJobs,
  llmJobs,
  secondOpinionReports,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

describe("second opinion stale-job sweeper", () => {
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
    await context.db.delete(secondOpinionReports).run();
    await context.db.delete(guidelineJobs).run();
    await context.db.delete(llmJobs).run();
  });

  async function seedPatient(patientId: string) {
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Second Opinion Patient",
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

  it("marks stale second-opinion jobs and reports as failed", async () => {
    const now = Date.now();
    const staleQueuedAt = new Date(now - MAX_JOB_LATENCY_MS - 30_000);
    const patientId = randomUUID();
    const guidelineId = "current-care-plan";
    const contextHash = "ctx-stale";
    const questionHash = "qhash-stale";
    const jobId = randomUUID();
    const reportId = randomUUID();

    await seedPatient(patientId);

    await context.db.insert(guidelineJobs).values({
      id: jobId,
      type: "second-opinion",
      patientId,
      guidelineId,
      contextHash,
      questionHash,
      language: "en",
      status: "queued",
      attempts: 3,
      maxAttempts: 5,
      payload: JSON.stringify({ questions: [] }),
      queuedAt: staleQueuedAt,
      createdAt: staleQueuedAt,
      updatedAt: staleQueuedAt,
    });

    await context.db.insert(secondOpinionReports).values({
      id: reportId,
      analysisRunId: null,
      patientId,
      guidelineId,
      contextHash,
      questionHash,
      language: "en",
      questions: JSON.stringify([]),
      report: JSON.stringify(null),
      status: "pending",
      currentStage: "generating_opinion",
      model: SECOND_OPINION_MODEL,
      latencyMs: 0,
      metadata: null,
      generatedAt: staleQueuedAt,
      createdAt: staleQueuedAt,
      updatedAt: staleQueuedAt,
    });

    const result = await sweepStaleSecondOpinionJobs(context.db, {
      nowMs: now,
    });

    const [job] = await context.db
      .select()
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, jobId))
      .limit(1);
    const [report] = await context.db
      .select()
      .from(secondOpinionReports)
      .where(eq(secondOpinionReports.id, reportId))
      .limit(1);

    expect(result.sweptJobs).toBe(1);
    expect(result.reportsMarkedFailed).toBe(1);
    expect(job?.status).toBe("failed");
    expect(job?.lastError).toContain("stale");
    expect(job?.completedAt).not.toBeNull();
    expect(report?.status).toBe("failed");
  });

  it("does not fail fresh jobs within the latency window", async () => {
    const now = Date.now();
    const freshQueuedAt = new Date(now - 60_000);
    const patientId = randomUUID();
    const guidelineId = "current-care-plan";
    const contextHash = "ctx-fresh";
    const questionHash = "qhash-fresh";
    const jobId = randomUUID();
    const reportId = randomUUID();

    await seedPatient(patientId);

    await context.db.insert(guidelineJobs).values({
      id: jobId,
      type: "second-opinion",
      patientId,
      guidelineId,
      contextHash,
      questionHash,
      language: "en",
      status: "queued",
      attempts: 1,
      maxAttempts: 5,
      payload: JSON.stringify({ questions: [] }),
      queuedAt: freshQueuedAt,
      createdAt: freshQueuedAt,
      updatedAt: freshQueuedAt,
    });

    await context.db.insert(secondOpinionReports).values({
      id: reportId,
      analysisRunId: null,
      patientId,
      guidelineId,
      contextHash,
      questionHash,
      language: "en",
      questions: JSON.stringify([]),
      report: JSON.stringify(null),
      status: "pending",
      currentStage: "loading_analysis",
      model: SECOND_OPINION_MODEL,
      latencyMs: 0,
      metadata: null,
      generatedAt: freshQueuedAt,
      createdAt: freshQueuedAt,
      updatedAt: freshQueuedAt,
    });

    const result = await sweepStaleSecondOpinionJobs(context.db, {
      nowMs: now,
    });

    const [job] = await context.db
      .select()
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, jobId))
      .limit(1);
    const [report] = await context.db
      .select()
      .from(secondOpinionReports)
      .where(eq(secondOpinionReports.id, reportId))
      .limit(1);

    expect(result.sweptJobs).toBe(0);
    expect(result.reportsMarkedFailed).toBe(0);
    expect(job?.status).toBe("queued");
    expect(job?.completedAt).toBeNull();
    expect(report?.status).toBe("pending");
  });

  it("skips legacy sweep for second-opinion jobs owned by canonical llm jobs", async () => {
    const now = Date.now();
    const staleQueuedAt = new Date(now - MAX_JOB_LATENCY_MS - 30_000);
    const patientId = randomUUID();
    const guidelineId = "current-care-plan";
    const contextHash = "ctx-canonical";
    const questionHash = "qhash-canonical";
    const jobId = randomUUID();
    const reportId = randomUUID();

    await seedPatient(patientId);

    await context.db.insert(guidelineJobs).values({
      id: jobId,
      type: "second-opinion",
      patientId,
      guidelineId,
      contextHash,
      questionHash,
      language: "en",
      status: "queued",
      attempts: 1,
      maxAttempts: 5,
      payload: JSON.stringify({ questions: [] }),
      queuedAt: staleQueuedAt,
      createdAt: staleQueuedAt,
      updatedAt: staleQueuedAt,
    });

    await context.db.insert(secondOpinionReports).values({
      id: reportId,
      analysisRunId: null,
      patientId,
      guidelineId,
      contextHash,
      questionHash,
      language: "en",
      questions: JSON.stringify([]),
      report: JSON.stringify(null),
      status: "pending",
      currentStage: "loading_analysis",
      model: SECOND_OPINION_MODEL,
      latencyMs: 0,
      metadata: null,
      generatedAt: staleQueuedAt,
      createdAt: staleQueuedAt,
      updatedAt: staleQueuedAt,
    });

    await context.db.insert(llmJobs).values({
      id: jobId,
      worker: "second-opinion",
      jobType: "second-opinion",
      patientId,
      requestedBy: patientId,
      status: "queued",
      phase: "default",
      priority: "interactive",
      attempt: 0,
      maxAttempts: 5,
      sweepAttempts: 0,
      traceId: null,
      idempotencyKey: `second-opinion-sweeper-skip-${jobId}`,
      payload: JSON.stringify({
        guidelineId,
        contextHash,
        questionHash,
        questions: [],
        language: "en",
      }),
      resultRef: null,
      lastError: null,
      availableAt: staleQueuedAt,
      queuedAt: staleQueuedAt,
      claimedAt: null,
      leaseExpiresAt: null,
      completedAt: null,
      legacyTable: "guideline_jobs",
      legacyJobId: jobId,
      createdAt: staleQueuedAt,
      updatedAt: staleQueuedAt,
    });

    const result = await sweepStaleSecondOpinionJobs(context.db, {
      nowMs: now,
      skipCanonicalOwned: true,
    });

    const [job] = await context.db
      .select()
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, jobId))
      .limit(1);
    const [report] = await context.db
      .select()
      .from(secondOpinionReports)
      .where(eq(secondOpinionReports.id, reportId))
      .limit(1);

    expect(result.sweptJobs).toBe(0);
    expect(result.reportsMarkedFailed).toBe(0);
    expect(job?.status).toBe("queued");
    expect(report?.status).toBe("pending");
  });
});
