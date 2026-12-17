import {
  auditedPayoutOrders,
  holdPayout,
  matchedPaymentRecord,
  signedObligation,
  signedRewardType,
} from "@workers/shared/payout-receipt";
import {
  createPaymentQueueMessage,
  enqueuePaymentMessage,
} from "@workers/shared/queues";
import {
  and,
  asc,
  count,
  eq,
  inArray,
  isNull,
  lte,
  or,
  sql,
} from "drizzle-orm";
import { nanoid } from "nanoid";

import { db as defaultDb } from "~/lib/database/db.server";
import { paymentBatches, paymentBatchItems } from "~/lib/database/schema";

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
  const { campaignId, processor, submittedBy } = options;
  const scope = sql`processor = ${processor} AND status IN ('building','pending')
    AND json_extract(CASE WHEN json_valid(metadata) THEN metadata END, '$.campaignId') = ${campaignId}`;
  // D1 serializes this statement. Concurrent requests can only acquire one new parent.
  await database.run(sql`
    INSERT INTO payment_batches (id, processor, status, submitted_by, metadata, created_at, updated_at)
    SELECT ${nanoid()}, ${processor}, 'building', ${submittedBy},
      ${JSON.stringify({ ...options.metadata, campaignId })}, unixepoch(), unixepoch()
    WHERE NOT EXISTS (SELECT 1 FROM payment_batches WHERE ${scope})
      AND EXISTS (SELECT 1 FROM reward_ledger_entries r WHERE r.campaign_id = ${campaignId}
        AND r.status = 'pending' AND NOT EXISTS (SELECT 1 FROM payment_batch_items i WHERE i.ledger_entry_id = r.id))`);
  const active = await database.query.paymentBatches.findFirst({
    where: scope,
    orderBy: [
      sql`CASE status WHEN 'pending' THEN 0 ELSE 1 END`,
      asc(paymentBatches.createdAt),
      asc(paymentBatches.id),
    ],
  });
  if (!active)
    return { status: "noop", batchId: null, itemCount: 0, queued: false };
  return finishPaymentBatch(database, options.queue, active, campaignId);
}

async function finishPaymentBatch(
  database: typeof defaultDb,
  queue: Queue | undefined,
  batch: typeof paymentBatches.$inferSelect,
  campaignId: string,
): Promise<PaymentBatchResult> {
  const batchId = batch.id;
  if (batch.status === "building") {
    // Select and claim at most 200 rewards inside D1. Existing members count toward the cap on replay.
    await database.run(sql`
      INSERT INTO payment_batch_items (id, batch_id, ledger_entry_id, amount_cents, currency, created_at, updated_at)
      SELECT lower(hex(randomblob(16))), ${batchId}, r.id, r.amount_cents, r.currency, unixepoch(), unixepoch()
      FROM reward_ledger_entries r WHERE r.campaign_id = ${campaignId} AND r.status = 'pending'
        AND EXISTS (SELECT 1 FROM payment_batches WHERE id = ${batchId} AND status = 'building')
        AND NOT EXISTS (SELECT 1 FROM payment_batch_items i WHERE i.ledger_entry_id = r.id)
      ORDER BY r.created_at, r.id LIMIT max(0, 200 - (SELECT count(*) FROM payment_batch_items WHERE batch_id = ${batchId}))
      ON CONFLICT(ledger_entry_id) DO NOTHING`);
    await database.run(sql`
      INSERT INTO payment_records (id, batch_id, ledger_entry_id, patient_id, campaign_id, consent_id, payment_method,
        processor, amount_cents, currency, created_at, updated_at)
      SELECT lower(hex(randomblob(16))), i.batch_id, r.id, r.patient_id, r.campaign_id, r.consent_id,
        ${signedRewardType},
        ${batch.processor}, i.amount_cents, i.currency, unixepoch(), unixepoch()
      FROM payment_batch_items i JOIN reward_ledger_entries r ON r.id = i.ledger_entry_id
        JOIN data_exports e ON e.id=r.export_id
      WHERE i.batch_id = ${batchId} AND ${signedObligation} AND EXISTS (SELECT 1 FROM payment_batches WHERE id = ${batchId} AND status = 'building')
      ON CONFLICT(ledger_entry_id) DO NOTHING`);
    // A single parent transition commits the exact membership and its audits.
    // Incomplete historical obligations require human review, not a fallback.
    await database.run(sql`
      UPDATE payment_batches SET status = CASE
        WHEN NOT EXISTS (SELECT 1 FROM payment_batch_items WHERE batch_id=${batchId}) THEN 'canceled'
        WHEN (SELECT count(*) FROM payment_batch_items WHERE batch_id=${batchId}) BETWEEN 1 AND 200
          AND (SELECT count(*) FROM payment_batch_items WHERE batch_id=${batchId})=
              (SELECT count(*) FROM payment_records WHERE batch_id=${batchId})
          AND (SELECT count(*) FROM payment_batch_items WHERE batch_id=${batchId})=
              (SELECT count(*) FROM payment_batch_items i
                JOIN reward_ledger_entries r ON r.id=i.ledger_entry_id
                JOIN data_exports e ON e.id=r.export_id
                JOIN payment_records p ON p.ledger_entry_id=r.id
                WHERE i.batch_id=${batchId} AND p.processor=${batch.processor} AND p.campaign_id=${campaignId}
                  AND ${signedObligation} AND ${matchedPaymentRecord})
          THEN 'pending' ELSE 'reconciliation_required' END,
        metadata=json_set(metadata,'$.admissionCount',(SELECT count(*) FROM payment_batch_items WHERE batch_id=${batchId})),
        updated_at=unixepoch()
      WHERE id=${batchId} AND status='building'
        AND EXISTS (SELECT 1 FROM sqlite_master WHERE type='trigger' AND name='audit_payment_batch')`);
  }

  const saved =
    batch.status === "building"
      ? await database.query.paymentBatches.findFirst({
          where: eq(paymentBatches.id, batchId),
        })
      : batch;
  if (!saved || saved.status === "canceled")
    return { status: "noop", batchId: null, itemCount: 0, queued: false };
  if (saved.status === "building" || saved.status === "reconciliation_required")
    throw new Error(`payment_batch_records_incomplete:${batchId}`);
  const [items] = await database
    .select({ total: count() })
    .from(paymentBatchItems)
    .where(eq(paymentBatchItems.batchId, batchId));
  const queued =
    saved.status === "pending"
      ? await dispatchPaymentBatch(database, queue, saved)
      : true;
  return { status: "created", batchId, itemCount: items?.total ?? 0, queued };
}

