import {
  admitReadyCaseRefreshItems,
  processCaseRefreshMessage,
} from "@workers/case-refresh/orchestrator";
import notificationWorker from "@workers/notifications";
import paymentWorker from "@workers/payments";
import {
  createPaymentQueueMessage,
  createReminderQueueMessage,
} from "@workers/shared/queues";
import { eq, sql } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getWorkloadDefinition } from "~/lib/case-refresh/workloads";
import {
  analysisAdmissionReservations,
  caseRefreshes,
  caseRefreshItems,
  emailNotifications,
  guidelineJobs,
  llmJobs,
  patientAnalysisState,
  patientContextSnapshots,
  paymentBatches,
  releaseContracts,
  releaseSets,
  reminderDeliveries,
  reminderSchedules,
  user,
} from "~/lib/database/schema";
import { processEmailNotifications } from "~/lib/jobs/process-email-notifications.server";
import { getPatientAnalysisState } from "~/lib/services/case-refresh.server";
import { recoverPaymentBatchDispatches } from "~/lib/services/payment-batches.server";
import { runRecoveryPass } from "./utils/case-refresh-recovery";
import { createPaymentLeaseFixture } from "./utils/payout-receipt";
import { createTestContext } from "./utils/test-env";

vi.mock("~/lib/jobs/todo-reminders.server", () => ({
  processTodoReminders: vi.fn(),
}));

let context: Awaited<ReturnType<typeof createTestContext>>;
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  runtime.__CLOUDFLARE_ENV__ = context.env;
  const now = new Date();
  await context.db.insert(user).values({
    id: "audit-patient",
    name: "Fixture",
    email: "fixture@example.invalid",
    emailVerified: true,
    role: "patient",
    createdAt: now,
    updatedAt: now,
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  delete runtime.__CLOUDFLARE_ENV__;
  context.dispose();
});

