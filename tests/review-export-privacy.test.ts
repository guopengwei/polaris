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
  dataCampaigns,
  dataExports,
  patientConsents,
  rewardLedgerEntries,
  supportAuditEntries,
  timelineEvents,
  user,
} from "~/lib/database/schema";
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

  it.each(["support_audit_entries", "reward_ledger_entries"])(
    "repairs interruption at %s without duplicate exports or changed reward terms",
    async (failedTable) => {
      const now = new Date();
      const patientId = randomUUID();
      const campaignId = randomUUID();
      const consentId = randomUUID();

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

      await context.db.insert(patientConsents).values({
        id: consentId,
        patientId,
        campaignId,
        consentGiven: true,
        consentDate: now,
        consentFormVersion: "v1",
        payloadHash: "payload_hash_test",
        ipAddress: null,
        userAgent: null,
        metadata: JSON.stringify({
          polarisConsentReceiptHash: "receipt_hash_test",
        }),
        revokedAt: null,
        revokeReason: null,
        createdAt: now,
        updatedAt: now,
      });

      await context.db.insert(timelineEvents).values({
        id: randomUUID(),
        patientId,
        eventType: "note",
        eventDate: "2026-10-12",
        title: "Contact patient@example.com",
        description: "Contact patient@example.com",
        createdAt: now,
        updatedAt: now,
      });
      const produce = () =>
        generatePatientDataExport(
          {
            patientId,
            campaignId,
            requestedBy: patientId,
            releaseApproved: true,
            includeDocuments: true,
            includeBiomarkers: false,
            includeTimeline: true,
            metadata: {
              initiatedBy: "patient",
              jobId: "job_test_123",
            },
          },
          context.db,
        );

      const prepare = context.env.DB.prepare.bind(context.env.DB);
      const interruption = vi
        .spyOn(context.env.DB, "prepare")
        .mockImplementation((query) => {
          if (query.startsWith(`insert into "${failedTable}"`))
            throw new Error("injected persistence interruption");
          return prepare(query);
        });
      try {
        await expect(produce()).rejects.toThrow();
      } finally {
        interruption.mockRestore();
      }
      expect(await context.db.select().from(dataExports)).toHaveLength(1);
      await context.db
        .update(dataCampaigns)
        .set({ rewardAmountCents: 2500 })
        .where(eq(dataCampaigns.id, campaignId));
      const result = await produce();
      const exportRow = await context.db.query.dataExports.findFirst({
        where: eq(dataExports.id, result.exportId),
      });
      expect(result.payload.timeline?.[0]?.title).not.toContain(
        "patient@example.com",
      );
      expect(result.payload.timeline?.[0]?.description).toBeNull();
      expect(exportRow?.anonymizedData).not.toContain("patient@example.com");
      expect(exportRow).not.toBeNull();
      const replay = await generatePatientDataExport(
        {
          patientId,
          campaignId,
          requestedBy: patientId,
          releaseApproved: true,
          metadata: { jobId: "job_test_123" },
        },
        context.db,
      );
      expect(replay.exportId).toBe(result.exportId);
      expect(await context.db.select().from(dataExports)).toHaveLength(1);
      expect(exportRow?.patientId).toBe(patientId);
      expect(exportRow?.campaignId).toBe(campaignId);
      expect(exportRow?.paymentReference).toBeTruthy();

      const audits = await context.db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId));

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
        consentReceiptHash: "receipt_hash_test",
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
    },
  );
});
