import { randomUUID } from "node:crypto";
import { processCaseRefreshMessage } from "@workers/case-refresh/orchestrator";
import { notifyCaseRefreshPdfReady } from "@workers/pdf/index";
import type { Env } from "@workers/shared/bindings";
import { createReportPdfQueueMessage } from "@workers/shared/queues";
import { and, asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CanonicalJobTransitionV2 } from "~/lib/case-refresh/types";
import {
  analysisAdmissionReservations,
  analysisArtifactProvenance,
  caseRefreshDependencies,
  caseRefreshEvents,
  caseRefreshes,
  caseRefreshItems,
  creditBalances,
  guidelineAnalysisRuns,
  guidelineJobs,
  jobPaymentRecords,
  llmJobs,
  patientAnalysisState,
  patientContextSnapshots,
  patientSnapshotHeads,
  releaseActivations,
  releaseContracts,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { serializePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { getAdminOperationsHealth } from "~/lib/services/admin-operations-health.server";
import {
  getPatientAnalysisState,
  requestCaseRefresh,
} from "~/lib/services/case-refresh.server";
import {
  getLatestRunAllPollingSnapshot,
  getLatestRunAllPollingStatus,
  startProxyPatientRunAll,
} from "~/lib/services/run-all-orchestrator.server";
import { createTestContext } from "./utils/test-env";

const PATIENT_ID = "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ";

describe("Case Refresh interface", () => {
  const contextPromise = createTestContext();
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };
  let context: Awaited<typeof contextPromise>;

  beforeAll(async () => {
    context = await contextPromise;
    runtime.__CLOUDFLARE_ENV__ = context.env;
    const env = context.env as Env & { CASE_REFRESH_QUEUE: Queue };
    env.CASE_REFRESH_QUEUE = context.queues.caseRefresh;

    const now = new Date("2026-09-04T08:00:00.000Z");
    await context.db
      .update(user)
      .set({ role: "patient" })
      .where(eq(user.id, PATIENT_ID));
    await context.db.insert(releaseSets).values({
      id: "release-2026-09-04",
      gitSha: "0123456789abcdef0123456789abcdef01234567",
      lockfileDigest: "sha256:lock",
      migrationHighWaterMark: "0063",
      manifestDigest: "sha256:manifest",
      status: "active",
      activatedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    for (const family of [
      "guideline_recommendation",
      "guideline_analysis",
      "second_opinion",
      "trial_candidate_assessment",
      "molecular_tumor_board",
    ] as const) {
      await context.db.insert(releaseContracts).values({
        id: `contract-${family}`,
        releaseSetId: "release-2026-09-04",
        reportFamily: family,
        model: "gemini-4-hydrogen",
        promptVersion: 1,
        schemaVersion: 1,
        policyVersion: "clinical-policy-1",
        requiresPdf: family !== "guideline_recommendation",
        createdAt: now,
      });
    }
    await context.db.insert(patientContextSnapshots).values({
      id: "snapshot-current-1",
      patientId: PATIENT_ID,
      snapshotLevel: "patient",
      schemaVersion: 1,
      inputHash: "snapshot-hash-current",
      documentCount: 1,
      summary: "fixture",
      metadata: serializePatientSnapshotMetadata({
        sourceInsights: [],
        condition: {
          label: "fixture condition",
          source: "profile",
          selectionRule: "explicit_profile",
          resolverVersion: 3,
          conditionFingerprint: "a".repeat(64),
          sourceDocumentIds: [],
          sourceJobIds: [],
        },
      }),
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    await context.db
      .insert(patientSnapshotHeads)
      .values({
        patientId: PATIENT_ID,
        snapshotId: "snapshot-current-1",
        revision: 1,
        dirty: false,
      })
      .onConflictDoUpdate({
        target: patientSnapshotHeads.patientId,
        set: { snapshotId: "snapshot-current-1", dirty: false },
      });
  });

  afterAll(() => {
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("plans one release-bound standard bundle and deduplicates retries", async () => {
    const command = {
      patientId: PATIENT_ID,
      trigger: "user_request" as const,
      actorId: PATIENT_ID,
      billingOwnerId: PATIENT_ID,
      idempotencyKey: "user-refresh-fixture-1",
    };

    const first = await requestCaseRefresh(command);
    const repeated = await requestCaseRefresh(command);

    expect(repeated).toEqual(first);
    expect(first).toMatchObject({
      patientId: PATIENT_ID,
      snapshotId: "snapshot-current-1",
      releaseSetId: "release-2026-09-04",
      status: "planned",
      itemCount: 5,
    });

    const refreshRows = await context.db.select().from(caseRefreshes);
    expect(refreshRows).toHaveLength(1);

    const items = await context.db
      .select()
      .from(caseRefreshItems)
      .where(eq(caseRefreshItems.refreshId, first.refreshId))
      .orderBy(asc(caseRefreshItems.sequence));
    expect(items.map((item) => [item.workType, item.status])).toEqual([
      ["guideline_recommendation", "planned"],
      ["guideline_analysis", "blocked"],
      ["second_opinion", "planned"],
      ["trial_candidate_assessment", "planned"],
      ["molecular_tumor_board", "not_applicable"],
    ]);

    const dependencies = await context.db
      .select()
      .from(caseRefreshDependencies);
    expect(dependencies).toHaveLength(1);

    const messages = context.queues.caseRefresh.drain();
    expect(messages).toEqual([
      {
        version: 1,
        type: "refresh_requested",
        eventId: expect.any(String),
        refreshId: first.refreshId,
        occurredAt: expect.any(Number),
      },
    ]);
    expect(JSON.stringify(messages)).not.toContain(PATIENT_ID);

    const state = await getPatientAnalysisState(PATIENT_ID);
    expect(state.families).toHaveLength(5);
    expect(
      state.families.filter((family) => family.currentness === "refreshing"),
    ).toHaveLength(4);
    expect(state.families).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          reportFamily: "molecular_tumor_board",
          currentness: "not_applicable",
        }),
      ]),
    );
    expect(await context.db.select().from(patientAnalysisState)).toHaveLength(
      5,
    );
    const payments = await context.db.select().from(jobPaymentRecords);
    expect(payments).toHaveLength(3);
    expect(
      payments.every(
        (payment) =>
          payment.paymentStatus === "free_trial" ||
          payment.paymentStatus === "reserved",
      ),
    ).toBe(true);
  });

  it("wakes pending work on an explicit new request without another run or payment", async () => {
    const original = (await context.db.select().from(caseRefreshes))[0];
    if (!original) throw new Error("refresh fixture missing");
    const payments = await context.db.select().from(jobPaymentRecords);
    const command = {
      patientId: PATIENT_ID,
      trigger: "user_request" as const,
      actorId: PATIENT_ID,
      billingOwnerId: PATIENT_ID,
      idempotencyKey: "explicit-wake-request",
    };
    expect(await requestCaseRefresh(command)).toMatchObject({
      refreshId: original.id,
    });
    expect(context.queues.caseRefresh.drain()).toEqual([
      expect.objectContaining({
        type: "refresh_requested",
        refreshId: original.id,
      }),
    ]);
    expect(await context.db.select().from(caseRefreshes)).toHaveLength(1);
    expect(await context.db.select().from(jobPaymentRecords)).toEqual(payments);

    await context.db
      .update(caseRefreshes)
      .set({ reasonCode: "operator_paused" })
      .where(eq(caseRefreshes.id, original.id));
    await requestCaseRefresh({
      ...command,
      idempotencyKey: "paused-wake-request",
    });
    expect(context.queues.caseRefresh.drain()).toHaveLength(0);
    await context.db
      .update(caseRefreshes)
      .set({ reasonCode: null })
      .where(eq(caseRefreshes.id, original.id));
  });

  it("publishes current provenance only after result and PDF validation", async () => {
    const refresh = (await context.db.select().from(caseRefreshes))[0];
    if (!refresh) throw new Error("refresh fixture missing");
    const item = await context.db.query.caseRefreshItems.findFirst({
      where: and(
        eq(caseRefreshItems.refreshId, refresh.id),
        eq(caseRefreshItems.workType, "guideline_analysis"),
      ),
    });
    if (!item) throw new Error("refresh item fixture missing");
    const now = new Date(Math.floor(Date.now() / 1000) * 1000 - 6000);
    await context.db.insert(llmJobs).values({
      id: "case-refresh-guideline-job",
      worker: "guideline",
      jobType: "analysis",
      patientId: PATIENT_ID,
      requestedBy: PATIENT_ID,
      status: "completed",
      phase: "completed",
      priority: "background",
      attempt: 1,
      maxAttempts: 3,
      traceId: null,
      idempotencyKey: "case-refresh-guideline-job",
      payload: "{}",
      promptVersion: 1,
      schemaVersion: 1,
      refreshItemId: item.id,
      ownerKind: "patient",
      ownerId: PATIENT_ID,
      releaseSetId: refresh.releaseSetId,
      policyVersion: refresh.policyVersion,
      resultRef: null,
      pdfKey: null,
      availableAt: now,
      queuedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(guidelineJobs).values({
      id: "case-refresh-guideline-job",
      type: "analysis",
      patientId: PATIENT_ID,
      guidelineId: "fixture-guideline",
      contextHash: "snapshot-hash-current",
      promptVersion: 1,
      schemaVersion: 1,
      status: "completed",
      resultId: "guideline-artifact-1",
      result: JSON.stringify({ analysis: "fixture" }),
      queuedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(guidelineAnalysisRuns).values({
      id: "guideline-artifact-1",
      patientId: PATIENT_ID,
      guidelineId: "fixture-guideline",
      snapshotId: "snapshot-current-1",
      contextHash: "snapshot-hash-current",
      promptVersion: 1,
      schemaVersion: 1,
      analysis: "fixture",
      pdfKey: "failed",
      status: "completed",
      model: "gemini-4-hydrogen",
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db
      .update(caseRefreshItems)
      .set({
        status: "running",
        canonicalJobId: "case-refresh-guideline-job",
        updatedAt: now,
      })
      .where(eq(caseRefreshItems.id, item.id));
    await context.db.insert(analysisAdmissionReservations).values({
      id: "reservation-guideline-1",
      refreshItemId: item.id,
      releaseSetId: refresh.releaseSetId,
      worker: "guideline",
      weight: 2,
      leaseToken: "lease-guideline-1",
      leaseExpiresAt: new Date("2026-09-04T08:10:00.000Z"),
      createdAt: now,
      updatedAt: now,
    });

    const event = {
      version: 2 as const,
      type: "canonical_job_transition" as const,
      eventId: "canonical-transition-complete-1",
      refreshItemId: item.id,
      canonicalJobId: "case-refresh-guideline-job",
      state: "completed" as const,
      resultArtifactId: "guideline-artifact-1",
      occurredAt: now.getTime(),
    };
    await processCaseRefreshMessage(context.env, event);
    expect(
      await context.db.query.caseRefreshItems.findFirst({
        where: eq(caseRefreshItems.id, item.id),
      }),
    ).toMatchObject({ status: "retrying", failureCode: "pdf_pending" });
    expect(await getAdminOperationsHealth()).toMatchObject({
      invariants: { canonicalDivergence: 0 },
      failedReportPdfs: 1,
      status: "critical",
    });
    await context.db
      .update(llmJobs)
      .set({ schemaVersion: 99 })
      .where(eq(llmJobs.id, event.canonicalJobId));
    expect(await getAdminOperationsHealth()).toMatchObject({
      invariants: { canonicalDivergence: 1 },
      failedReportPdfs: 0,
    });
    await context.db
      .update(llmJobs)
      .set({ schemaVersion: 1 })
      .where(eq(llmJobs.id, event.canonicalJobId));
    expect(
      await context.db.select().from(analysisArtifactProvenance),
    ).toHaveLength(0);
    const pdf = createReportPdfQueueMessage({
      reportType: "guideline",
      reportId: "guideline-artifact-1",
      patientId: PATIENT_ID,
    });
    const signatures = new Set<string | undefined>();
    for (const [pdfKey, pdfState] of [
      [null, "generating"],
      ["failed", "failed"],
      ["reports/guideline-artifact-1.pdf", "ready"],
    ] as const) {
      await context.db
        .update(guidelineAnalysisRuns)
        .set({ pdfKey })
        .where(eq(guidelineAnalysisRuns.id, pdf.reportId));
      const snapshot = await getLatestRunAllPollingSnapshot(PATIENT_ID);
      expect(
        snapshot?.children.find((child) => child.id === item.id),
      ).toMatchObject({ status: "retrying", pdfState });
      signatures.add(
        (await getLatestRunAllPollingStatus(PATIENT_ID))?.childSignature,
      );
    }
    expect(signatures.size).toBe(3);
    await notifyCaseRefreshPdfReady(context.env, {
      ...pdf,
      patientId: "different-patient",
    });
    expect(context.queues.caseRefresh.drain()).toHaveLength(0);
    await notifyCaseRefreshPdfReady(context.env, pdf);
    const messages = context.queues.caseRefresh.drain();
    expect(messages).toHaveLength(1);
    expect(JSON.stringify(messages)).not.toContain(PATIENT_ID);
    const pdfEvent = messages[0] as CanonicalJobTransitionV2;
    expect(await getAdminOperationsHealth()).toMatchObject({
      invariants: { canonicalDivergence: 0 },
      awaitingReportPdfs: 1,
      failedReportPdfs: 0,
    });
    expect(pdfEvent).toMatchObject({
      type: "canonical_job_transition",
      refreshItemId: item.id,
      canonicalJobId: event.canonicalJobId,
      state: "completed",
    });
    await processCaseRefreshMessage(context.env, pdfEvent);
    await processCaseRefreshMessage(context.env, pdfEvent);
    const validatedAt = new Date(Math.floor(pdfEvent.occurredAt / 1000) * 1000);
    await processCaseRefreshMessage(context.env, {
      ...event,
      eventId: "canonical-transition-late-running-1",
      state: "running",
      occurredAt: now.getTime() - 1_000,
    });

    const completed = await context.db.query.caseRefreshItems.findFirst({
      where: eq(caseRefreshItems.id, item.id),
    });
    expect(completed).toMatchObject({
      status: "completed",
      resultArtifactId: "guideline-artifact-1",
      terminalReason: "validated",
    });
    expect(await context.db.select().from(analysisArtifactProvenance)).toEqual([
      expect.objectContaining({
        patientId: PATIENT_ID,
        reportFamily: "guideline_analysis",
        artifactId: "guideline-artifact-1",
        snapshotId: "snapshot-current-1",
        releaseSetId: "release-2026-09-04",
        resultValidatedAt: validatedAt,
        pdfValidatedAt: validatedAt,
      }),
    ]);
    const state = await context.db.query.patientAnalysisState.findFirst({
      where: and(
        eq(patientAnalysisState.patientId, PATIENT_ID),
        eq(patientAnalysisState.reportFamily, "guideline_analysis"),
      ),
    });
    expect(state).toMatchObject({
      currentness: "current",
      artifactId: "guideline-artifact-1",
      snapshotId: "snapshot-current-1",
      releaseSetId: "release-2026-09-04",
    });
    expect(
      await context.db
        .select()
        .from(caseRefreshEvents)
        .where(eq(caseRefreshEvents.eventId, pdfEvent.eventId)),
    ).toHaveLength(1);
    expect(
      await context.db
        .select()
        .from(analysisAdmissionReservations)
        .where(eq(analysisAdmissionReservations.id, "reservation-guideline-1")),
    ).toEqual([expect.objectContaining({ state: "released" })]);
    await context.db
      .delete(guidelineJobs)
      .where(eq(guidelineJobs.id, "case-refresh-guideline-job"));
    await context.db
      .delete(guidelineAnalysisRuns)
      .where(eq(guidelineAnalysisRuns.id, "guideline-artifact-1"));
  });

  it("admits bounded independent work and leaves dependencies blocked", async () => {
    const refresh = (await context.db.select().from(caseRefreshes))[0];
    if (!refresh) throw new Error("refresh fixture missing");
    await processCaseRefreshMessage(context.env, {
      version: 1,
      type: "refresh_requested",
      eventId: "refresh-admission-event-1",
      refreshId: refresh.id,
      occurredAt: Date.now(),
    });

    const items = await context.db
      .select()
      .from(caseRefreshItems)
      .where(eq(caseRefreshItems.refreshId, refresh.id))
      .orderBy(asc(caseRefreshItems.sequence));
    expect(items.map(({ workType, status }) => [workType, status])).toEqual([
      ["guideline_recommendation", "queued"],
      ["guideline_analysis", "completed"],
      ["second_opinion", "queued"],
      ["trial_candidate_assessment", "queued"],
      ["molecular_tumor_board", "not_applicable"],
    ]);
    expect(
      await context.db
        .select()
        .from(llmJobs)
        .where(eq(llmJobs.releaseSetId, refresh.releaseSetId)),
    ).toHaveLength(4);
    expect(context.queues.secondOpinion.drain()).toHaveLength(1);
    expect(context.queues.guideline.drain()).toHaveLength(1);
    expect(context.queues.trialMatching.drain()).toHaveLength(1);
    expect(
      await context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.serviceType, "molecular_tumor_board"),
      }),
    ).toBeUndefined();
  });

  it("switches the legacy route adapter when the release pointer activates", async () => {
    const now = new Date("2026-09-04T08:10:00.000Z");
    await context.db.insert(releaseActivations).values({
      id: "global",
      activeReleaseSetId: "release-2026-09-04",
      revision: 1,
      activatedBy: "admin_user_default",
      activatedAt: now,
      updatedAt: now,
    });
    const existing = (await context.db.select().from(caseRefreshes))[0];
    if (!existing) throw new Error("refresh fixture missing");

    // The previous activation can still have work awaiting dispatch.
    await context.db
      .update(caseRefreshes)
      .set({ status: "planned" })
      .where(eq(caseRefreshes.id, existing.id));
    const started = await startProxyPatientRunAll(context.env, {
      patientId: PATIENT_ID,
      requestedBy: PATIENT_ID,
      billingUserId: PATIENT_ID,
      userRole: "patient",
      language: "en",
      sources: { pathologyReport: null, genomicsReport: null },
    });
    if (!started.success) throw new Error("refresh did not start");
    expect(started.runId).not.toBe(existing.id);
    expect(
      await context.db.query.caseRefreshes.findFirst({
        where: eq(caseRefreshes.id, started.runId),
      }),
    ).toMatchObject({
      activationRevision: 1,
      releaseSetId: existing.releaseSetId,
      snapshotId: existing.snapshotId,
    });
    expect(context.queues.caseRefresh.drain()).toEqual([
      expect.objectContaining({
        type: "refresh_requested",
        refreshId: started.runId,
      }),
    ]);
    // D1 stores these timestamps in seconds. Both runs can start in one tick.
    await context.db
      .update(caseRefreshes)
      .set({ createdAt: existing.createdAt })
      .where(eq(caseRefreshes.id, started.runId));
    const polling = await getLatestRunAllPollingSnapshot(PATIENT_ID);
    expect(polling?.run).toMatchObject({
      id: started.runId,
      orchestrationVersion: 3,
    });
    expect(polling?.children).toHaveLength(5);
  });

  async function seedPaidSnapshot(balance: number) {
    const patientId = randomUUID();
    const now = new Date();
    const template = await context.db.query.patientContextSnapshots.findFirst({
      where: eq(patientContextSnapshots.id, "snapshot-current-1"),
    });
    if (!template) throw new Error("missing template fixture");
    await context.db.insert(user).values({
      id: patientId,
      name: "Synthetic patient",
      email: `${patientId}@example.com`,
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(creditBalances).values({
      userId: patientId,
      balance,
      lifetimePurchased: balance,
      createdAt: now,
      updatedAt: now,
    });
    const snapshotId = randomUUID();
    await context.db.insert(patientContextSnapshots).values({
      ...template,
      id: snapshotId,
      patientId,
      inputHash: randomUUID(),
    });
    return {
      patientId,
      actorId: patientId,
      billingOwnerId: patientId,
      snapshotId,
      trigger: "user_request" as const,
    };
  }

  it.each([27, 36])(
    "does not reserve unavailable MTB work for balances of %i",
    async (balance) => {
      context.env.FREE_TRIAL_CREDITS = "0";
      const request = await seedPaidSnapshot(balance);
      const receipt = await requestCaseRefresh({
        ...request,
        idempotencyKey: "paid-bundle",
      });
      const items = await context.db
        .select()
        .from(caseRefreshItems)
        .where(eq(caseRefreshItems.refreshId, receipt.refreshId));
      expect(
        items.find((i) => i.workType === "molecular_tumor_board"),
      ).toMatchObject({
        status: "not_applicable",
        paymentRecordId: null,
      });
      expect(
        await context.db.query.creditBalances.findFirst({
          where: eq(creditBalances.userId, request.patientId),
        }),
      ).toMatchObject({ balance: balance - 27, reservedBalance: 27 });
    },
  );

  it("retries only unfunded families after top-up without restarting active work", async () => {
    context.env.FREE_TRIAL_CREDITS = "0";
    const request = await seedPaidSnapshot(9);
    const initial = await requestCaseRefresh({
      ...request,
      requestedFamilies: ["second_opinion"],
      idempotencyKey: "original",
    });
    const readFamily = (
      workType: typeof caseRefreshItems.$inferSelect.workType,
    ) =>
      context.db.query.caseRefreshItems.findFirst({
        where: and(
          eq(caseRefreshItems.refreshId, initial.refreshId),
          eq(caseRefreshItems.workType, workType),
        ),
      });
    const originalItem = await readFamily("second_opinion");
    if (!originalItem) throw new Error("missing initial item fixture");
    const extension = {
      ...request,
      requestedFamilies: ["trial_candidate_assessment" as const],
    };
    await expect(
      requestCaseRefresh({
        ...extension,
        idempotencyKey: "unfunded-extension",
      }),
    ).rejects.toThrow("Payment required");
    expect(await readFamily("trial_candidate_assessment")).toMatchObject({
      status: "canceled",
      terminalReason: "payment_required",
    });
    expect(await readFamily("second_opinion")).toEqual(originalItem);

    await context.db
      .update(creditBalances)
      .set({ balance: 9 })
      .where(eq(creditBalances.userId, request.patientId));
    const retried = await requestCaseRefresh({
      ...extension,
      idempotencyKey: "funded-retry",
    });
    expect(retried.refreshId).toBe(initial.refreshId);
    await requestCaseRefresh({ ...extension, idempotencyKey: "funded-retry" });
    await requestCaseRefresh({
      ...extension,
      idempotencyKey: "second-explicit-retry",
    });
    const item = await readFamily("trial_candidate_assessment");
    expect(item).toMatchObject({
      status: "planned",
      terminalReason: null,
      paymentRecordId: expect.any(String),
    });
    expect(await readFamily("second_opinion")).toEqual(originalItem);
    const payments = await context.db.query.jobPaymentRecords.findMany({
      where: eq(jobPaymentRecords.userId, request.patientId),
    });
    expect(payments.map(({ paymentStatus }) => paymentStatus).sort()).toEqual([
      "reservation_failed",
      "reserved",
      "reserved",
    ]);
    expect(
      await context.db.query.creditBalances.findFirst({
        where: eq(creditBalances.userId, request.patientId),
      }),
    ).toMatchObject({ balance: 0, reservedBalance: 18 });
  });
});
