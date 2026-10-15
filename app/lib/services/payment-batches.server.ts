import {
  createPaymentQueueMessage,
  enqueuePaymentMessage,
} from "@workers/shared/queues";
import { and, asc, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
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
  const pending = await database.query.paymentBatches.findFirst({
    where: and(
      eq(paymentBatches.status, "pending"),
      eq(paymentBatches.processor, options.processor),
      sql`json_extract(${paymentBatches.metadata},'$.campaignId') = ${options.campaignId}`,
    ),
  });
  if (pending) {
    const items = await database
      .select({ id: paymentBatchItems.id })
      .from(paymentBatchItems)
      .where(eq(paymentBatchItems.batchId, pending.id));
    const queued = await dispatchPaymentBatch(database, options.queue, pending);
    return {
      status: "created",
      batchId: pending.id,
      itemCount: items.length,
      queued,
    };
  }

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
        sql`NOT EXISTS (SELECT 1 FROM payment_batch_items i WHERE i.ledger_entry_id=${rewardLedgerEntries.id} AND i.batch_id <> ${buildingBatch?.id ?? ""})`,
      ),
    )
    .orderBy(
      // A resumed build already owns its selected members. Admit those first
      // so a newly ordered page cannot add 200 more around a retained member.
      ...(buildingBatch
        ? [
            sql`CASE WHEN EXISTS (SELECT 1 FROM payment_batch_items i WHERE i.ledger_entry_id = ${rewardLedgerEntries.id} AND i.batch_id = ${buildingBatch.id}) THEN 0 ELSE 1 END`,
          ]
        : []),
      asc(rewardLedgerEntries.createdAt),
      asc(rewardLedgerEntries.id),
    )
    .limit(200);

  const existingItems: { ledgerEntryId: string; batchId: string }[] = [];
  for (let offset = 0; offset < pendingLedgerEntries.length; offset += 75)
    existingItems.push(
      ...(await database
        .select({
          ledgerEntryId: paymentBatchItems.ledgerEntryId,
          batchId: paymentBatchItems.batchId,
        })
        .from(paymentBatchItems)
        .where(
          inArray(
            paymentBatchItems.ledgerEntryId,
            pendingLedgerEntries
              .slice(offset, offset + 75)
              .map((entry) => entry.ledgerEntryId),
          ),
        )),
    );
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
  const existing: { ledgerEntryId: string; batchId: string | null }[] = [];
  for (let offset = 0; offset < ledgerEntries.length; offset += 75)
    existing.push(
      ...(await database
        .select({
          ledgerEntryId: paymentRecords.ledgerEntryId,
          batchId: paymentRecords.batchId,
        })
        .from(paymentRecords)
        .where(
          inArray(
            paymentRecords.ledgerEntryId,
            ledgerEntries
              .slice(offset, offset + 75)
              .map((entry) => entry.ledgerEntryId),
          ),
        )),
    );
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

  const saved = await database.query.paymentBatches.findFirst({
    where: eq(paymentBatches.id, batchId),
  });
  const queued = saved
    ? await dispatchPaymentBatch(database, options.queue, saved)
    : false;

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

async function dispatchPaymentBatch(
  database: typeof defaultDb,
  queue: Queue | undefined,
  batch: typeof paymentBatches.$inferSelect,
): Promise<boolean> {
  if (batch.queueEnqueuedAt) return true;
  if (!queue || !batch.submittedBy) return false;
  try {
    await enqueuePaymentMessage(
      queue,
      createPaymentQueueMessage({
        batchId: batch.id,
        processor: batch.processor,
        submittedBy: batch.submittedBy,
        metadata: JSON.parse(batch.metadata ?? "{}"),
      }),
    );
    await database
      .update(paymentBatches)
      .set({ queueEnqueuedAt: new Date() })
      .where(and(eq(paymentBatches.id, batch.id)));
    return true;
  } catch {
    return false;
  }
}
export async function recoverPaymentBatchDispatches(
  database: typeof defaultDb,
  queue: Queue | undefined,
) {
  const batches = await database
    .select()
    .from(paymentBatches)
    .where(
      or(
        eq(paymentBatches.status, "building"),
        and(
          eq(paymentBatches.status, "pending"),
          or(
            isNull(paymentBatches.queueEnqueuedAt),
            lte(
              paymentBatches.queueEnqueuedAt,
              new Date(Date.now() - 15 * 60_000),
            ),
          ),
        ),
        and(
          eq(paymentBatches.status, "submitting"),
          or(
            isNull(paymentBatches.submissionLeaseExpiresAt),
            lte(paymentBatches.submissionLeaseExpiresAt, new Date()),
          ),
        ),
      ),
    )
    .orderBy(asc(paymentBatches.updatedAt))
    .limit(25);
  for (const batch of batches) {
    if (batch.status === "pending" || batch.status === "submitting") {
      await dispatchPaymentBatch(database, queue, {
        ...batch,
        queueEnqueuedAt: null,
      });
      continue;
    }
    const metadata = JSON.parse(batch.metadata ?? "{}") as {
      campaignId?: string;
    };
    if (metadata.campaignId && batch.submittedBy)
      await createPaymentBatchForCampaign({
        db: database,
        queue,
        campaignId: metadata.campaignId,
        processor: batch.processor,
        submittedBy: batch.submittedBy,
      });
  }
}
