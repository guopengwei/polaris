import {
  createPaymentQueueMessage,
  enqueuePaymentMessage,
} from "@workers/shared/queues";
import { and, eq, inArray, isNull } from "drizzle-orm";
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

  const ledgerEntries = await database
    .select({
      ledgerEntryId: rewardLedgerEntries.id,
      amountCents: rewardLedgerEntries.amountCents,
      currency: rewardLedgerEntries.currency,
      patientId: rewardLedgerEntries.patientId,
      consentId: rewardLedgerEntries.consentId,
    })
    .from(rewardLedgerEntries)
    .leftJoin(
      paymentBatchItems,
      eq(paymentBatchItems.ledgerEntryId, rewardLedgerEntries.id),
    )
    .where(
      and(
        eq(rewardLedgerEntries.campaignId, options.campaignId),
        eq(rewardLedgerEntries.status, "pending"),
        isNull(paymentBatchItems.id),
      ),
    )
    .all();

  if (ledgerEntries.length === 0) {
    return { status: "noop", batchId: null, itemCount: 0, queued: false };
  }

  const campaign = await database.query.dataCampaigns.findFirst({
    where: eq(dataCampaigns.id, options.campaignId),
  });
  const paymentMethod = derivePaymentMethod(campaign?.rewardType);
  const now = new Date();
  const batchId = nanoid();

  // Check for existing payment records before batch insert
  const ledgerIds = ledgerEntries.map((entry) => entry.ledgerEntryId);
  const existing =
    ledgerIds.length > 0
      ? await database
          .select({ ledgerEntryId: paymentRecords.ledgerEntryId })
          .from(paymentRecords)
          .where(inArray(paymentRecords.ledgerEntryId, ledgerIds))
      : [];
  const existingIds = new Set(existing.map((record) => record.ledgerEntryId));

  const batchItemValues = ledgerEntries.map<
    typeof paymentBatchItems.$inferInsert
  >((entry) => ({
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
  }));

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

  // Use batch instead of transaction (Cloudflare basic plan doesn't support transactions)
  // Note: Small race condition window exists between check and insert
  if (newRecords.length > 0) {
    await database.batch([
      database.insert(paymentBatches).values({
        id: batchId,
        processor: options.processor,
        status: "pending",
        submittedBy: options.submittedBy,
        submittedAt: now,
        notes: null,
        metadata: JSON.stringify({
          campaignId: options.campaignId,
          ...(options.metadata ?? {}),
        }),
        retryAttempts: 0,
        createdAt: now,
        updatedAt: now,
      }),
      database.insert(paymentBatchItems).values(batchItemValues),
      database.insert(paymentRecords).values(newRecords),
    ] as const);
  } else {
    await database.batch([
      database.insert(paymentBatches).values({
        id: batchId,
        processor: options.processor,
        status: "pending",
        submittedBy: options.submittedBy,
        submittedAt: now,
        notes: null,
        metadata: JSON.stringify({
          campaignId: options.campaignId,
          ...(options.metadata ?? {}),
        }),
        retryAttempts: 0,
        createdAt: now,
        updatedAt: now,
      }),
      database.insert(paymentBatchItems).values(batchItemValues),
    ] as const);
  }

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
