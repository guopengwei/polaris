import { randomUUID } from "node:crypto";
import { processCaseRefreshMessage } from "@workers/case-refresh/orchestrator";
import { claimDocumentJobForProcessing } from "@workers/doc/job-claim";
import { repairPendingPatientSnapshots } from "@workers/doc/snapshot-refresh";
import { createGuidelineOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { terminalizeLlmJob } from "@workers/shared/llm-jobs/runtime";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  caseRefreshes,
  caseRefreshItems,
  documentInsights,
  documentProcessingJobs,
  documents,
  guidelineJobs,
  llmJobs,
  patientAnalysisState,
  patientContextSnapshots,
  patientProfiles,
  releaseContracts,
  releaseSets,
  trialMatchingJobs,
  trialSearchPdfs,
  user,
} from "~/lib/database/schema";
import {
  ensureLatestSnapshot,
  updatePatientContextSnapshot,
} from "~/lib/services/patient-context.server";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";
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
async function patient() {
  const id = randomUUID();
  await context.db.insert(user).values({
    id,
    name: "Local review fixture",
    email: `${id}@example.test`,
    emailVerified: true,
    role: "patient",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return id;
}

it("rejects stale attempts before changing the report owner", async () => {
  const patientId = await patient();
  const id = randomUUID();
  await context.db.insert(guidelineJobs).values({
    id,
    patientId,
    type: "recommendation",
    status: "processing",
    queuedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  await context.db.insert(llmJobs).values({
    id,
    patientId,
    worker: "guideline",
    jobType: "recommendation",
    status: "processing",
    attempt: 2,
    traceId: "new-owner",
    legacyJobId: id,
    availableAt: new Date(),
    queuedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  const accepted = await terminalizeLlmJob(context.db, {
    jobId: id,
    attempt: 1,
    traceId: "stale-owner",
    owner: createGuidelineOwnerTerminalizer(context.db),
    outcome: { status: "failed", code: "provider_failed" },
  });
  expect(accepted).toBe(false);
  expect(
    await context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, id) }),
  ).toMatchObject({ status: "processing", attempt: 2, traceId: "new-owner" });
  expect(
    await context.db.query.guidelineJobs.findFirst({
      where: eq(guidelineJobs.id, id),
    }),
  ).toMatchObject({ status: "processing" });
});

it("selects a reused historical snapshot when clinical state returns from B to A", async () => {
  const patientId = await patient();
  await context.db.insert(patientProfiles).values({
    patientId,
    primaryDiagnosis: "Breast cancer",
    diagnosisStage: "II",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  const a = await ensureLatestSnapshot(context.db, patientId);
  await context.db
    .update(patientProfiles)
    .set({ diagnosisStage: "III" })
    .where(eq(patientProfiles.patientId, patientId));
  const b = await ensureLatestSnapshot(context.db, patientId);
  expect(b?.id).not.toBe(a?.id);
  await context.db
    .update(patientProfiles)
    .set({ diagnosisStage: "II" })
    .where(eq(patientProfiles.patientId, patientId));
  const reverted = await updatePatientContextSnapshot(context.db, patientId);
  expect(reverted).toMatchObject({ updated: true, snapshotId: a?.id });
  expect((await getLatestPatientSnapshot(context.db, patientId))?.id).toBe(
    a?.id,
  );
  expect((await ensureLatestSnapshot(context.db, patientId))?.id).toBe(a?.id);
});

it("preserves newer current artifacts on distinct old completion events", async () => {
  const patientId = await patient();
  const releaseId = randomUUID();
  const t = new Date("2026-10-12T12:00:00Z");
  await context.db.insert(releaseSets).values({
    id: releaseId,
    gitSha: "fixture",
    lockfileDigest: "fixture",
    migrationHighWaterMark: "0071",
    manifestDigest: randomUUID(),
    status: "active",
    createdAt: t,
    updatedAt: t,
  });
  await context.db.insert(releaseContracts).values({
    id: randomUUID(),
    releaseSetId: releaseId,
    reportFamily: "guideline_recommendation",
    model: "fixture",
    promptVersion: 1,
    schemaVersion: 1,
    policyVersion: "fixture",
    requiresPdf: false,
    createdAt: t,
  });
  const s1 = randomUUID();
  const s2 = randomUUID();
  for (const [index, id] of [s1, s2].entries())
    await context.db.insert(patientContextSnapshots).values({
      id,
      patientId,
      snapshotLevel: "patient",
      inputHash: id,
      summary: id,
      documentCount: 0,
      generatedAt: new Date(t.getTime() + index * 1000),
      createdAt: new Date(t.getTime() + index * 1000),
      lastAccessedAt: t,
    });
  const refreshId = randomUUID();
  const itemId = randomUUID();
  const jobId = randomUUID();
  await context.db.insert(caseRefreshes).values({
    id: refreshId,
    patientId,
    trigger: "operator",
    actorKind: "system",
    billingOwnerId: patientId,
    snapshotId: s1,
    releaseSetId: releaseId,
    policyVersion: "fixture",
    status: "completed",
    idempotencyKey: refreshId,
    createdAt: t,
    updatedAt: t,
  });
  await context.db.insert(guidelineJobs).values({
    id: jobId,
    patientId,
    type: "recommendation",
    status: "completed",
    result: JSON.stringify({ recommendations: [] }),
    queuedAt: t,
    completedAt: t,
    createdAt: t,
    updatedAt: t,
  });
  await context.db.insert(llmJobs).values({
    id: jobId,
    patientId,
    worker: "guideline",
    jobType: "recommendation",
    status: "completed",
    attempt: 1,
    refreshItemId: itemId,
    releaseSetId: releaseId,
    policyVersion: "fixture",
    promptVersion: 1,
    schemaVersion: 1,
    resultRef: jobId,
    availableAt: t,
    queuedAt: t,
    completedAt: t,
    createdAt: t,
    updatedAt: t,
  });
  await context.db.insert(caseRefreshItems).values({
    id: itemId,
    refreshId,
    sequence: 0,
    workType: "guideline_recommendation",
    canonicalJobId: jobId,
    status: "completed",
    admissionWeight: 1,
    createdAt: t,
    updatedAt: t,
  });
  const stateId = randomUUID();
  await context.db.insert(patientAnalysisState).values({
    id: stateId,
    patientId,
    reportFamily: "guideline_recommendation",
    currentness: "current",
    artifactId: "newer-validated-artifact",
    snapshotId: s2,
    releaseSetId: releaseId,
    updatedAt: new Date(t.getTime() + 2000),
  });
  await processCaseRefreshMessage(context.env as Env, {
    version: 2,
    type: "canonical_job_transition",
    eventId: randomUUID(),
    refreshItemId: itemId,
    canonicalJobId: jobId,
    state: "completed",
    resultArtifactId: jobId,
    occurredAt: t.getTime(),
  });
  expect(
    await context.db.query.patientAnalysisState.findFirst({
      where: eq(patientAnalysisState.id, stateId),
    }),
  ).toMatchObject({
    currentness: "current",
    artifactId: "newer-validated-artifact",
    snapshotId: s2,
  });
});

it("repairs snapshot work durably marked at document completion", async () => {
  const patientId = await patient();
  const documentId = randomUUID();
  const jobId = randomUUID();
  const now = new Date();
  await context.db.insert(patientProfiles).values({
    patientId,
    primaryDiagnosis: "Breast cancer",
    createdAt: now,
    updatedAt: now,
  });
  const prior = await ensureLatestSnapshot(context.db, patientId);
  // The durable state immediately after completeJob, before snapshot refresh.
  await context.db.insert(documents).values({
    id: documentId,
    patientId,
    title: "Fixture pathology",
    documentType: "pathology_report",
    sourceType: "upload",
    storageKey: documentId,
    checksum: documentId,
    contentType: "text/plain",
    sizeBytes: 100,
    status: "ready",
    priority: "standard",
    uploadedBy: patientId,
    uploadedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(documentProcessingJobs).values({
    id: jobId,
    documentId,
    patientId,
    jobType: "ingest",
    status: "completed",
    currentStage: "snapshot_refresh_pending",
    attempts: 1,
    maxAttempts: 5,
    traceId: randomUUID(),
    queuedAt: now,
    startedAt: now,
    completedAt: now,
    updatedAt: now,
  });
  await context.db.insert(documentInsights).values({
    jobId,
    documentId,
    patientId,
    summary: "New source observation",
    createdAt: now,
    updatedAt: now,
  });
  const logger = { info() {}, warn() {} };
  expect(
    await claimDocumentJobForProcessing(context.db, { jobId }, 2, now, logger),
  ).toEqual({ claimed: false });
  expect(
    await repairPendingPatientSnapshots(context.env as Env, logger),
  ).toEqual({ scanned: 1, repaired: 1, failed: 0 });
  expect((await getLatestPatientSnapshot(context.db, patientId))?.id).not.toBe(
    prior?.id,
  );
  // A rebuild really is required; the persisted current data now hashes differently.
  expect((await ensureLatestSnapshot(context.db, patientId))?.id).not.toBe(
    prior?.id,
  );
});

it("waits for a delayed PDF without exhausting analysis retries", async () => {
  const patientId = await patient();
  const releaseId = randomUUID();
  const snapshotId = randomUUID();
  const refreshId = randomUUID();
  const itemId = randomUUID();
  const jobId = randomUUID();
  const now = new Date();
  await context.db.insert(releaseSets).values({
    id: releaseId,
    gitSha: "fixture",
    lockfileDigest: "fixture",
    migrationHighWaterMark: "0071",
    manifestDigest: randomUUID(),
    status: "prepared",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(releaseContracts).values({
    id: randomUUID(),
    releaseSetId: releaseId,
    reportFamily: "trial_candidate_assessment",
    model: "fixture",
    promptVersion: 1,
    schemaVersion: 1,
    policyVersion: "fixture",
    requiresPdf: true,
    createdAt: now,
  });
  await context.db.insert(patientContextSnapshots).values({
    id: snapshotId,
    patientId,
    snapshotLevel: "patient",
    inputHash: snapshotId,
    summary: "fixture",
    documentCount: 0,
    generatedAt: now,
    createdAt: now,
    lastAccessedAt: now,
  });
  await context.db.insert(caseRefreshes).values({
    id: refreshId,
    patientId,
    trigger: "operator",
    actorKind: "system",
    billingOwnerId: patientId,
    snapshotId,
    releaseSetId: releaseId,
    policyVersion: "fixture",
    status: "running",
    idempotencyKey: refreshId,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(trialMatchingJobs).values({
    id: jobId,
    patientId,
    requestedBy: patientId,
    contextHash: snapshotId,
    snapshotId,
    language: "en",
    status: "completed",
    traceId: randomUUID(),
    queuedAt: now,
    completedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(llmJobs).values({
    id: jobId,
    patientId,
    worker: "trial-matcher",
    jobType: "match",
    status: "completed",
    attempt: 1,
    refreshItemId: itemId,
    releaseSetId: releaseId,
    policyVersion: "fixture",
    promptVersion: 1,
    schemaVersion: 1,
    resultRef: jobId,
    availableAt: now,
    queuedAt: now,
    completedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(caseRefreshItems).values({
    id: itemId,
    refreshId,
    sequence: 0,
    workType: "trial_candidate_assessment",
    canonicalJobId: jobId,
    status: "running",
    admissionWeight: 1,
    createdAt: now,
    updatedAt: now,
  });
  const transition = () =>
    processCaseRefreshMessage(context.env as Env, {
      version: 2,
      type: "canonical_job_transition",
      eventId: randomUUID(),
      refreshItemId: itemId,
      canonicalJobId: jobId,
      state: "completed",
      resultArtifactId: jobId,
      occurredAt: now.getTime(),
    });
  await transition();
  await transition();
  await transition();
  expect(
    await context.db.query.caseRefreshItems.findFirst({
      where: eq(caseRefreshItems.id, itemId),
    }),
  ).toMatchObject({ status: "retrying", retryGeneration: 1 });
  await context.db.insert(trialSearchPdfs).values({
    id: jobId,
    patientId,
    contextHash: snapshotId,
    pdfKey: "fixture.pdf",
    matchCount: 0,
    createdAt: now,
  });
  await transition();
  expect(
    await context.db.query.caseRefreshItems.findFirst({
      where: eq(caseRefreshItems.id, itemId),
    }),
  ).toMatchObject({ status: "completed" });
  expect(
    await context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, jobId) }),
  ).toMatchObject({ status: "completed" });
});

it("resumes persisted terminal intent and fences intervening claims", async () => {
  const patientId = await patient();
  const id = randomUUID();
  const now = new Date();
  await context.db.insert(llmJobs).values({
    id,
    patientId,
    worker: "guideline",
    jobType: "recommendation",
    status: "processing",
    attempt: 1,
    traceId: "owner",
    availableAt: now,
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  let calls = 0;
  const owner = {
    complete: async () => {
      await context.db
        .update(llmJobs)
        .set({ attempt: 2, traceId: "intruder", status: "queued" })
        .where(eq(llmJobs.id, id));
      expect(
        await context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, id) }),
      ).toMatchObject({ attempt: 1, traceId: "owner", status: "processing" });
      if (++calls === 1) throw new Error("settlement interrupted");
      return undefined;
    },
    fail: async () => {
      throw new Error("opposing outcome must not run");
    },
  };
  await expect(
    terminalizeLlmJob(context.db, {
      jobId: id,
      attempt: 1,
      traceId: "owner",
      owner,
      outcome: { status: "completed", resultRef: "artifact" },
    }),
  ).rejects.toThrow("settlement interrupted");
  expect(
    await terminalizeLlmJob(context.db, {
      jobId: id,
      owner,
      outcome: { status: "failed", code: "late_error" },
    }),
  ).toBe(false);
  expect(
    await terminalizeLlmJob(context.db, {
      jobId: id,
      owner,
      outcome: { status: "completed" },
    }),
  ).toBe(true);
  expect(
    await context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, id) }),
  ).toMatchObject({ status: "completed", attempt: 1, resultRef: "artifact" });
});
