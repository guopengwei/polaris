import { eq, sql } from "drizzle-orm";
import type { Database } from "~/lib/database/db.server";
import {
  dataCampaigns,
  dataExports,
  patientConsents,
  paymentBatches,
} from "~/lib/database/schema";
import { createPaymentBatchForCampaign } from "~/lib/services/payment-batches.server";

export async function publishTestReward(
  db: Database,
  input: {
    ledgerEntryId: string;
    patientId: string;
    campaignId: string;
    consentId: string;
    amountCents: number;
    now: Date;
    rewardType?: string;
  },
) {
  const {
    ledgerEntryId,
    patientId,
    campaignId,
    consentId,
    amountCents,
    now,
    rewardType = "gift_card",
  } = input;
  await db.insert(dataExports).values({
    id: `export:${ledgerEntryId}`,
    patientId,
    campaignId,
    exportDate: now,
    dataTypes: "[]",
    recordCount: 1,
    paymentReference: ledgerEntryId,
    exportedBy: patientId,
    createdAt: now,
    metadata: JSON.stringify({
      consentId,
      rewardType,
      rewardAmountCents: amountCents,
      rewardCurrency: "USD",
      publicationVersion: 1,
      consentRevision: "revision-1",
      consentReceiptHash: "synthetic-receipt",
    }),
  });
}

// The general demo seed predates signed payout admission and contains an
// incomplete multi-campaign batch. Use one complete, audited order here.
export async function resetPaymentWorkerFixture(db: Database, adminId: string) {
  await db.run(sql`DELETE FROM payment_batch_items WHERE id='batch_item_002'`);
  await db.run(
    sql`DELETE FROM support_audit_entries WHERE id='payout:payrec_001'`,
  );
  await db.run(sql`UPDATE data_exports SET payment_status='pending',payment_reference='reward_001',
    metadata=json_object('publicationVersion',1,'consentId','consent_001','consentRevision','revision-1',
      'consentReceiptHash','synthetic-receipt','rewardType','gift_card','rewardAmountCents',5000,'rewardCurrency','USD')
    WHERE id='export_001'`);
  await db.run(
    sql`UPDATE reward_ledger_entries SET status='pending',export_id='export_001' WHERE id='reward_001'`,
  );
  await db.run(
    sql`UPDATE payment_records SET status='pending',reference=NULL,processed_at=NULL WHERE id='payrec_001'`,
  );
  await db.run(sql`UPDATE payment_batches SET submitted_by=${adminId},status='building',
    metadata=json_object('campaignId','campaign_001','admissionCount',1) WHERE id='batch_001'`);
  await db.run(
    sql`UPDATE payment_batches SET status='pending' WHERE id='batch_001'`,
  );
}

export async function createPaymentLeaseFixture(
  db: Database,
  actorId: string,
  now: Date,
) {
  const campaignId = "lease-campaign";
  const consentId = "lease-consent";
  await db.insert(dataCampaigns).values({
    id: campaignId,
    title: "Lease",
    description: "Synthetic payout",
    campaignType: "academic",
    organizationName: "Test",
    rewardType: "gift_card",
    rewardAmountCents: 500,
    rewardCurrency: "USD",
    startDate: now.toISOString(),
    status: "active",
    eligibilityCriteria: "eligible",
    createdBy: actorId,
    createdAt: now,
    updatedAt: now,
  });
  await db.insert(patientConsents).values({
    id: consentId,
    patientId: actorId,
    campaignId,
    consentGiven: true,
    consentDate: now,
    createdAt: now,
    updatedAt: now,
  });
  await publishTestReward(db, {
    ledgerEntryId: "lease-reward",
    patientId: actorId,
    campaignId,
    consentId,
    amountCents: 500,
    now,
  });
  const result = await createPaymentBatchForCampaign({
    campaignId,
    processor: "fixture",
    submittedBy: actorId,
    db,
  });
  if (!result.batchId) throw Error("test batch missing");
  await db
    .update(paymentBatches)
    .set({ retryAttempts: 3, queueEnqueuedAt: now })
    .where(eq(paymentBatches.id, result.batchId));
  return result.batchId;
}
