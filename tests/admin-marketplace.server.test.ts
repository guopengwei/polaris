import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq, ne } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import adminDefaults from "~/lib/auth/admin-defaults.json";
import {
  campaignExportJobs,
  dataCampaigns,
  dataExports,
  patientConsents,
  paymentBatches,
  paymentBatchItems,
  rewardLedgerEntries,
  supportAuditEntries,
  user,
} from "~/lib/database/schema";
import {
  getAdminMarketplaceDashboard,
  queueCampaignPayout,
  requestAdminCampaignExport,
  updateCampaignStatus,
} from "~/lib/services/admin-rnd-contribution.server";
import { createTestContext } from "./utils/test-env";

describe("admin marketplace service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    const { db } = context;
    await db.delete(supportAuditEntries).run();
    await db.delete(paymentBatchItems).run();
    await db.delete(paymentBatches).run();
    await db.delete(campaignExportJobs).run();
    await db.delete(dataExports).run();
    await db.delete(rewardLedgerEntries).run();
    await db.delete(patientConsents).run();
    await db.delete(dataCampaigns).run();
    await db.delete(user).where(ne(user.id, adminDefaults.id)).run();
    context.queues.payment.drain();
    context.queues.campaignExport.drain();
  });

  async function seedCampaign(options: { includeBatch?: boolean } = {}) {
    const includeBatch = options.includeBatch ?? false;
    const now = new Date();
    const patientId = randomUUID();
    const campaignId = randomUUID();
    const consentId = randomUUID();
    const ledgerEntryId = randomUUID();
    const exportJobId = randomUUID();
    const batchId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Test Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(dataCampaigns).values({
      id: campaignId,
      title: "Data Donation",
      description: "Testing admin dashboard",
      campaignType: "academic",
      organizationName: "Polaris Research",
      requestorType: "academic",
      usageType: "research",
      purpose: "Improve outcomes",
      cohortCriteria: "{}",
      rewardType: "gift_card",
      rewardAmountCents: 5000,
      rewardCurrency: "USD",
      startDate: now.toISOString(),
      endDate: null,
      status: "active",
      eligibilityCriteria: "any",
      dataSnapshotVersion: "v1",
      metadata: null,
      createdBy: adminDefaults.id,
      approvedBy: adminDefaults.id,
      approvedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(patientConsents).values({
      id: consentId,
      patientId,
      campaignId,
      consentGiven: true,
      consentDate: now,
      consentFormVersion: "v1",
      payloadHash: null,
      ipAddress: "127.0.0.1",
      userAgent: "vitest",
      metadata: null,
      revokedAt: null,
      revokeReason: null,
      createdAt: now,
      updatedAt: now,
    });

    const exportId = randomUUID();
    await context.db.insert(dataExports).values({
      id: exportId,
      patientId,
      campaignId,
      exportDate: now,
      dataTypes: JSON.stringify(["documents"]),
      anonymizedData: null,
      exportFormat: "json",
      storageKey: "exports/demo.json",
      downloadUrl: null,
      urlExpiresAt: null,
      exportedBy: adminDefaults.id,
      downloadedAt: null,
      metadata: null,
      validationReportKey: null,
      recordCount: 12,
      paymentStatus: "pending",
      paymentReference: ledgerEntryId,
      createdAt: now,
    });

    await context.db.insert(campaignExportJobs).values({
      id: exportJobId,
      campaignId,
      status: "processing",
      requestedBy: adminDefaults.id,
      priority: "standard",
      recordCount: 10,
      estimatedSizeBytes: 1024,
      exportUrl: null,
      validationReportKey: null,
      encryptionKeyId: null,
      errorCode: null,
      errorMessage: null,
      createdAt: now,
      startedAt: now,
      completedAt: null,
    });

    await context.db
      .update(dataExports)
      .set({
        metadata: JSON.stringify({
          publicationVersion: 1,
          consentId,
          consentRevision: "revision-1",
          consentReceiptHash: "synthetic-receipt",
          rewardType: "gift_card",
          rewardAmountCents: 5000,
          rewardCurrency: "USD",
        }),
      })
      .where(eq(dataExports.id, exportId));
    await context.db.insert(rewardLedgerEntries).values({
      exportId,
      id: ledgerEntryId,
      patientId,
      campaignId,
      consentId,
      entryType: "bonus",
      status: "pending",
      amountCents: 5000,
      currency: "USD",
      reference: null,
      notes: null,
      createdAt: now,
      updatedAt: now,
    });

    if (includeBatch) {
      await context.db.insert(paymentBatches).values({
        id: batchId,
        processor: "tango",
        status: "pending",
        submittedBy: adminDefaults.id,
        submittedAt: now,
        notes: "seed batch",
        metadata: JSON.stringify({ campaignId }),
        retryAttempts: 0,
        createdAt: now,
        updatedAt: now,
      });

      await context.db.insert(paymentBatchItems).values({
        id: randomUUID(),
        batchId,
        ledgerEntryId,
        status: "pending",
        amountCents: 5000,
        currency: "USD",
        errorCode: null,
        errorMessage: null,
        metadata: null,
        updatedAt: now,
        createdAt: now,
      });
    }

    return { patientId, campaignId, consentId, ledgerEntryId };
  }

  it("summarizes marketplace data for admins", async () => {
    const { patientId, campaignId } = await seedCampaign({
      includeBatch: true,
    });

    const dashboard = await getAdminMarketplaceDashboard({
      campaignLimit: 5,
      consentLimit: 5,
      exportLimit: 5,
      batchLimit: 5,
      auditLimit: 5,
    });

    expect(dashboard.metrics.totalCampaigns).toBe(1);
    expect(dashboard.metrics.totalConsents).toBeGreaterThanOrEqual(1);
    expect(dashboard.platformMetrics.totalAccounts).toBeGreaterThanOrEqual(2);
    expect(dashboard.platformMetrics.patientAccounts).toBe(1);
    expect(dashboard.platformMetrics.caregiverAccounts).toBe(0);
    expect(dashboard.platformMetrics.restrictedAccounts).toBe(0);
    expect(dashboard.campaigns).toHaveLength(1);
    expect(dashboard.campaigns[0]?.pendingRewards).toBe(1);
    expect(dashboard.recentConsents[0]?.patientId).toBe(patientId);
    expect(dashboard.exportJobs[0]?.campaignId).toBe(campaignId);
    expect(dashboard.paymentBatches[0]?.itemCount).toBe(1);
  });

  it("updates campaign status with audit trail", async () => {
    const { campaignId } = await seedCampaign();

    const result = await updateCampaignStatus({
      campaignId,
      status: "paused",
      actorId: adminDefaults.id,
    });

    expect(result.status).toBe("paused");

    const persisted = await context.db.query.dataCampaigns.findFirst({
      where: eq(dataCampaigns.id, campaignId),
    });
    expect(persisted?.status).toBe("paused");

    const audits = await context.db
      .select()
      .from(supportAuditEntries)
      .where(eq(supportAuditEntries.resourceId, campaignId));
    expect(audits).toHaveLength(1);
    expect(audits[0]?.action).toBe("updated_campaign_status");
  });

  it("schedules exports and queues payouts with per-patient audit trail", async () => {
    const { campaignId, patientId, consentId } = await seedCampaign();

    const exportResult = await requestAdminCampaignExport({
      campaignId,
      patientId,
      actorId: adminDefaults.id,
      env: context.env,
      operationId: randomUUID(),
      observedConsentRevision: `legacy:${consentId}`,
      includeDocuments: true,
      includeBiomarkers: false,
      includeTimeline: true,
    });

    expect(exportResult.jobId).toBeDefined();
    const exportMessages = context.queues.campaignExport.drain();
    expect(exportMessages.length).toBe(1);

    const payoutResult = await queueCampaignPayout({
      campaignId,
      actorId: adminDefaults.id,
      queue: context.env.PAYMENT_QUEUE,
      processor: "tango",
    });

    expect(payoutResult.batchId).toBeTruthy();
    expect(payoutResult.itemCount).toBeGreaterThan(0);
    const paymentMessages = context.queues.payment.drain();
    expect(paymentMessages.length).toBe(1);

    const payoutAudits = await context.db
      .select()
      .from(supportAuditEntries)
      .where(eq(supportAuditEntries.action, "queued_payment_batch"));
    expect(payoutAudits).toHaveLength(1);
    expect(payoutAudits[0]?.patientId).toBe(patientId);
  });
});
