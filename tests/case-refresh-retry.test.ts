import { runCaseRefreshReconciler } from "@workers/case-refresh/index";
import {
  admitReadyCaseRefreshItems,
  processCaseRefreshMessage,
} from "@workers/case-refresh/orchestrator";
import type { Env } from "@workers/shared/bindings";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  CASE_REFRESH_WORK_TYPES,
  type CaseRefreshWorkType,
} from "~/lib/case-refresh/types";
import {
  analysisAdmissionReservations,
  caseRefreshEvents,
  caseRefreshes,
  caseRefreshItems,
  guidelineAnalysisRuns,
  jobPaymentRecords,
  llmJobs,
  patientAnalysisState,
  patientContextSnapshots,
  releaseContracts,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { retryFailedCaseRefreshItem } from "~/lib/services/case-refresh-retry.server";
import { seedCaseRefreshAnalysisPrerequisite } from "./utils/case-refresh-analysis-fixture";
import { createTestContext } from "./utils/test-env";

describe("failed Case Refresh execution recovery", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };
  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    runtime.__CLOUDFLARE_ENV__ = context.env;
    context.env.CASE_REFRESH_QUEUE = context.queues.caseRefresh;
    const now = new Date();
    await context.db.insert(user).values({
      id: "retry-admin",
      name: "Fixture",
      emailVerified: true,
      email: "retry-admin@example.com",
      role: "admin",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(releaseSets).values({
      id: "retry-release",
      gitSha: "fixture",
      lockfileDigest: "fixture",
      migrationHighWaterMark: "0071",
      manifestDigest: "fixture",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    for (const reportFamily of [
      "second_opinion",
      "trial_candidate_assessment",
    ] as const) {
      await context.db.insert(releaseContracts).values({
        id: reportFamily,
        releaseSetId: "retry-release",
        reportFamily,
        model: "fixture",
        promptVersion: 1,
        schemaVersion: 1,
        policyVersion: "fixture",
        createdAt: now,
      });
    }
  });
  afterAll(() => {
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  });

  async function fixture(
    family: CaseRefreshWorkType = "trial_candidate_assessment",
  ) {
    const id = crypto.randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id,
      name: "Fixture",
      emailVerified: true,
      email: `${id}@example.com`,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientContextSnapshots).values({
      id,
      patientId: id,
      metadata: JSON.stringify({ sourceInsights: [] }),
      snapshotLevel: "patient",
      inputHash: id,
      documentCount: 1,
      summary: "fixture",
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    await context.db.insert(caseRefreshes).values({
      initializedRevision: 1,
      id,
      patientId: id,
      trigger: "clinical_rework",
      actorKind: "user",
      actorId: "retry-admin",
      billingOwnerId: id,
      snapshotId: id,
      releaseSetId: "retry-release",
      policyVersion: "fixture",
      status: "partial",
      idempotencyKey: id,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(llmJobs).values({
      id,
      worker: family === "second_opinion" ? "second-opinion" : "trial-matcher",
      jobType: "analysis",
      patientId: id,
      status: "failed",
      refreshItemId: id,
      requestKey: id,
      idempotencyKey: `case-refresh-item:${id}`,
      payload: "{}",
      availableAt: now,
      queuedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(jobPaymentRecords).values({
      id,
      userId: id,
      serviceType:
        family === "second_opinion" ? "second_opinion" : "trial_matcher",
      jobId: id,
      paymentStatus: "refunded",
      creditsCharged: 0,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(caseRefreshItems).values({
      id,
      refreshId: id,
      sequence: 0,
      workType: family,
      canonicalJobId: id,
      paymentRecordId: id,
      admissionWeight: 1,
      status: "failed",
      revision: 7,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientAnalysisState).values({
      id,
      patientId: id,
      reportFamily: family,
      refreshId: id,
      refreshItemId: id,
      snapshotId: id,
      releaseSetId: "retry-release",
      currentness: "failed",
      updatedAt: now,
    });
    await context.db.insert(analysisAdmissionReservations).values({
      id,
      refreshItemId: id,
      releaseSetId: "retry-release",
      worker: family === "second_opinion" ? "second-opinion" : "trial-matcher",
      weight: 1,
      state: "released",
      leaseToken: id,
      leaseExpiresAt: now,
      releasedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    if (family === "second_opinion") {
      await context.db.insert(guidelineAnalysisRuns).values({
        id,
        patientId: id,
        guidelineId: "fixture-guideline",
        snapshotId: id,
        contextHash: id,
        analysis: "fixture",
        status: "completed",
        model: "fixture",
        generatedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      await seedCaseRefreshAnalysisPrerequisite(context.db, {
        refreshId: id,
        dependentItemId: id,
        patientId: id,
        releaseSetId: "retry-release",
        analysisId: id,
        guidelineId: "fixture-guideline",
        model: "fixture",
        policyVersion: "fixture",
        promptVersion: 1,
        schemaVersion: 1,
        at: now,
      });
    }
    return {
      itemId: id,
      actorId: "retry-admin",
      expectedRevision: 7,
      reason: "Recover queue incident",
    };
  }

  it.each(["second_opinion", "trial_candidate_assessment"] as const)(
    "replays %s once, preserving failed job/payment and ignoring late failure",
    async (family) => {
      const command = await fixture(family);
      const oldJob = await context.db.query.llmJobs.findFirst({
        where: eq(llmJobs.id, command.itemId),
      });
      const oldPayment = await context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.id, command.itemId),
      });
      const receipt = await retryFailedCaseRefreshItem(command);
      expect(await retryFailedCaseRefreshItem(command)).toEqual(receipt);
      expect(
        await admitReadyCaseRefreshItems(context.env, command.itemId),
      ).toMatchObject({ admitted: 1 });
      const item = await context.db.query.caseRefreshItems.findFirst({
        where: eq(caseRefreshItems.id, command.itemId),
      });
      expect(item).toMatchObject({
        status: "queued",
        retryGeneration: 2,
        paymentRecordId: receipt.retryId,
      });
      expect(item?.canonicalJobId).not.toBe(command.itemId);
      expect(
        await context.db.query.jobPaymentRecords.findFirst({
          where: eq(jobPaymentRecords.id, receipt.retryId),
        }),
      ).toMatchObject({
        jobId: receipt.retryId,
        paymentStatus: "free_upgrade",
        creditsCharged: 0,
      });
      const replacement = await context.db.query.llmJobs.findFirst({
        where: eq(llmJobs.id, item?.canonicalJobId ?? ""),
      });
      expect(replacement?.idempotencyKey).toBe(
        `case-refresh-item:${command.itemId}:generation:2`,
      );
      expect(JSON.parse(replacement?.payload ?? "{}").analysisLineage).toEqual({
        patientId: command.itemId,
        contextHash: command.itemId,
        sources: [],
      });
      if (family === "second_opinion")
        expect(JSON.parse(replacement?.payload ?? "{}")).toMatchObject({
          questionHash: "default-no-questions",
        });
      await processCaseRefreshMessage(context.env, {
        version: 2,
        type: "canonical_job_transition",
        eventId: crypto.randomUUID(),
        refreshItemId: command.itemId,
        canonicalJobId: command.itemId,
        state: "failed",
        occurredAt: Date.now(),
      });
      expect(
        await context.db.query.caseRefreshItems.findFirst({
          where: eq(caseRefreshItems.id, command.itemId),
        }),
      ).toMatchObject({
        status: "queued",
        canonicalJobId: item?.canonicalJobId,
      });
      await retryFailedCaseRefreshItem(command);
      await admitReadyCaseRefreshItems(context.env, command.itemId);
      expect(
        await context.db
          .select()
          .from(llmJobs)
          .where(eq(llmJobs.refreshItemId, command.itemId)),
      ).toHaveLength(2);
      expect(
        await context.db.query.llmJobs.findFirst({
          where: eq(llmJobs.id, command.itemId),
        }),
      ).toEqual(oldJob);
      expect(
        await context.db.query.jobPaymentRecords.findFirst({
          where: eq(jobPaymentRecords.id, command.itemId),
        }),
      ).toEqual(oldPayment);
      expect(
        await context.db
          .select()
          .from(caseRefreshEvents)
          .where(eq(caseRefreshEvents.eventId, receipt.retryId)),
      ).toHaveLength(1);
    },
  );

  it.each(CASE_REFRESH_WORK_TYPES)(
    "allows patient self-service zero-credit recovery for %s",
    async (family) => {
      const command = await fixture(family);
      const receipt = await retryFailedCaseRefreshItem({
        ...command,
        actorId: command.itemId,
      });
      expect(
        await context.db.query.jobPaymentRecords.findFirst({
          where: eq(jobPaymentRecords.id, receipt.retryId),
        }),
      ).toMatchObject({ paymentStatus: "free_upgrade", creditsCharged: 0 });
    },
  );

  it("requires sources for a fresh operator retry and delivers its earlier accepted replacement with unknown lineage", async () => {
    const command = await fixture();
    const match = eq(patientContextSnapshots.id, command.itemId);
    await context.db
      .update(patientContextSnapshots)
      .set({ metadata: null })
      .where(match);
    await expect(retryFailedCaseRefreshItem(command)).rejects.toThrow(
      "analysis_source_manifest_required",
    );
    expect(
      await context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.id, `operator-retry:${command.itemId}:7`),
      }),
    ).toBeUndefined();
    await context.db
      .update(patientContextSnapshots)
      .set({ metadata: JSON.stringify({ sourceInsights: [] }) })
      .where(match);
    const receipt = await retryFailedCaseRefreshItem(command);
    // Simulate a pre-manifest accepted retry, with its existing replacement payment.
    await context.db
      .update(jobPaymentRecords)
      .set({ metadata: JSON.stringify({ sourceJobId: command.itemId }) })
      .where(eq(jobPaymentRecords.id, receipt.retryId));
    await context.db
      .update(patientContextSnapshots)
      .set({ metadata: null })
      .where(match);
    expect(await retryFailedCaseRefreshItem(command)).toEqual(receipt);
    expect(
      await admitReadyCaseRefreshItems(context.env, command.itemId),
    ).toMatchObject({ admitted: 1 });
    const replacement = await context.db.query.llmJobs.findFirst({
      where: eq(
        llmJobs.idempotencyKey,
        `case-refresh-item:${command.itemId}:generation:2`,
      ),
    });
    expect(JSON.parse(replacement?.payload ?? "{}").analysisLineage).toBeNull();
  });

  it("links the replacement payment after workload queue delivery fails", async () => {
    const command = await fixture();
    const receipt = await retryFailedCaseRefreshItem(command);
    const send = vi
      .spyOn(context.queues.trialMatching, "send")
      .mockRejectedValueOnce(new Error("queue unavailable"));
    await admitReadyCaseRefreshItems(context.env, command.itemId);
    send.mockRestore();
    await admitReadyCaseRefreshItems(context.env, command.itemId);
    const item = await context.db.query.caseRefreshItems.findFirst({
      where: eq(caseRefreshItems.id, command.itemId),
    });
    expect(item?.canonicalJobId).toBeTruthy();
    expect(item?.canonicalJobId).not.toBe(command.itemId);
    expect(
      await context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.id, receipt.retryId),
      }),
    ).toMatchObject({
      jobId: receipt.retryId,
      paymentStatus: "free_upgrade",
    });
    expect(
      await context.db
        .select()
        .from(llmJobs)
        .where(eq(llmJobs.refreshItemId, command.itemId)),
    ).toHaveLength(2);
  });

  it("deduplicates concurrent retries and rejects paused or canceled refreshes", async () => {
    const command = await fixture();
    await context.db
      .update(caseRefreshes)
      .set({ reasonCode: "operator_paused" })
      .where(eq(caseRefreshes.id, command.itemId));
    await expect(retryFailedCaseRefreshItem(command)).rejects.toMatchObject({
      status: 409,
    });
    await context.db
      .update(caseRefreshes)
      .set({ reasonCode: null })
      .where(eq(caseRefreshes.id, command.itemId));
    const [first, second] = await Promise.all([
      retryFailedCaseRefreshItem(command),
      retryFailedCaseRefreshItem(command),
    ]);
    expect(second).toEqual(first);
    expect(
      await context.db.query.caseRefreshItems.findFirst({
        where: eq(caseRefreshItems.id, command.itemId),
      }),
    ).toMatchObject({ retryGeneration: 2 });
    await context.db
      .update(caseRefreshes)
      .set({ status: "canceled" })
      .where(eq(caseRefreshes.id, command.itemId));
    await expect(retryFailedCaseRefreshItem(command)).rejects.toMatchObject({
      status: 409,
    });
  });

  it("rejects unauthorized, stale, completed, superseded and unsettled work", async () => {
    const command = await fixture();
    await expect(
      retryFailedCaseRefreshItem({ ...command, actorId: "unrelated-patient" }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      retryFailedCaseRefreshItem({ ...command, expectedRevision: 6 }),
    ).rejects.toMatchObject({ status: 409 });
    await context.db
      .update(caseRefreshItems)
      .set({ status: "completed" })
      .where(eq(caseRefreshItems.id, command.itemId));
    await expect(retryFailedCaseRefreshItem(command)).rejects.toMatchObject({
      status: 409,
    });
    await context.db
      .update(caseRefreshItems)
      .set({ status: "failed" })
      .where(eq(caseRefreshItems.id, command.itemId));
    await context.db
      .update(jobPaymentRecords)
      .set({ paymentStatus: "reserved" })
      .where(eq(jobPaymentRecords.id, command.itemId));
    await expect(retryFailedCaseRefreshItem(command)).rejects.toMatchObject({
      status: 409,
    });
    await context.db
      .update(jobPaymentRecords)
      .set({ paymentStatus: "refunded" })
      .where(eq(jobPaymentRecords.id, command.itemId));
    await context.db
      .delete(patientAnalysisState)
      .where(eq(patientAnalysisState.id, command.itemId));
    await expect(retryFailedCaseRefreshItem(command)).rejects.toMatchObject({
      status: 409,
    });
    expect(
      await context.db
        .select()
        .from(caseRefreshEvents)
        .where(eq(caseRefreshEvents.refreshId, command.itemId)),
    ).toHaveLength(0);
  });

  it("resumes after a lost queue send and keeps capacity admission in control", async () => {
    const command = await fixture();
    const send = vi
      .spyOn(context.queues.caseRefresh, "send")
      .mockRejectedValueOnce(new Error("queue unavailable"));
    await expect(retryFailedCaseRefreshItem(command)).rejects.toThrow(
      "queue unavailable",
    );
    await retryFailedCaseRefreshItem(command);
    send.mockRestore();
    await context.db
      .update(caseRefreshItems)
      .set({ admissionWeight: 999 })
      .where(eq(caseRefreshItems.id, command.itemId));
    expect(
      await admitReadyCaseRefreshItems(context.env, command.itemId),
    ).toMatchObject({ admitted: 0, capacityBlocked: 1 });
    expect(
      await context.db
        .select()
        .from(llmJobs)
        .where(eq(llmJobs.refreshItemId, command.itemId)),
    ).toHaveLength(1);
    const result = await runCaseRefreshReconciler(context.env, new Date());
    expect(result.terminalJobs).toBe(0);
    expect(
      await context.db.query.caseRefreshItems.findFirst({
        where: and(
          eq(caseRefreshItems.id, command.itemId),
          eq(caseRefreshItems.status, "retrying"),
        ),
      }),
    ).toBeDefined();
  });
});
