import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  analysisReportUpgradeGrants,
  jobPaymentRecords,
  user,
} from "~/lib/database/schema";
import {
  completePersistedAnalysisReportUpgrade,
  createAnalysisReportUpgradeStore,
  releaseFailedAnalysisReportUpgradeJob,
} from "~/lib/services/analysis-report-upgrade.server";

import { createTestContext } from "./utils/test-env";

describe("analysis report upgrade persistence", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let patientId: string;
  let actorId: string;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  afterAll(() => context.dispose());

  beforeEach(async () => {
    await context.db.delete(analysisReportUpgradeGrants).run();
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(user).run();
    patientId = randomUUID();
    actorId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values([
      {
        id: patientId,
        email: `${patientId}@example.com`,
        name: "Patient",
        emailVerified: true,
        role: "patient",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: actorId,
        email: `${actorId}@example.com`,
        name: "Caregiver",
        emailVerified: true,
        role: "caregiver_support",
        createdAt: now,
        updatedAt: now,
      },
    ]);
  });

  it("persists one free-upgrade payment and consumes only a matching current job", async () => {
    const store = createAnalysisReportUpgradeStore(context.db);
    const grant = await store.getOrCreate({
      engine: "guideline",
      legacyArtifactId: "legacy-guideline-1",
      patientId,
      actorId,
      targetPromptVersion: 2,
      targetSchemaVersion: 2,
    });
    const repeated = await store.getOrCreate({
      engine: "guideline",
      legacyArtifactId: "legacy-guideline-1",
      patientId,
      actorId,
      targetPromptVersion: 2,
      targetSchemaVersion: 2,
    });
    expect(repeated.id).toBe(grant.id);

    const lease = randomUUID();
    expect(await store.claimScheduling(grant.id, lease)).toBe(true);
    const paymentId = await store.ensureFreeUpgradePayment(grant.id, {
      paymentStatus: "free_upgrade",
      creditsCharged: 0,
      engine: "guideline",
      legacyArtifactId: "legacy-guideline-1",
      targetPromptVersion: 2,
      targetSchemaVersion: 2,
      actorId,
    });
    const jobId = randomUUID();
    await store.attachJob(grant.id, {
      jobId,
      paymentRecordId: paymentId,
      scheduleLeaseToken: lease,
    });

    await expect(
      completePersistedAnalysisReportUpgrade({
        database: context.db,
        grantId: grant.id,
        jobId,
        generatedVersions: { promptVersion: 1, schemaVersion: 1 },
      }),
    ).rejects.toThrow(/current target version/i);

    const consumed = await completePersistedAnalysisReportUpgrade({
      database: context.db,
      grantId: grant.id,
      jobId,
      generatedVersions: { promptVersion: 2, schemaVersion: 2 },
    });
    expect(consumed.status).toBe("consumed");

    const payments = await context.db.select().from(jobPaymentRecords);
    expect(payments).toHaveLength(1);
    expect(payments[0]).toMatchObject({
      id: paymentId,
      jobId,
      paymentStatus: "free_upgrade",
      creditsCharged: 0,
    });
  });

  it("releases a terminal failure for a free retry without another payment", async () => {
    const store = createAnalysisReportUpgradeStore(context.db);
    const grant = await store.getOrCreate({
      engine: "deep_search",
      legacyArtifactId: "legacy-search-1",
      patientId,
      actorId,
      targetPromptVersion: 2,
      targetSchemaVersion: 2,
    });
    const lease = randomUUID();
    await store.claimScheduling(grant.id, lease);
    const paymentId = await store.ensureFreeUpgradePayment(grant.id, {
      paymentStatus: "free_upgrade",
      creditsCharged: 0,
      engine: "deep_search",
      legacyArtifactId: "legacy-search-1",
      targetPromptVersion: 2,
      targetSchemaVersion: 2,
      actorId,
    });
    const failedJobId = randomUUID();
    await store.attachJob(grant.id, {
      jobId: failedJobId,
      paymentRecordId: paymentId,
      scheduleLeaseToken: lease,
    });

    await releaseFailedAnalysisReportUpgradeJob({
      database: context.db,
      engine: "deep_search",
      jobId: failedJobId,
      error: "terminal generation failure",
    });

    const released = await store.getById(grant.id);
    expect(released).toMatchObject({
      status: "active",
      jobId: null,
      paymentRecordId: paymentId,
      lastError: "terminal generation failure",
    });
    expect(await store.claimScheduling(grant.id, randomUUID())).toBe(true);
    expect(
      await store.ensureFreeUpgradePayment(grant.id, {
        paymentStatus: "free_upgrade",
        creditsCharged: 0,
        engine: "deep_search",
        legacyArtifactId: "legacy-search-1",
        targetPromptVersion: 2,
        targetSchemaVersion: 2,
        actorId,
      }),
    ).toBe(paymentId);
    expect(await context.db.select().from(jobPaymentRecords)).toHaveLength(1);
  });
});