async function dispatchPaymentBatch(
  database: typeof defaultDb,
  queue: Queue | undefined,
  batch: typeof paymentBatches.$inferSelect,
): Promise<boolean> {
  if (batch.queueEnqueuedAt) return true;
  if (!queue || !batch.submittedBy) return false;
  try {
    const metadata = JSON.parse(batch.metadata ?? "{}");
    if (
      !metadata ||
      typeof metadata !== "object" ||
      Array.isArray(metadata) ||
      "unparsedBatchMetadata" in metadata
    )
      return false;
    if (!(await auditedPayoutOrders(database, batch.id))) {
      await holdPayout(database, batch.id);
      return false;
    }
    delete metadata.payoutRecovery;
    await enqueuePaymentMessage(
      queue,
      createPaymentQueueMessage({
        batchId: batch.id,
        processor: batch.processor,
        submittedBy: batch.submittedBy,
        metadata,
      }),
    );
    await database
      .update(paymentBatches)
      .set({
        queueEnqueuedAt: new Date(),
        metadata: sql`CASE WHEN json_valid(${paymentBatches.metadata}) THEN json_remove(${paymentBatches.metadata}, '$.payoutRecovery') ELSE ${paymentBatches.metadata} END`,
      })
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
      and(
        sql`coalesce(json_extract(CASE WHEN json_valid(${paymentBatches.metadata}) THEN ${paymentBatches.metadata} END, '$.payoutRecovery.retryAt'), 0) <= unixepoch()`,
        sql`coalesce(json_extract(CASE WHEN json_valid(${paymentBatches.metadata}) THEN ${paymentBatches.metadata} END, '$.providerConfiguration.retryAt'), 0) <= unixepoch()`,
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
      ),
    )
    .orderBy(asc(paymentBatches.updatedAt), asc(paymentBatches.id))
    .limit(25);
  for (const batch of batches) {
    try {
      if (!batch.submittedBy) throw new Error("missing_submitter");
      if (batch.status === "building") {
        const metadata = JSON.parse(batch.metadata ?? "{}");
        if (typeof metadata?.campaignId !== "string")
          throw new Error("missing_campaign");
        const result = await finishPaymentBatch(
          database,
          queue,
          batch,
          metadata.campaignId,
        );
        if (queue && result.status === "created" && !result.queued)
          throw new Error("dispatch_failed");
      } else if (
        !(await dispatchPaymentBatch(database, queue, {
          ...batch,
          queueEnqueuedAt: null,
        }))
      ) {
        throw new Error("dispatch_failed");
      }
    } catch (error) {
      const reason =
        error instanceof SyntaxError
          ? "invalid_metadata"
          : error instanceof Error &&
              [
                "missing_campaign",
                "missing_submitter",
                "dispatch_failed",
              ].includes(error.message)
            ? error.message
            : "build_incomplete";
      await database
        .update(paymentBatches)
        .set({
          metadata: sql`json_set(CASE WHEN json_type(CASE WHEN json_valid(${paymentBatches.metadata}) THEN ${paymentBatches.metadata} END) = 'object'
            THEN ${paymentBatches.metadata} ELSE json_object('unparsedBatchMetadata', ${paymentBatches.metadata}) END,
            '$.payoutRecovery', json_object('error', ${reason}, 'retryAt', unixepoch() + 300))`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(paymentBatches.id, batch.id),
            inArray(paymentBatches.status, [
              "building",
              "pending",
              "submitting",
            ]),
          ),
        );
    }
  }
}
