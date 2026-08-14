import {
  createPaymentQueueMessage,
  enqueuePaymentMessage,
} from "@workers/shared/queues";
import { and, asc, eq, inArray } from "drizzle-orm";
import { nanoid } from "nanoid";

import { db as defaultDb } from "~/lib/database/db.server";
import {
  dataCampaigns,
  paymentBatches,
  paymentBatchItems,
  paymentRecords,
  rewardLedgerEntries,
} from "~/lib/database/schema";

type PaymentBatchOptions = {
  campaignId: string;
  submittedBy: string;
  processor: string;
  db?: typeof defaultDb;
  queue?: Queue;
  metadata?: Record<string, unknown> | null;
};

type PaymentBatchResult = {
  status: "noop" | "created";
  batchId: string | null;
  itemCount: number;
  queued: boolean;
};

export async function createPaymentBatchForCampaign(
  options: PaymentBatchOptions,
): Promise<PaymentBatchResult> {
  const database = options.db ?? defaultDb;

  const buildingBatches = (
    await database
      .select()
      .from(paymentBatches)
      .where(eq(paymentBatches.status, "building"))
      .orderBy(asc(paymentBatches.createdAt))
  ).filter((batch) => {
    try {
      const metadata = JSON.parse(batch.metadata ?? "{}") as {
        campaignId?: unknown;
      };
      return (
        metadata.campaignId === options.campaignId &&
        batch.processor === options.processor
      );
    } catch {
      return false;
    }
  });
  if (buildingBatches.length > 1) {
    throw new Error(`payment_batch_build_conflict:${options.campaignId}`);
  }
  const buildingBatch = buildingBatches[0];

  const pendingLedgerEntries = await database
    .select({
      ledgerEntryId: rewardLedgerEntries.id,
      amountCents: rewardLedgerEntries.amountCents,
      currency: rewardLedgerEntries.currency,
      patientId: rewardLedgerEntries.patientId,
      consentId: rewardLedgerEntries.consentId,
    })
    .from(rewardLedgerEntries)
    .where(
      and(
        eq(rewardLedgerEntries.campaignId, options.campaignId),
        eq(rewardLedgerEntries.status, "pending"),
      ),
    )
    .all();

  const pendingLedgerIds = pendingLedgerEntries.map(
    (entry) => entry.ledgerEntryId,
  );
  const existingItems =
    pendingLedgerIds.length > 0
      ? await database
          .select({
            ledgerEntryId: paymentBatchItems.ledgerEntryId,
            batchId: paymentBatchItems.batchId,
          })
          .from(paymentBatchItems)
          .where(inArray(paymentBatchItems.ledgerEntryId, pendingLedgerIds))
      : [];
  const itemBatchByLedgerId = new Map(
    existingItems.map((item) => [item.ledgerEntryId, item.batchId]),
  );
  const ledgerEntries = pendingLedgerEntries.filter((entry) => {
    const itemBatchId = itemBatchByLedgerId.get(entry.ledgerEntryId);
    return !itemBatchId || itemBatchId === buildingBatch?.id;
  });

  if (ledgerEntries.length === 0) {
    return { status: "noop", batchId: null, itemCount: 0, queued: false };
  }

  const campaign = await database.query.dataCampaigns.findFirst({
    where: eq(dataCampaigns.id, options.campaignId),
  });
  const paymentMethod = derivePaymentMethod(campaign?.rewardType);
  const now = new Date();
  const batchId = buildingBatch?.id ?? nanoid();

  // Check for existing payment records before batch insert
  const ledgerIds = ledgerEntries.map((entry) => entry.ledgerEntryId);
  const existing =
    ledgerIds.length > 0
      ? await database
          .select({
            ledgerEntryId: paymentRecords.ledgerEntryId,
            batchId: paymentRecords.batchId,
          })
          .from(paymentRecords)
          .where(inArray(paymentRecords.ledgerEntryId, ledgerIds))
      : [];
  const existingIds = new Set(existing.map((record) => record.ledgerEntryId));
  const conflictingRecord = existing.find(
    (record) => record.batchId !== batchId,
  );
  if (conflictingRecord) {
    throw new Error(
      `payment_batch_record_conflict:${conflictingRecord.ledgerEntryId}`,
    );
  }

  const batchItemValues = ledgerEntries
    .map<typeof paymentBatchItems.$inferInsert>((entry) => ({
      id: nanoid(),
      batchId,
      ledgerEntryId: entry.ledgerEntryId,
      status: "pending",
      amountCents: entry.amountCents,
      currency: entry.currency,
      errorCode: null,
      errorMessage: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    }))
    .filter((item) => !itemBatchByLedgerId.has(item.ledgerEntryId));

  const newRecords = ledgerEntries
    .filter((entry) => !existingIds.has(entry.ledgerEntryId))
    .map<typeof paymentRecords.$inferInsert>((entry) => ({
      id: nanoid(),
      ledgerEntryId: entry.ledgerEntryId,
      patientId: entry.patientId,
      campaignId: options.campaignId,
      consentId: entry.consentId,
      batchId,
      status: "pending",
      paymentMethod,
      processor: options.processor,
      amountCents: entry.amountCents,
      currency: entry.currency,
      reference: null,
      notes: null,
      metadata: null,
      processedBy: null,
      processedAt: null,
      createdAt: now,
      updatedAt: now,
    }));

  if (!buildingBatch) {
    await database.insert(paymentBatches).values({
      id: batchId,
      processor: options.processor,
      status: "building",
      submittedBy: options.submittedBy,
      submittedAt: null,
      notes: null,
      metadata: JSON.stringify({
        campaignId: options.campaignId,
        ...(options.metadata ?? {}),
      }),
      retryAttempts: 0,
      createdAt: now,
      updatedAt: now,
    });
  }
  for (const item of batchItemValues) {
    await database.insert(paymentBatchItems).values(item).onConflictDoNothing();
  }
  for (const record of newRecords) {
    await database.insert(paymentRecords).values(record).onConflictDoNothing();
  }
  const persistedItems = await database
    .select({ id: paymentBatchItems.id })
    .from(paymentBatchItems)
    .where(eq(paymentBatchItems.batchId, batchId));
  if (persistedItems.length !== ledgerEntries.length) {
    throw new Error(`payment_batch_build_incomplete:${batchId}`);
  }
  const persistedRecords = await database
    .select({ id: paymentRecords.id })
    .from(paymentRecords)
    .where(eq(paymentRecords.batchId, batchId));
  if (persistedRecords.length !== ledgerEntries.length) {
    throw new Error(`payment_batch_records_incomplete:${batchId}`);
  }
  await database
    .update(paymentBatches)
    .set({ status: "pending", updatedAt: now })
    .where(
      and(
        eq(paymentBatches.id, batchId),
        eq(paymentBatches.status, "building"),
      ),
    );

  let queued = false;
  if (options.queue) {
    const message = createPaymentQueueMessage({
      batchId,
      processor: options.processor,
      submittedBy: options.submittedBy,
      metadata: {
        campaignId: options.campaignId,
        itemCount: ledgerEntries.length,
      },
    });
    await enqueuePaymentMessage(options.queue, message);
    queued = true;
  }

  return {
    status: "created",
    batchId,
    itemCount: ledgerEntries.length,
    queued,
  };
}

function derivePaymentMethod(rewardType: string | null | undefined) {
  if (!rewardType) return "gift_card";
  if (rewardType.includes("gift_card")) return "gift_card";
  return rewardType;
}
