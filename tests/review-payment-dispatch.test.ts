import { randomUUID } from "node:crypto";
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
  patientConsents,
  paymentBatches,
  paymentBatchItems,
  paymentRecords,
  rewardLedgerEntries,
  supportAuditEntries,
  user,
} from "~/lib/database/schema";
import { createPaymentBatchForCampaign } from "~/lib/services/payment-batches.server";
import { publishTestReward } from "./utils/payout-receipt";
import { createTestContext } from "./utils/test-env";

describe("payment batch construction recovery", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false, maxBoundParameters: 100 });
  });

  beforeEach(async () => {
    await context.db.delete(paymentRecords).run();
    await context.db.delete(paymentBatchItems).run();
    await context.db.delete(paymentBatches).run();
    await context.db.delete(rewardLedgerEntries).run();
    await context.db.delete(patientConsents).run();
    await context.db.delete(dataCampaigns).run();
    await context.db.delete(user).run();
  });

  afterAll(() => context?.dispose());

  it.each([2, 12, 13, 200, 225])(
    "resumes an interrupted batch with %i rewards within D1 limits",
    async (count) => {
      const now = new Date("2026-08-14T12:00:00.000Z");
      const patientId = randomUUID();
      const adminId = randomUUID();
      const campaignId = randomUUID();
      const consentId = randomUUID();
      const batchId = randomUUID();
      // The interrupted member sorts after the normal first 200 candidates.
      // Resume must preserve its membership before applying the batch limit.
      const ledgerIds = Array.from({ length: count }, () => randomUUID())
        .sort()
        .reverse();
      const firstLedgerId = ledgerIds[0];
      if (!firstLedgerId) throw new Error("missing_test_ledger_id");
      for (const [id, role] of [
        [patientId, "patient"],
        [adminId, "admin"],
      ] as const) {
        await context.db.insert(user).values({
          id,
          email: `${id}@example.com`,
          name: role,
          emailVerified: true,
          image: null,
          role,
          banned: false,
          banReason: null,
          banExpires: null,
          createdAt: now,
          updatedAt: now,
        });
      }
      await context.db.insert(dataCampaigns).values({
        id: campaignId,
        title: "Recovery campaign",
        description: "Payment construction recovery",
        campaignType: "academic",
        organizationName: "Polaris",
        rewardType: "gift_card",
        rewardAmountCents: 500,
        rewardCurrency: "USD",
        startDate: now.toISOString(),
        status: "active",
        eligibilityCriteria: "eligible",
        createdBy: adminId,
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(patientConsents).values({
        id: consentId,
        patientId,
        campaignId,
        consentGiven: true,
        consentDate: now,
        createdAt: now,
        updatedAt: now,
      });
      for (const ledgerEntryId of ledgerIds) {
        await publishTestReward(context.db, {
          ledgerEntryId,
          patientId,
          campaignId,
          consentId,
          amountCents: 500,
          now,
        });
      }
      await context.db.insert(paymentBatches).values({
        id: batchId,
        processor: "test",
        status: "building",
        submittedBy: adminId,
        metadata: JSON.stringify({ campaignId }),
        retryAttempts: 0,
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(paymentBatchItems).values({
        id: randomUUID(),
        batchId,
        ledgerEntryId: firstLedgerId,
        status: "pending",
        amountCents: 500,
        currency: "USD",
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(paymentRecords).values({
        id: randomUUID(),
        ledgerEntryId: firstLedgerId,
        patientId,
        campaignId,
        consentId,
        batchId,
        status: "pending",
        paymentMethod: "gift_card",
        processor: "test",
        amountCents: 500,
        currency: "USD",
        createdAt: now,
        updatedAt: now,
      });

      const statements = vi.spyOn(context.env.DB, "prepare");
      const result = await createPaymentBatchForCampaign({
        campaignId,
        submittedBy: adminId,
        processor: "test",
        db: context.db,
      });

      const work = statements.mock.calls.length;
      statements.mockRestore();
      expect(work).toBeLessThanOrEqual(8);
      expect(result).toMatchObject({
        status: "created",
        batchId,
        itemCount: Math.min(count, 200),
      });
      const batch = await context.db.query.paymentBatches.findFirst({
        where: eq(paymentBatches.id, batchId),
      });
      expect(batch?.status).toBe("pending");
      const send = vi.fn(async () => {
        const rows = await context.db
          .select()
          .from(supportAuditEntries)
          .where(eq(supportAuditEntries.action, "queued_payment_batch"));
        expect(rows).toHaveLength(Math.min(count, 200));
      });
      const retry = await createPaymentBatchForCampaign({
        campaignId,
        submittedBy: adminId,
        processor: "test",
        db: context.db,
        queue: { send } as unknown as Queue,
      });
      expect(retry).toMatchObject({ status: "created", queued: true });
      expect(send).toHaveBeenCalledOnce();

      await expect(
        context.db.query.paymentBatchItems.findMany({
          where: eq(paymentBatchItems.batchId, batchId),
        }),
      ).resolves.toHaveLength(Math.min(count, 200));
      await expect(
        context.db.query.paymentRecords.findMany({
          where: eq(paymentRecords.batchId, batchId),
        }),
      ).resolves.toHaveLength(Math.min(count, 200));
      if (count > 200) {
        await context.db
          .update(paymentBatches)
          .set({ status: "submitted" })
          .where(eq(paymentBatches.id, batchId));
        const next = await createPaymentBatchForCampaign({
          campaignId,
          submittedBy: adminId,
          processor: "test",
          db: context.db,
        });
        expect(next.itemCount).toBe(25);
      }
    },
  );
});