async function seedRefresh(status: "admitted" | "retrying", expired: boolean) {
  const now = new Date();
  await context.db.insert(releaseSets).values({
    id: "audit-release",
    gitSha: "fixture",
    lockfileDigest: "fixture",
    migrationHighWaterMark: "0071",
    manifestDigest: "fixture",
    status: "prepared",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(releaseContracts).values({
    id: "audit-contract",
    releaseSetId: "audit-release",
    reportFamily: "guideline_recommendation",
    model: "fixture",
    promptVersion: 1,
    schemaVersion: 1,
    policyVersion: "fixture",
    requiresPdf: false,
    createdAt: now,
  });
  await context.db.insert(patientContextSnapshots).values({
    id: "audit-snapshot",
    patientId: "audit-patient",
    snapshotLevel: "patient",
    inputHash: "fixture",
    documentCount: 1,
    summary: "Fixture",
    generatedAt: now,
    lastAccessedAt: now,
    createdAt: now,
  });
  await context.db.insert(caseRefreshes).values({
    id: "audit-refresh",
    patientId: "audit-patient",
    trigger: "user_request",
    actorKind: "user",
    actorId: "audit-patient",
    billingOwnerId: "audit-patient",
    snapshotId: "audit-snapshot",
    releaseSetId: "audit-release",
    policyVersion: "fixture",
    status: "queued",
    initializedRevision: 1,
    idempotencyKey: "audit-refresh",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(caseRefreshItems).values({
    id: "audit-item",
    refreshId: "audit-refresh",
    sequence: 0,
    workType: "guideline_recommendation",
    initializedAt: now,
    status,
    admissionWeight: 1,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(analysisAdmissionReservations).values({
    id: "audit-reservation",
    refreshItemId: "audit-item",
    releaseSetId: "audit-release",
    worker: "guideline",
    weight: 1,
    state: "active",
    leaseToken: "audit-lease",
    leaseExpiresAt: new Date(now.getTime() + (expired ? -60_000 : 600_000)),
    createdAt: now,
    updatedAt: now,
  });
}

it("recovers an interruption after admission", async () => {
  await seedRefresh("admitted", true);
  const dispatch = vi
    .spyOn(getWorkloadDefinition("guideline_recommendation"), "dispatch")
    .mockResolvedValue({ status: "not_applicable", reason: "no_condition" });
  await runRecoveryPass(context.env);
  await runRecoveryPass(context.env);
  expect(await context.db.query.caseRefreshItems.findFirst()).toMatchObject({
    status: "not_applicable",
    canonicalJobId: null,
  });
  expect(
    await context.db.query.analysisAdmissionReservations.findFirst(),
  ).toMatchObject({ state: "released" });
  expect(dispatch).toHaveBeenCalledOnce();
});

it("relinks only the admitted execution generation and retains its capacity without redispatch", async () => {
  await seedRefresh("admitted", false);
  await context.db
    .update(caseRefreshItems)
    .set({ retryGeneration: 2 })
    .where(eq(caseRefreshItems.id, "audit-item"));
  const now = new Date();
  for (const generation of [1, 2]) {
    await context.db.insert(llmJobs).values({
      id: `existing-job-${generation}`,
      releaseSetId: "audit-release",
      worker: "guideline",
      jobType: "recommendation",
      patientId: "audit-patient",
      refreshItemId: "audit-item",
      status: generation === 1 ? "completed" : "queued",
      idempotencyKey:
        generation === 1
          ? "case-refresh-item:audit-item"
          : "case-refresh-item:audit-item:generation:2",
      queuedAt: now,
      availableAt: now,
      createdAt: now,
      updatedAt: now,
    });
  }
  const dispatch = vi.spyOn(
    getWorkloadDefinition("guideline_recommendation"),
    "dispatch",
  );
  await admitReadyCaseRefreshItems(context.env, "audit-refresh");
  expect(await context.db.query.caseRefreshItems.findFirst()).toMatchObject({
    status: "admitted",
    canonicalJobId: null,
  });
  // Simulate interruption after registration, before the item was linked.
  await context.db
    .update(analysisAdmissionReservations)
    .set({ leaseExpiresAt: new Date(now.getTime() - 60_000) })
    .where(eq(analysisAdmissionReservations.id, "audit-reservation"));
  await admitReadyCaseRefreshItems(context.env, "audit-refresh");
  expect(await context.db.query.caseRefreshItems.findFirst()).toMatchObject({
    status: "queued",
    canonicalJobId: "existing-job-2",
    retryGeneration: 2,
  });
  expect(
    await context.db.query.analysisAdmissionReservations.findFirst(),
  ).toMatchObject({ state: "active", leaseToken: "audit-lease" });
  expect(
    await context.db.all(sql`SELECT job_id FROM case_live_admissions`),
  ).toEqual([{ job_id: "existing-job-2" }]);
  expect(dispatch).not.toHaveBeenCalled();
  expect(await context.db.select().from(llmJobs)).toHaveLength(2);
});

it("keeps the winning admission reserved", async () => {
  await seedRefresh("retrying", false);
  const dispatch = vi
    .spyOn(getWorkloadDefinition("guideline_recommendation"), "dispatch")
    .mockImplementation(async () => {
      const now = new Date();
      await context.db.insert(llmJobs).values({
        id: "audit-canonical",
        worker: "guideline",
        jobType: "recommendation",
        patientId: "audit-patient",
        status: "queued",
        phase: "queued",
        priority: "background",
        refreshItemId: "audit-item",
        availableAt: now,
        queuedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      return { status: "queued", canonicalJobId: "audit-canonical" };
    });
  const results = await Promise.all([
    admitReadyCaseRefreshItems(context.env, "audit-refresh"),
    admitReadyCaseRefreshItems(context.env, "audit-refresh"),
  ]);
  expect(dispatch).toHaveBeenCalledOnce();
  expect(results.reduce((total, result) => total + result.admitted, 0)).toBe(1);
  expect(await context.db.query.caseRefreshItems.findFirst()).toMatchObject({
    status: "queued",
  });
  expect(
    await context.db.query.analysisAdmissionReservations.findFirst(),
  ).toMatchObject({ state: "active" });
});

it("excludes attachment work from generic email delivery", async () => {
  const now = new Date();
  await context.db.insert(emailNotifications).values({
    id: "report-email:audit",
    to: "fixture@example.invalid",
    subject: "Report",
    template: "report_email",
    data: JSON.stringify({
      reportType: "second_opinion",
      reportId: "fixture",
      pdfR2Key: "fixture.pdf",
    }),
    status: "pending",
    retryCount: 1,
    scheduledAt: new Date(now.getTime() - 60_000),
    createdAt: now,
    updatedAt: now,
  });
  const send = vi.fn();
  await processEmailNotifications(undefined, {
    database: context.db,
    send,
    now,
  });
  expect(await context.db.query.emailNotifications.findFirst()).toMatchObject({
    status: "pending",
    lastError: null,
  });
  expect(send).not.toHaveBeenCalled();
});

it("records a reminder as sent only with a provider receipt", async () => {
  const now = new Date();
  await context.db.insert(reminderSchedules).values({
    id: "audit-schedule",
    patientId: "audit-patient",
    scheduleType: "daily_digest",
    cadence: "daily",
    sendMinutes: 480,
    timezone: "UTC",
    channels: '["email"]',
    active: true,
    nextRunAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(reminderDeliveries).values({
    id: "audit-delivery",
    scheduleId: "audit-schedule",
    patientId: "audit-patient",
    channel: "email",
    status: "queued",
    scheduledFor: now,
    createdAt: now,
    updatedAt: now,
  });
  const send = vi.fn().mockResolvedValue({ messageId: "reminder-receipt" });
  Object.assign(context.env, { EMAIL: { send } });
  const body = createReminderQueueMessage({
    deliveryId: "audit-delivery",
    scheduleId: "audit-schedule",
    patientId: "audit-patient",
    cadence: "daily",
    channels: ["email"],
    scheduledFor: Math.floor(now.getTime() / 1000),
  });
  const ack = vi.fn();
  await notificationWorker.queue(
    {
      queue: "polaris-notifications",
      messages: [
        { id: "audit", timestamp: now, attempts: 1, body, ack, retry: vi.fn() },
      ],
      ackAll: vi.fn(),
      retryAll: vi.fn(),
    } as unknown as MessageBatch<typeof body>,
    context.env,
    {
      waitUntil: vi.fn(),
      passThroughOnException: vi.fn(),
    } as unknown as ExecutionContext,
  );
  expect(await context.db.query.reminderDeliveries.findFirst()).toMatchObject({
    status: "sent",
  });
  expect(send).toHaveBeenCalledOnce();
  expect(await context.db.select().from(emailNotifications)).toHaveLength(1);
  expect(ack).toHaveBeenCalledOnce();
});

async function seedTerminalJob(status: "failed" | "completed") {
  const now = new Date();
  await context.db.insert(llmJobs).values({
    id: "audit-canonical",
    worker: "guideline",
    jobType: "recommendation",
    patientId: "audit-patient",
    status,
    phase: status,
    priority: "background",
    refreshItemId: "audit-item",
    releaseSetId: "audit-release",
    policyVersion: "fixture",
    promptVersion: 1,
    schemaVersion: 1,
    resultRef: status === "completed" ? "audit-canonical" : null,
    availableAt: now,
    queuedAt: now,
    completedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db
    .update(caseRefreshItems)
    .set({ status: "running", canonicalJobId: "audit-canonical" })
    .where(eq(caseRefreshItems.id, "audit-item"));
  await context.db.insert(patientAnalysisState).values({
    id: "audit-state",
    patientId: "audit-patient",
    reportFamily: "guideline_recommendation",
    currentness: "refreshing",
    refreshId: "audit-refresh",
    refreshItemId: "audit-item",
    snapshotId: "audit-snapshot",
    releaseSetId: "audit-release",
    artifactId: "previous-report",
    updatedAt: now,
  });
  return now;
}

it("settles a failed root projection", async () => {
  await seedRefresh("retrying", false);
  const now = await seedTerminalJob("failed");
  await processCaseRefreshMessage(context.env, {
    version: 2,
    type: "canonical_job_transition",
    eventId: "audit-failure-event",
    refreshItemId: "audit-item",
    canonicalJobId: "audit-canonical",
    state: "failed",
    failureCode: "provider_unavailable",
    occurredAt: now.getTime(),
  });
  await runRecoveryPass(context.env);
  expect(await context.db.query.caseRefreshItems.findFirst()).toMatchObject({
    status: "failed",
  });
  expect(await context.db.query.caseRefreshes.findFirst()).toMatchObject({
    status: "failed",
  });
  expect(
    (await getPatientAnalysisState("audit-patient")).families[0],
  ).toMatchObject({ currentness: "failed" });
});

it("schedules the newer snapshot while preserving the published artifact", async () => {
  await seedRefresh("retrying", false);
  const now = await seedTerminalJob("completed");
  await context.db
    .update(releaseSets)
    .set({ status: "active" })
    .where(eq(releaseSets.id, "audit-release"));
  await context.db.insert(guidelineJobs).values({
    id: "audit-canonical",
    patientId: "audit-patient",
    type: "recommendation",
    status: "completed",
    result: '{"recommendations":["fixture"]}',
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  for (const family of [
    "guideline_analysis",
    "second_opinion",
    "trial_candidate_assessment",
    "molecular_tumor_board",
  ] as const) {
    await context.db.insert(releaseContracts).values({
      id: `contract-${family}`,
      releaseSetId: "audit-release",
      reportFamily: family,
      model: "fixture",
      promptVersion: 1,
      schemaVersion: 1,
      policyVersion: "fixture",
      requiresPdf: false,
      createdAt: now,
    });
  }
  const newer = new Date(now.getTime() + 60_000);
  await context.db.insert(patientContextSnapshots).values({
    id: "audit-newer-snapshot",
    patientId: "audit-patient",
    snapshotLevel: "patient",
    inputHash: "newer",
    documentCount: 2,
    summary: "Fixture",
    generatedAt: newer,
    lastAccessedAt: newer,
    createdAt: newer,
  });
  await processCaseRefreshMessage(context.env, {
    version: 1,
    type: "snapshot_changed",
    eventId: "audit-snapshot-event",
    patientId: "audit-patient",
    previousSnapshotId: "audit-snapshot",
    currentSnapshotId: "audit-newer-snapshot",
    changedInsightIds: [],
    occurredAt: newer.getTime(),
  });
  await processCaseRefreshMessage(context.env, {
    version: 2,
    type: "canonical_job_transition",
    eventId: "audit-success-event",
    refreshItemId: "audit-item",
    canonicalJobId: "audit-canonical",
    state: "completed",
    resultArtifactId: "audit-canonical",
    occurredAt: newer.getTime(),
  });
  await runRecoveryPass(context.env);
  expect(await context.db.query.caseRefreshItems.findFirst()).toMatchObject({
    status: "completed",
  });
  expect(await context.db.select().from(caseRefreshes)).toHaveLength(2);
  expect(
    (await getPatientAnalysisState("audit-patient")).families[0],
  ).toMatchObject({
    snapshotId: "audit-newer-snapshot",
    artifactId: "previous-report",
  });
});

it("recovers lost payment dispatch and expired submission leases", async () => {
  const now = new Date();
  const batchId = await createPaymentLeaseFixture(
    context.db,
    "audit-patient",
    now,
  );
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ message: "temporarily unavailable" }), {
      status: 503,
    }),
  );
  vi.stubGlobal("fetch", fetchMock);
  Object.assign(context.env, {
    PAYMENT_PROVIDER_BASE_URL: "https://payments.example.invalid",
    PAYMENT_PROVIDER_API_KEY: "synthetic-fixture",
  });
  const body = createPaymentQueueMessage({
    batchId,
    processor: "fixture",
    submittedBy: "audit-patient",
  });
  const retry = vi.fn();
  await paymentWorker.queue(
    {
      queue: "polaris-payments",
      messages: [
        {
          id: "audit-payment",
          timestamp: now,
          attempts: 4,
          body,
          ack: vi.fn(),
          retry,
        },
      ],
      ackAll: vi.fn(),
      retryAll: vi.fn(),
    } as unknown as MessageBatch<typeof body>,
    context.env,
    {
      waitUntil: vi.fn(),
      passThroughOnException: vi.fn(),
    } as unknown as ExecutionContext,
  );
  expect(fetchMock).toHaveBeenCalledOnce();
  expect(retry).toHaveBeenCalledOnce(); // Config default only permits four total deliveries.
  expect(await context.db.query.paymentBatches.findFirst()).toMatchObject({
    status: "pending",
    retryAttempts: 4,
  });
  const send = vi.fn();
  await context.db
    .update(paymentBatches)
    .set({ queueEnqueuedAt: new Date(now.getTime() - 16 * 60_000) });
  await recoverPaymentBatchDispatches(context.db, { send } as unknown as Queue);
  expect(send).toHaveBeenCalledOnce();
  await context.db.update(paymentBatches).set({
    status: "submitting",
    submissionLeaseExpiresAt: new Date(now.getTime() - 60_000),
  });
  await recoverPaymentBatchDispatches(context.db, { send } as unknown as Queue);
  expect(send).toHaveBeenCalledTimes(2);
});
