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
  user,
} from "~/lib/database/schema";
import {
  createPaymentBatchForCampaign,
  recoverPaymentBatchDispatches,
} from "~/lib/services/payment-batches.server";
import { createTestContext } from "./utils/test-env";

describe("payment batch construction recovery", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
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

  async function seedRewards() {
    const now = new Date("2026-08-14T12:00:00.000Z");
    const patientId = randomUUID();
    const adminId = randomUUID();
    const campaignId = randomUUID();
    const consentId = randomUUID();
    const batchId = randomUUID();
    const ledgerIds = [randomUUID(), randomUUID()];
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
      await context.db.insert(rewardLedgerEntries).values({
        id: ledgerEntryId,
        patientId,
        campaignId,
        consentId,
        entryType: "campaign_reward",
        status: "pending",
        amountCents: 500,
        currency: "USD",
        createdAt: now,
        updatedAt: now,
      });
    }
    return {
      now,
      patientId,
      adminId,
      campaignId,
      consentId,
      batchId,
      ledgerIds,
      firstLedgerId,
    };
  }
  it("elects one batch when two callers build concurrently", async () => {
    const { campaignId, adminId } = await seedRewards();
    const build = () =>
      createPaymentBatchForCampaign({
        campaignId,
        submittedBy: adminId,
        processor: "test",
        db: context.db,
      });
    const [first, second] = await Promise.all([build(), build()]);
    expect(first.batchId).toBeTruthy();
    expect(second.batchId).toBe(first.batchId);
    expect(await context.db.select().from(paymentBatches)).toHaveLength(1);
    expect(await context.db.select().from(paymentBatchItems)).toHaveLength(2);
    expect(await context.db.select().from(paymentRecords)).toHaveLength(2);
  });
  it("backs off corrupt builds while recovering healthy dispatches", async () => {
    const { campaignId, adminId } = await seedRewards();
    const healthy = await createPaymentBatchForCampaign({
      campaignId,
      submittedBy: adminId,
      processor: "test",
      db: context.db,
    });
    await context.db.insert(paymentBatches).values({
      id: "poison",
      processor: "test",
      status: "building",
      metadata: "invalid",
      submittedBy: adminId,
      createdAt: new Date(0),
      updatedAt: new Date(0),
    });
    const send = vi.fn();
    await recoverPaymentBatchDispatches(context.db, {
      send,
    } as unknown as Queue);
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]?.[0]).toMatchObject({ batchId: healthy.batchId });
    const poison = await context.db.query.paymentBatches.findFirst({
      where: eq(paymentBatches.id, "poison"),
    });
    expect(JSON.parse(poison?.metadata ?? "{}")).toMatchObject({
      unparsedBatchMetadata: "invalid",
      payoutRecovery: {
        error: "invalid_metadata",
        retryAt: expect.any(Number),
      },
    });
  });

  it("resumes an interrupted building batch before making it pending", async () => {
    const {
      now,
      patientId,
      adminId,
      campaignId,
      consentId,
      batchId,
      firstLedgerId,
    } = await seedRewards();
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

    const result = await createPaymentBatchForCampaign({
      campaignId,
      submittedBy: adminId,
      processor: "test",
      db: context.db,
    });

    expect(result).toMatchObject({
      status: "created",
      batchId,
      itemCount: 2,
    });
    const batch = await context.db.query.paymentBatches.findFirst({
      where: eq(paymentBatches.id, batchId),
    });
    expect(batch?.status).toBe("pending");
    await expect(
      context.db.query.paymentBatchItems.findMany({
        where: eq(paymentBatchItems.batchId, batchId),
      }),
    ).resolves.toHaveLength(2);
    await expect(
      context.db.query.paymentRecords.findMany({
        where: eq(paymentRecords.batchId, batchId),
      }),
    ).resolves.toHaveLength(2);
  });
});
