import { randomUUID } from "node:crypto";
import { reconcileTransitionalJobPayments } from "@workers/shared/payment";
import { assertLlmJobQueueMessage } from "@workers/shared/queues";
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
import {
  clinicalTrialMatches,
  jobPaymentRecords,
  llmJobs,
  patientContextSnapshots,
  patientProfiles,
  patientSelfReports,
  trialMatchingJobs,
  user,
} from "~/lib/database/schema";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import {
  selectedTrialPublication,
  trialRunSelection,
} from "~/lib/services/trial-matching/selection.server";
import {
  triggerSingleTrialAssessment,
  triggerTrialMatchingJob,
} from "~/lib/services/trial-matching.worker.server";
import { serializeTrialRanking } from "~/lib/trial-ranking-evidence";

import { createTestContext } from "./utils/test-env";

describe("trial matching worker service", () => {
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
    const { db } = context;
    await db.delete(jobPaymentRecords).run();
    await db.delete(clinicalTrialMatches).run();
    await db.delete(llmJobs).run();
    await db.delete(trialMatchingJobs).run();
    await db.delete(patientContextSnapshots).run();
    await db.delete(user).run();
    context.queues.trialMatching.drain();
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "false";
    (
      context.env as Env & { ANALYSIS_REPORT_V2_TRIAL_MATCHER?: string }
    ).ANALYSIS_REPORT_V2_TRIAL_MATCHER = "false";
  });

  it.each([
    "no lung cancer",
    "History of lung cancer",
    "Cancer",
    "未见肺癌",
    "肺癌家族史",
  ])(
    "rejects unsupported diagnosis %s before charging",
    async (primaryDiagnosis) => {
      const { db, env } = context;
      const patientId = randomUUID();
      const now = new Date();
      await db.insert(user).values({
        id: patientId,
        name: "Synthetic",
        email: `${patientId}@example.test`,
        emailVerified: true,
        role: "patient",
        createdAt: now,
        updatedAt: now,
      });
      await db.insert(patientProfiles).values({
        patientId,
        primaryDiagnosis,
        createdAt: now,
        updatedAt: now,
      });
      await expect(
        triggerTrialMatchingJob(env, {
          patientId,
          requestedBy: patientId,
          userRole: "patient",
        }),
      ).rejects.toThrow();
      expect(await db.query.jobPaymentRecords.findMany()).toHaveLength(0);
      expect(await db.query.trialMatchingJobs.findMany()).toHaveLength(0);
    },
  );
  it("creates a trial matching job and enqueues a queue message", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Patient Zero",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    const snapshotId = randomUUID();
    const contextHash = "ctx-test";
    await db.insert(patientContextSnapshots).values({
      id: snapshotId,
      patientId,
      snapshotLevel: "patient",
      summary: "Patient with EGFR mutation and Stage II disease.",
      documentIds: JSON.stringify([]),
      documentCount: 0,
      inputHash: contextHash,
      metadata: null,
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });

    // Add a self-report so that buildPatientContext finds content
    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Lung Cancer",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Cough",
      severity: "Mild",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });

    const result = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "admin",
      assessmentLimit: 3,
    });

    expect(result.jobId).toBeDefined();

    const queuedMessages = context.queues.trialMatching.drain();
    expect(queuedMessages).toHaveLength(1);
    const message = queuedMessages[0] as {
      jobId: string;
      patientId: string;
      assessmentLimit: number;
      contextHash: string;
    };
    expect(message.jobId).toBe(result.jobId);
    expect(message.patientId).toBe(patientId);
    expect(message.assessmentLimit).toBe(3);
    // The hash changes because we added a self-report which triggers a fresh snapshot
    expect(message.contextHash).not.toBe(contextHash);

    const job = await db.query.trialMatchingJobs.findFirst({
      where: (jobs, { eq }) => eq(jobs.id, result.jobId),
    });
    expect(job).not.toBeNull();
    expect(job?.patientId).toBe(patientId);
    // The snapshot ID also changes because a new snapshot is created for the new hash
    expect(job?.snapshotId).not.toBe(snapshotId);
    expect(job?.contextHash).toBe(message.contextHash);
    expect(job?.assessmentLimit).toBe(3);
    expect(job?.status).toBe("queued");

    const input = {
      patientId,
      requestedBy: patientId,
      userRole: "admin",
      assessmentLimit: 3,
    };
    await expect(triggerTrialMatchingJob(env, input)).resolves.toEqual({
      jobId: result.jobId,
      paymentRecordId: null,
    });
    await expect(
      triggerTrialMatchingJob(env, {
        ...input,
        searchOverrides: { condition: "Different" },
      }),
    ).rejects.toThrow();
    expect(context.queues.trialMatching.drain()).toHaveLength(0);
    await db.insert(clinicalTrialMatches).values({
      id: randomUUID(),
      patientId,
      resultSetId: result.jobId,
      contextHash: message.contextHash,
      nctId: "NCT00000011",
      trialTitle: "Scoped search",
      decision: "Not Assessed",
      rankingScore: 0,
      matchedAt: now,
      createdAt: now,
    });
    await db
      .update(trialMatchingJobs)
      .set({
        status: "completed",
        startedAt: now,
        completedAt: now,
        matchCount: 1,
      })
      .where(eq(trialMatchingJobs.id, result.jobId));
    await expect(triggerTrialMatchingJob(env, input)).resolves.toEqual({
      jobId: result.jobId,
      paymentRecordId: null,
      cached: true,
    });
    const different = await triggerTrialMatchingJob(env, {
      ...input,
      language: job?.language === "en" ? "zh" : "en",
    });
    expect(different.jobId).not.toBe(result.jobId);
    for (const status of ["completed", "failed"] as const) {
      await db
        .update(trialMatchingJobs)
        .set({
          status,
          completedAt: new Date(now.getTime() + 1000),
          startedAt: now,
        })
        .where(eq(trialMatchingJobs.id, different.jobId));
      const cached = await triggerTrialMatchingJob(env, input);
      expect(cached).toMatchObject({ jobId: result.jobId, cached: true });
      const request = new Request(
        `https://polaris.test/dashboard/trials?trialRun=${cached.jobId}`,
      );
      expect(await trialRunSelection(request, patientId)).toMatchObject({
        job: { id: result.jobId, status: "completed" },
        publishedJob: { id: result.jobId },
      });
      expect(await selectedTrialPublication(request, patientId)).toMatchObject({
        id: result.jobId,
      });
      await expect(
        trialRunSelection(request, "unknown-patient"),
      ).rejects.toMatchObject({ status: 404 });
    }
    expect(context.queues.trialMatching.drain()).toHaveLength(1);
  });

  it("preserves advanced search overrides in queue metadata", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Override Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Lung Cancer",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Fatigue",
      severity: "Mild",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });

    const searchOverrides = {
      condition: "Lung Cancer",
      biomarkers: ["EGFR"],
      mutationKeywords: ["L858R"],
      keywords: ["targeted therapy"],
      negativeKeywords: ["small cell"],
      cancerSubtype: "Non-small cell lung cancer",
      treatmentStatus: "refractory",
      location: "Toronto, Canada",
      therapyFocus: "targeted" as const,
    };

    await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "admin",
      assessmentLimit: 5,
      searchOverrides,
      strictLocation: true,
    });

    const queuedMessages = context.queues.trialMatching.drain();
    expect(queuedMessages).toHaveLength(1);
    const message = queuedMessages[0] as {
      metadata?: {
        strictLocation?: boolean;
        searchOverrides?: Record<string, unknown>;
      };
    };

    expect(message.metadata?.strictLocation).toBe(true);
    expect(message.metadata?.searchOverrides).toEqual(searchOverrides);
  });

  it("does not reuse an unversioned active job for a different search", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const jobId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Active Job Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(trialMatchingJobs).values({
      id: jobId,
      patientId,
      requestedBy: patientId,
      snapshotId: null,
      contextHash: "ctx-active",
      assessmentLimit: 4,
      matchCount: 0,
      status: "queued",
      queuedAt: now,
      traceId: randomUUID(),
      createdAt: now,
      updatedAt: now,
    });

    await expect(
      triggerTrialMatchingJob(env, {
        patientId,
        requestedBy: patientId,
        userRole: "admin",
        assessmentLimit: 8,
      }),
    ).rejects.toThrow();
    expect(context.queues.trialMatching.drain()).toHaveLength(0);

    const jobs = await db.query.trialMatchingJobs.findMany({
      where: (table, { eq }) => eq(table.patientId, patientId),
    });
    expect(jobs).toHaveLength(1);

    const paymentRecords = await db.query.jobPaymentRecords.findMany({
      where: (table, { and, eq }) =>
        and(
          eq(table.userId, patientId),
          eq(table.serviceType, "trial_matcher"),
        ),
    });
    expect(paymentRecords).toHaveLength(0);
  });

  it("does not let a legacy active job satisfy an enhanced request", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const legacyJobId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Versioned Trial Patient",
      emailVerified: true,
      image: null,
      role: "admin",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Lung Cancer",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Cough",
      severity: "Mild",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(trialMatchingJobs).values({
      id: legacyJobId,
      patientId,
      requestedBy: patientId,
      contextHash: "legacy-context",
      assessmentLimit: 4,
      matchCount: 0,
      status: "queued",
      queuedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    (
      env as Env & {
        ANALYSIS_REPORT_V2_TRIAL_MATCHER?: string;
      }
    ).ANALYSIS_REPORT_V2_TRIAL_MATCHER = "true";

    const result = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "admin",
      assessmentLimit: 4,
    });

    expect(result.jobId).not.toBe(legacyJobId);
    const enhanced = await db.query.trialMatchingJobs.findFirst({
      where: (table, { eq }) => eq(table.id, result.jobId),
    });
    expect(enhanced).toMatchObject({
      promptVersion: 4,
      schemaVersion: 2,
    });
    const [message] = context.queues.trialMatching.drain() as Array<{
      promptVersion?: number;
      schemaVersion?: number;
    }>;
    expect(message).toMatchObject({ promptVersion: 4, schemaVersion: 2 });
  });

  it("uses a supplied job id in reserved mode without creating payment", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const jobId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Reserved Trial Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Lung Cancer",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Cough",
      severity: "Mild",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });

    const result = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "patient",
      assessmentLimit: 3,
      jobId,
      paymentMode: "reserved",
    });

    expect(result).toEqual({ jobId, paymentRecordId: null });

    const queuedMessages = context.queues.trialMatching.drain();
    expect(queuedMessages).toHaveLength(1);
    expect((queuedMessages[0] as { jobId: string }).jobId).toBe(jobId);

    const paymentRecords = await db.select().from(jobPaymentRecords);
    expect(paymentRecords).toEqual([]);
  });

  it("resends the queue message for an existing active supplied job id", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const jobId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Retryable Trial Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Lung Cancer",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Fatigue",
      severity: "Mild",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });

    const first = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "patient",
      assessmentLimit: 4,
      jobId,
      paymentMode: "reserved",
    });
    expect(first).toEqual({ jobId, paymentRecordId: null });
    context.queues.trialMatching.drain();

    const second = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "patient",
      assessmentLimit: 4,
      jobId,
      paymentMode: "reserved",
    });

    expect(second).toEqual({ jobId, paymentRecordId: null });

    const retriedMessages = context.queues.trialMatching.drain();
    expect(
      retriedMessages.some(
        (message) => (message as { jobId?: string }).jobId === jobId,
      ),
    ).toBe(true);

    const jobs = await db.query.trialMatchingJobs.findMany({
      where: (table, { eq }) => eq(table.patientId, patientId),
    });
    expect(jobs).toHaveLength(1);

    const paymentRecords = await db.select().from(jobPaymentRecords);
    expect(paymentRecords).toEqual([]);
  });

  it("creates a missing canonical row before runtime-v2 supplied job retry dispatch", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const jobId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Retryable Canonical Trial Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Lung Cancer",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Fatigue",
      severity: "Mild",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });

    const first = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "patient",
      assessmentLimit: 4,
      jobId,
      paymentMode: "reserved",
    });
    expect(first).toEqual({ jobId, paymentRecordId: null });
    context.queues.trialMatching.drain();

    const missingCanonical = await db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(missingCanonical).toBeUndefined();

    (
      env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    const second = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "patient",
      assessmentLimit: 4,
      jobId,
      paymentMode: "reserved",
    });

    expect(second).toEqual({ jobId, paymentRecordId: null });

    const retriedMessages = context.queues.trialMatching.drain();
    expect(retriedMessages).toHaveLength(1);
    const canonicalMessage = assertLlmJobQueueMessage(retriedMessages[0]);
    expect(canonicalMessage.jobId).toBe(jobId);
    expect(canonicalMessage.worker).toBe("trial-matcher");
    expect(canonicalMessage.jobType).toBe("trial-matching");

    const canonicalJob = await db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(canonicalJob?.worker).toBe("trial-matcher");
    expect(canonicalJob?.jobType).toBe("trial-matching");
    expect(canonicalJob?.phase).toBe("search");
    expect(canonicalJob?.status).toBe("queued");
    expect(canonicalJob?.attempt).toBe(0);
    expect(canonicalJob?.claimedAt).toBeNull();
    expect(canonicalJob?.leaseExpiresAt).toBeNull();
    expect(canonicalJob?.legacyTable).toBe("trial_matching_jobs");
    expect(canonicalJob?.legacyJobId).toBe(jobId);
  });

  it("creates a new generation identity when retrying a failed snapshot-bound job", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Failed Trial Retry Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Lung Cancer",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Fatigue",
      severity: "Mild",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });
    const trialEnv = env as Env & {
      ANALYSIS_REPORT_V2_TRIAL_MATCHER?: string;
      LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string;
    };
    trialEnv.ANALYSIS_REPORT_V2_TRIAL_MATCHER = "true";
    trialEnv.LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    const first = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "patient",
      assessmentLimit: 4,
      paymentMode: "reserved",
    });
    context.queues.trialMatching.drain();

    const [firstJob] = await db
      .select()
      .from(trialMatchingJobs)
      .where(eq(trialMatchingJobs.id, first.jobId));
    expect(firstJob?.generationKey).toBeTruthy();

    await db
      .update(trialMatchingJobs)
      .set({ status: "failed", completedAt: now, updatedAt: now })
      .where(eq(trialMatchingJobs.id, first.jobId));
    await db
      .update(llmJobs)
      .set({
        status: "failed",
        attempt: 3,
        completedAt: now,
        updatedAt: now,
      })
      .where(eq(llmJobs.id, first.jobId));

    const retry = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "patient",
      assessmentLimit: 4,
      paymentMode: "reserved",
    });

    expect(retry.jobId).not.toBe(first.jobId);
    const [retryJob] = await db
      .select()
      .from(trialMatchingJobs)
      .where(eq(trialMatchingJobs.id, retry.jobId));
    expect(retryJob?.generationKey).not.toBe(firstJob?.generationKey);
    expect(retryJob?.generationKey).toContain(`:retry-${retry.jobId}`);
    expect(context.queues.trialMatching.drain()).toHaveLength(1);
  });

  it("returns an active single-trial assessment job without duplicate payment or enqueue", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const trialId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Single Trial Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Lung Cancer",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Cough",
      severity: "Mild",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(clinicalTrialMatches).values({
      id: trialId,
      patientId,
      nctId: "NCT-SINGLE-1",
      trialTitle: "Single Trial",
      trialStatus: "Recruiting",
      location: "Boston, Massachusetts, United States",
      decision: "More Information Needed",
      rankingScore: 50,
      rationale: "Manual review required.",
      matchedCriteria: JSON.stringify([]),
      missingInformation: JSON.stringify(["Manual review required"]),
      scoreBreakdown: serializeTrialRanking([], [], {
        strictLocation: true,
        searchTerms: {
          condition: "Lung Cancer",
          location: "London",
          biomarkers: [],
          conditionKeywords: [],
          keywords: [],
          mutationKeywords: [],
          negativeKeywords: [],
          demographics: {},
        },
      }),
      contextHash: "ctx-old",
      matchedAt: now,
      createdAt: now,
    });

    await expect(
      triggerSingleTrialAssessment(env, {
        patientId,
        trialId,
        nctId: "NCT-SINGLE-1",
        requestedBy: patientId,
        userRole: "patient",
      }),
    ).rejects.toThrow();
    expect(await db.query.jobPaymentRecords.findMany()).toHaveLength(0);
    const { hash } = await updatePatientContextSnapshot(db, patientId);
    await db
      .update(clinicalTrialMatches)
      .set({ contextHash: hash })
      .where(eq(clinicalTrialMatches.id, trialId));

    const first = await triggerSingleTrialAssessment(env, {
      patientId,
      trialId,
      nctId: "nct-single-1",
      requestedBy: patientId,
      userRole: "admin",
    });
    const second = await triggerSingleTrialAssessment(env, {
      patientId,
      trialId,
      nctId: "NCT-SINGLE-1",
      requestedBy: patientId,
      userRole: "admin",
    });

    expect(second).toEqual({
      jobId: first.jobId,
      paymentRecordId: null,
    });

    const queuedMessages = context.queues.trialMatching.drain();
    expect(queuedMessages).toHaveLength(1);
    expect((queuedMessages[0] as { jobId: string }).jobId).toBe(first.jobId);

    const paymentRecords = await db.query.jobPaymentRecords.findMany({
      where: (table, { eq }) => eq(table.userId, patientId),
    });
    expect(paymentRecords).toHaveLength(1);

    const canonicalJob = await db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, first.jobId),
    });
    expect(canonicalJob?.worker).toBe("trial-matcher");
    expect(canonicalJob?.jobType).toBe("single-trial-assessment");
    expect(canonicalJob?.status).toBe("queued");
    expect(canonicalJob?.idempotencyKey).toContain(patientId);
    expect(canonicalJob?.idempotencyKey).toContain(trialId);
  });

  it("does not reuse a completed cached job when live trial rows are for a different context", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const cachedJobId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Cache Context Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Lung Cancer",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Fatigue",
      severity: "Mild",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });

    const snapshot = await updatePatientContextSnapshot(db, patientId);
    expect(snapshot.hash).toBeTruthy();

    await db.insert(trialMatchingJobs).values({
      id: cachedJobId,
      patientId,
      requestedBy: patientId,
      snapshotId: null,
      contextHash: snapshot.hash,
      assessmentLimit: 5,
      matchCount: 1,
      status: "completed",
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      traceId: randomUUID(),
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(clinicalTrialMatches).values({
      id: randomUUID(),
      patientId,
      nctId: "NCT-CACHED-OLD",
      trialTitle: "Old Context Trial",
      trialStatus: "Recruiting",
      location: "Toronto, Ontario, Canada",
      decision: "Potential Fit",
      rankingScore: 70,
      rationale: "Old context result.",
      matchedCriteria: JSON.stringify([]),
      missingInformation: JSON.stringify([]),
      contextHash: "ctx-replaced-by-later-run",
      matchedAt: now,
      createdAt: now,
    });

    const result = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "admin",
      assessmentLimit: 5,
    });

    expect(result.jobId).not.toBe(cachedJobId);
    expect(context.queues.trialMatching.drain()).toHaveLength(1);
  });

  it("does not reuse a completed enhanced job with a missing report manifest", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const cachedJobId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Invalid Cached Report Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Lung Cancer",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Fatigue",
      severity: "Mild",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });

    const snapshot = await updatePatientContextSnapshot(db, patientId);
    const trialEnv = env as Env & {
      ANALYSIS_REPORT_V2_TRIAL_MATCHER?: string;
    };
    trialEnv.ANALYSIS_REPORT_V2_TRIAL_MATCHER = "true";

    await db.insert(trialMatchingJobs).values({
      id: cachedJobId,
      patientId,
      requestedBy: patientId,
      snapshotId: null,
      contextHash: snapshot.hash,
      assessmentLimit: 5,
      matchCount: 1,
      status: "completed",
      promptVersion: 2,
      schemaVersion: 2,
      reportManifest: null,
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      traceId: randomUUID(),
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(clinicalTrialMatches).values({
      id: randomUUID(),
      patientId,
      nctId: "NCT-CACHED-INVALID-MANIFEST",
      trialTitle: "Current Context Trial",
      trialStatus: "Recruiting",
      location: "Toronto, Ontario, Canada",
      decision: "Potential Fit",
      rankingScore: 70,
      rationale: "Coordinator review required.",
      matchedCriteria: JSON.stringify([]),
      missingInformation: JSON.stringify([]),
      contextHash: snapshot.hash,
      promptVersion: 2,
      schemaVersion: 2,
      matchedAt: now,
      createdAt: now,
    });

    const result = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "patient",
      assessmentLimit: 5,
    });

    expect(result.jobId).not.toBe(cachedJobId);
    expect(context.queues.trialMatching.drain()).toHaveLength(1);
  });

  async function seedAtomicTrialSearch() {
    const { db, env } = context;
    Object.assign(env, { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER: "true" });
    const patientId = randomUUID();
    const now = new Date();
    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.test`,
      name: "Synthetic trial admission",
      role: "patient",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Non-small cell lung cancer",
      createdAt: now,
      updatedAt: now,
    });
    return { patientId, requestedBy: patientId, userRole: "patient" };
  }

  it("preserves an older owner-only row but does not return it as a runnable direct receipt", async () => {
    const input = await seedAtomicTrialSearch();
    const { db, env } = context;
    Object.assign(env, { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER: "false" });
    const legacy = await triggerTrialMatchingJob(env, input);
    context.queues.trialMatching.drain();

    Object.assign(env, { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER: "true" });
    await expect(triggerTrialMatchingJob(env, input)).rejects.toThrow();
    expect(await db.query.trialMatchingJobs.findMany()).toMatchObject([
      { id: legacy.jobId, status: "queued" },
    ]);
    expect(await db.query.llmJobs.findMany()).toHaveLength(0);
    expect(await db.query.jobPaymentRecords.findMany()).toHaveLength(1);
    expect(context.queues.trialMatching.drain()).toHaveLength(0);
  });

  it("rolls back both receipt writes and restores credit when the owner cannot be inserted", async () => {
    const input = await seedAtomicTrialSearch();
    const { db, env } = context;
    await env.DB.exec(`CREATE TRIGGER fixture_trial_owner_unavailable
      BEFORE INSERT ON trial_matching_jobs BEGIN
        SELECT RAISE(ABORT, 'fixture_trial_owner_unavailable');
      END;`);
    try {
      await expect(triggerTrialMatchingJob(env, input)).rejects.toThrow();
      expect(await db.query.trialMatchingJobs.findMany()).toHaveLength(0);
      expect(await db.query.llmJobs.findMany()).toHaveLength(0);
      expect(await db.query.jobPaymentRecords.findMany()).toMatchObject([
        { paymentStatus: "refunded" },
      ]);
      expect(context.queues.trialMatching.drain()).toHaveLength(0);
    } finally {
      await env.DB.exec("DROP TRIGGER fixture_trial_owner_unavailable;");
    }
    const accepted = await triggerTrialMatchingJob(env, input);
    expect(await db.query.trialMatchingJobs.findMany()).toMatchObject([
      { id: accepted.jobId, status: "queued" },
    ]);
    expect(await db.query.llmJobs.findMany()).toMatchObject([
      { id: accepted.jobId, status: "queued" },
    ]);
    expect(context.queues.trialMatching.drain()).toHaveLength(1);
  });

  it("leaves an uncertain admission for durable credit reconciliation", async () => {
    const input = await seedAtomicTrialSearch();
    const { db, env } = context;
    const prepare = env.DB.prepare.bind(env.DB);
    const prepareSpy = vi
      .spyOn(env.DB, "prepare")
      .mockImplementation((query) => {
        if (
          query.startsWith('insert into "llm_jobs"') ||
          query.includes('inner join "trial_matching_jobs"')
        )
          throw new Error("fixture admission database unavailable");
        return prepare(query);
      });
    try {
      await expect(triggerTrialMatchingJob(env, input)).rejects.toThrow();
    } finally {
      prepareSpy.mockRestore();
    }
    expect(await db.query.trialMatchingJobs.findMany()).toHaveLength(0);
    expect(await db.query.jobPaymentRecords.findMany()).toMatchObject([
      { paymentStatus: "free_trial" },
    ]);
    await reconcileTransitionalJobPayments(db, new Date(Date.now() + 60_000));
    expect(await db.query.jobPaymentRecords.findMany()).toMatchObject([
      { paymentStatus: "refunded" },
    ]);
  });

  it("keeps one accepted owner, canonical receipt and reservation after a lost acknowledgement", async () => {
    const input = await seedAtomicTrialSearch();
    const { db, env } = context;
    const prepare = env.DB.prepare.bind(env.DB);
    let lostAcknowledgements = 0;
    const prepareSpy = vi
      .spyOn(env.DB, "prepare")
      .mockImplementation((query) => {
        const statement = prepare(query);
        if (!query.startsWith('insert into "llm_jobs"')) return statement;
        const bind = statement.bind.bind(statement);
        vi.spyOn(statement, "bind").mockImplementation((...args: unknown[]) => {
          const bound = bind(...args);
          const raw = bound.raw.bind(bound);
          vi.spyOn(bound, "raw").mockImplementation(async () => {
            await raw();
            lostAcknowledgements++;
            throw new Error("fixture response lost after durable insert");
          });
          return bound;
        });
        return statement;
      });
    try {
      const accepted = await triggerTrialMatchingJob(env, input);
      expect(lostAcknowledgements).toBe(1);
      await expect(triggerTrialMatchingJob(env, input)).resolves.toEqual({
        jobId: accepted.jobId,
        paymentRecordId: null,
      });
      expect(await db.query.trialMatchingJobs.findMany()).toMatchObject([
        { id: accepted.jobId, status: "queued" },
      ]);
      expect(await db.query.llmJobs.findMany()).toMatchObject([
        { id: accepted.jobId, status: "queued" },
      ]);
      expect(await db.query.jobPaymentRecords.findMany()).toMatchObject([
        {
          id: accepted.paymentRecordId,
          jobId: accepted.jobId,
          paymentStatus: "free_trial",
        },
      ]);
      expect(context.queues.trialMatching.drain()).toHaveLength(1);
    } finally {
      prepareSpy.mockRestore();
    }
  });

  it("dual-writes canonical trial matcher jobs and enqueues canonical message when runtime-v2 is on", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const now = new Date();

    (
      env as Env & { LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string }
    ).LLM_JOB_RUNTIME_V2_TRIAL_MATCHER = "true";

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Canonical Trial Matcher Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Lung Cancer",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Dyspnea",
      severity: "Mild",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });

    const result = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "admin",
      assessmentLimit: 5,
    });

    const queuedMessages = context.queues.trialMatching.drain();
    expect(queuedMessages).toHaveLength(1);
    const canonical = assertLlmJobQueueMessage(queuedMessages[0]);
    expect(canonical.jobId).toBe(result.jobId);
    expect(canonical.worker).toBe("trial-matcher");
    expect(canonical.jobType).toBe("trial-matching");
    expect(canonical.phase).toBe("search");

    const canonicalJob = await db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, result.jobId),
    });
    expect(canonicalJob).toBeTruthy();
    expect(canonicalJob?.worker).toBe("trial-matcher");
    expect(canonicalJob?.jobType).toBe("trial-matching");
    expect(canonicalJob?.phase).toBe("search");
    expect(canonicalJob?.legacyTable).toBe("trial_matching_jobs");
  });
});
