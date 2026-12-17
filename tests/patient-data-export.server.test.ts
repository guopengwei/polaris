import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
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
  campaignExportJobs,
  dataCampaigns,
  dataExports,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientConsents,
  rewardLedgerEntries,
  supportAuditEntries,
  user,
} from "~/lib/database/schema";
import { scheduleCampaignExport } from "~/lib/services/campaign-exports.server";
import {
  getMarketplaceSnapshot,
  toggleCampaignConsent,
} from "~/lib/services/data-marketplace.server";
import { generatePatientDataExport } from "~/lib/services/patient-data-export.server";
import { createTestContext } from "./utils/test-env";

describe("patient data export service", () => {
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext();
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    const { db, env } = context;
    runtime.__CLOUDFLARE_ENV__ = env;
    await db.delete(supportAuditEntries).run();
    await db.delete(dataExports).run();
    await db.delete(rewardLedgerEntries).run();
    await db.delete(patientConsents).run();
    await db.delete(dataCampaigns).run();
    await db.delete(user).run();
  });

  it("fails closed without an approved de-identification release", async () => {
    await expect(
      generatePatientDataExport(
        {
          patientId: randomUUID(),
          campaignId: randomUUID(),
          requestedBy: randomUUID(),
        },
        context.db,
      ),
    ).rejects.toMatchObject({
      code: "deidentification_validation_required",
      statusCode: 503,
    });
  });

  async function seedConsent() {
    const now = new Date();
    const patientId = randomUUID();
    const campaignId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Export Patient",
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
      title: "Export Campaign",
      description: "Test export audit trail",
      campaignType: "academic",
      organizationName: "Test Org",
      rewardType: "gift_card",
      rewardAmountCents: 1000,
      rewardCurrency: "USD",
      startDate: now.toISOString(),
      endDate: null,
      status: "active",
      eligibilityCriteria: "Has docs",
      dataSnapshotVersion: "v1",
      metadata: null,
      createdBy: null,
      approvedBy: null,
      approvedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const {
      id: consentId,
      receiptHash,
      revision,
    } = await toggleCampaignConsent({
      patientId,
      actorId: patientId,
      campaignId,
      commandId: randomUUID(),
      observedRevision: "new",
      offerToken: (await getMarketplaceSnapshot(patientId)).campaigns.find(
        (c) => c.id === campaignId,
      )?.offerToken,
      consentGiven: true,
    });

    return { patientId, campaignId, consentId, receiptHash, revision, now };
  }

  it("keeps one durable admission, audit, publication and obligation after a lost dispatch acknowledgement", async () => {
    const { patientId, campaignId, revision } = await seedConsent();
    const { db, env, queues } = context;
    queues.campaignExport.drain();
    const request = {
      patientId,
      campaignId,
      requestedBy: patientId,
      initiatedBy: "patient" as const,
      operationId: randomUUID(),
      observedConsentRevision: revision,
    };
    const send = queues.campaignExport.send.bind(queues.campaignExport);
    const uncertain = vi
      .spyOn(queues.campaignExport, "send")
      .mockImplementationOnce(async (message) => {
        await send(message);
        throw new Error("synthetic receipt lost");
      });
    const accepted = await scheduleCampaignExport(env, request);
    await expect(scheduleCampaignExport(env, request)).resolves.toEqual(
      accepted,
    );
    await expect(
      scheduleCampaignExport(env, { ...request, includeTimeline: false }),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(uncertain).toHaveBeenCalledTimes(1);
    uncertain.mockRestore();
    const { jobId } = accepted;
    expect(queues.campaignExport.drain()).toHaveLength(1);
    expect(await db.select().from(campaignExportJobs)).toHaveLength(1);
    expect(
      await db.query.supportAuditEntries.findMany({
        where: eq(supportAuditEntries.action, "requested_campaign_export"),
      }),
    ).toHaveLength(1);

    await db
      .update(campaignExportJobs)
      .set({
        status: "processing",
        executionToken: "synthetic-owner",
        leaseExpiresAt: new Date(Date.now() + 60_000),
      })
      .where(eq(campaignExportJobs.id, jobId));
    const exportRequest = {
      patientId,
      campaignId,
      requestedBy: patientId,
      releaseApproved: true,
      metadata: { consentRevision: revision },
      execution: { jobId, token: "synthetic-owner" },
    };
    await generatePatientDataExport(exportRequest, db);
    await expect(scheduleCampaignExport(env, request)).resolves.toEqual(
      accepted,
    );
    expect(
      await db.query.campaignExportJobs.findFirst({
        where: eq(campaignExportJobs.id, jobId),
      }),
    ).toMatchObject({ status: "completed", payload: null });
    expect(await db.select().from(dataExports)).toHaveLength(1);
    expect(await db.select().from(rewardLedgerEntries)).toHaveLength(1);

    // The payout obligation and the accepted account both survive a blocked erasure.
    await expect(
      env.DB.prepare("DELETE FROM user WHERE id=?").bind(patientId).run(),
    ).rejects.toThrow("research_settlement_required");
    expect(
      await db.query.user.findFirst({ where: eq(user.id, patientId) }),
    ).toBeTruthy();
    expect(await db.select().from(rewardLedgerEntries)).toHaveLength(1);

    const next = await scheduleCampaignExport(env, {
      ...request,
      operationId: randomUUID(),
    });
    expect(next.jobId).not.toBe(jobId);
    await db
      .update(rewardLedgerEntries)
      .set({ status: "completed" })
      .where(eq(rewardLedgerEntries.patientId, patientId));
    await db
      .update(dataExports)
      .set({ paymentStatus: "paid" })
      .where(eq(dataExports.patientId, patientId));
    await env.DB.prepare("DELETE FROM user WHERE id=?").bind(patientId).run();
    expect(
      await db.query.campaignExportJobs.findFirst({
        where: eq(campaignExportJobs.id, next.jobId),
      }),
    ).toMatchObject({
      status: "canceled",
      errorCode: "OWNER_ERASED",
      patientId: null,
      requestedBy: null,
      payload: null,
      requestBinding: null,
    });
    expect(await db.select().from(rewardLedgerEntries)).toHaveLength(0);
  });

  it("requires a verifiable current receipt and pins the original sponsor reward", async () => {
    const { patientId, campaignId, consentId } = await seedConsent();
    await context.db
      .update(dataCampaigns)
      .set({ rewardAmountCents: 4200 })
      .where(eq(dataCampaigns.id, campaignId));
    const request = {
      patientId,
      campaignId,
      requestedBy: patientId,
      releaseApproved: true,
    };
    const result = await generatePatientDataExport(request, context.db);
    expect(
      await context.db.query.rewardLedgerEntries.findFirst({
        where: eq(rewardLedgerEntries.exportId, result.exportId),
      }),
    ).toMatchObject({ amountCents: 1000 });
    await context.db
      .update(patientConsents)
      .set({ metadata: "{}" })
      .where(eq(patientConsents.id, consentId));
    await expect(
      generatePatientDataExport(request, context.db),
    ).rejects.toMatchObject({ code: "consent_required" });
    expect(await context.db.select().from(dataExports)).toHaveLength(1);
  });

  it("requires fresh consent after a sponsor change", async () => {
    const { patientId, campaignId } = await seedConsent();
    await context.db
      .update(dataCampaigns)
      .set({ organizationName: "New organization" })
      .where(eq(dataCampaigns.id, campaignId));
    await expect(
      generatePatientDataExport(
        {
          patientId,
          campaignId,
          requestedBy: patientId,
          releaseApproved: true,
        },
        context.db,
      ),
    ).rejects.toMatchObject({ code: "consent_required" });
    expect(await context.db.select().from(dataExports)).toHaveLength(0);
  });

  it.each(["withdrawn", "new receipt", "new owner"])(
    "fences publication after %s at the first durable write",
    async (change) => {
      const { patientId, campaignId, consentId, now } = await seedConsent();
      const jobId = randomUUID();
      await context.db.insert(campaignExportJobs).values({
        id: jobId,
        patientId,
        campaignId,
        requestedBy: patientId,
        status: "processing",
        executionToken: "owner",
        leaseExpiresAt: new Date(Date.now() + 60_000),
        createdAt: now,
      });
      function applyInterleavedWrite(sql: string, params: string[]) {
        const statement = context.sqlite.prepare(sql);
        try {
          statement.bind(params);
          statement.step();
        } finally {
          statement.free();
        }
      }
      const original = context.env.DB.prepare.bind(context.env.DB);
      const spy = vi
        .spyOn(context.env.DB, "prepare")
        .mockImplementation((query) => {
          if (query.includes("INSERT INTO data_exports")) {
            if (change === "withdrawn")
              applyInterleavedWrite(
                "UPDATE patient_consents SET consent_given = 0 WHERE id = ?",
                [consentId],
              );
            if (change === "new receipt")
              applyInterleavedWrite(
                "UPDATE patient_consents SET metadata = '{}' WHERE id = ?",
                [consentId],
              );
            if (change === "new owner")
              applyInterleavedWrite(
                "UPDATE campaign_export_jobs SET execution_token = 'new' WHERE id = ?",
                [jobId],
              );
          }
          return original(query);
        });
      try {
        await expect(
          generatePatientDataExport(
            {
              patientId,
              campaignId,
              requestedBy: patientId,
              releaseApproved: true,
              execution: { jobId, token: "owner" },
            },
            context.db,
          ),
        ).rejects.toMatchObject({ statusCode: 409 });
      } finally {
        spy.mockRestore();
      }
      expect(await context.db.select().from(dataExports)).toHaveLength(0);
      expect(await context.db.select().from(supportAuditEntries)).toHaveLength(
        1,
      );
      expect(await context.db.select().from(rewardLedgerEntries)).toHaveLength(
        0,
      );
    },
  );

  it("completes the owned export and its accounting before later withdrawal", async () => {
    const { patientId, campaignId, now } = await seedConsent();
    const jobId = randomUUID();
    await context.db.insert(campaignExportJobs).values({
      id: jobId,
      patientId,
      campaignId,
      requestedBy: patientId,
      status: "processing",
      executionToken: "owner",
      leaseExpiresAt: new Date(Date.now() + 60_000),
      createdAt: now,
    });
    await generatePatientDataExport(
      {
        patientId,
        campaignId,
        requestedBy: patientId,
        releaseApproved: true,
        execution: { jobId, token: "owner" },
      },
      context.db,
    );
    const revision =
      (await getMarketplaceSnapshot(patientId)).consents[0]?.revision ?? "";
    await toggleCampaignConsent({
      patientId,
      actorId: patientId,
      campaignId,
      observedRevision: revision,
      commandId: randomUUID(),
      consentGiven: false,
    });
    expect(
      await context.db.query.campaignExportJobs.findFirst({
        where: eq(campaignExportJobs.id, jobId),
      }),
    ).toMatchObject({ status: "completed", executionToken: null });
    expect(await context.db.select().from(dataExports)).toHaveLength(1);
    expect(await context.db.select().from(rewardLedgerEntries)).toHaveLength(1);
    expect(await context.db.select().from(supportAuditEntries)).toHaveLength(3);
  });
  it("exports each document once across extraction revisions and records the reward and audit", async () => {
    const { patientId, campaignId, consentId, receiptHash, now } =
      await seedConsent();
    const documentId = randomUUID();
    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      storageKey: documentId,
      checksum: documentId,
      contentType: "text/plain",
      sizeBytes: 25,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    for (let i = 0; i < 2; i++) {
      const jobId = randomUUID();
      await context.db.insert(documentProcessingJobs).values({
        id: jobId,
        documentId,
        patientId,
        jobType: "analysis",
        queuedAt: now,
        updatedAt: now,
      });
      await context.db.insert(documentInsights).values({
        jobId,
        documentId,
        patientId,
        createdAt: now,
        updatedAt: now,
      });
    }
    const result = await generatePatientDataExport(
      {
        patientId,
        campaignId,
        requestedBy: patientId,
        releaseApproved: true,
        includeDocuments: true,
        includeBiomarkers: false,
        includeTimeline: false,
        metadata: {
          initiatedBy: "patient",
          jobId: "job_test_123",
        },
      },
      context.db,
    );

    const exportRow = await context.db.query.dataExports.findFirst({
      where: eq(dataExports.id, result.exportId),
    });
    expect(result.recordCount).toBe(1);
    expect(result.payload.documents).toHaveLength(1);
    expect(exportRow).not.toBeNull();
    expect(exportRow?.patientId).toBe(patientId);
    expect(exportRow?.campaignId).toBe(campaignId);
    expect(exportRow?.paymentReference).toBeTruthy();

    const audits = (
      await context.db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
    ).filter((entry) => entry.action === "exported_data");

    expect(audits).toHaveLength(1);
    expect(audits[0]?.action).toBe("exported_data");
    expect(audits[0]?.resourceType).toBe("data_campaign");
    expect(audits[0]?.resourceId).toBe(campaignId);

    const auditMetadata = audits[0]?.metadata
      ? (JSON.parse(audits[0].metadata) as Record<string, unknown>)
      : null;

    expect(auditMetadata).toMatchObject({
      exportId: result.exportId,
      campaignId,
      jobId: "job_test_123",
      initiatedBy: "patient",
      consentId,
      consentReceiptHash: receiptHash,
      deidentificationPolicyVersion: "structured_allowlist_v2",
    });

    const rewardEntry = await context.db.query.rewardLedgerEntries.findFirst({
      where: eq(rewardLedgerEntries.exportId, result.exportId),
    });
    expect(rewardEntry).not.toBeNull();
    expect(rewardEntry?.patientId).toBe(patientId);
    expect(rewardEntry?.campaignId).toBe(campaignId);
    expect(rewardEntry?.consentId).toBe(consentId);
    expect(rewardEntry?.entryType).toBe("export");
    expect(rewardEntry?.amountCents).toBe(1000);
    expect(exportRow?.paymentReference).toBe(rewardEntry?.id);
  });
});
