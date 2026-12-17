import { sql } from "drizzle-orm";
import type { Database } from "~/lib/database/db.server";

const terms = sql`CASE WHEN json_valid(e.metadata) THEN e.metadata END`;
export const signedRewardType = sql`json_extract(${terms},'$.rewardType')`;
// The export is the immutable obligation. Never infer its terms from the
// current campaign, and never silently collapse a specific card to a generic one.
export const signedObligation = sql`
  e.patient_id=r.patient_id AND e.campaign_id=r.campaign_id AND e.payment_reference=r.id
  AND e.payment_status='pending' AND i.status='pending' AND r.status='pending'
  AND json_extract(${terms},'$.publicationVersion')=1
  AND json_extract(${terms},'$.consentId')=r.consent_id
  AND length(trim(json_extract(${terms},'$.consentRevision')))>0
  AND length(trim(json_extract(${terms},'$.consentReceiptHash')))>0
  AND ${signedRewardType} IN ('gift_card','tango_amazon_gift_card')
  AND json_extract(${terms},'$.rewardAmountCents')=r.amount_cents
  AND json_extract(${terms},'$.rewardCurrency')=r.currency
  AND i.amount_cents=r.amount_cents AND i.currency=r.currency AND r.amount_cents>0
`;
export const matchedPaymentRecord = sql`
  p.status='pending' AND p.payment_method=${signedRewardType} AND p.patient_id=r.patient_id
  AND p.campaign_id=r.campaign_id AND p.consent_id=r.consent_id AND p.batch_id=i.batch_id
  AND p.amount_cents=i.amount_cents AND p.currency=i.currency
`;

export type ProviderOrder = {
  paymentId: string;
  rewardType: string;
  amountCents: number;
  currency: string;
};

export async function auditedPayoutOrders(db: Database, batchId: string) {
  const rows = await db.all<ProviderOrder & { expected: number }>(sql`
    SELECT p.id AS paymentId, p.payment_method AS rewardType,p.amount_cents AS amountCents,p.currency,
      json_extract(b.metadata,'$.admissionCount') AS expected
    FROM payment_batches b JOIN payment_batch_items i ON i.batch_id=b.id
    JOIN reward_ledger_entries r ON r.id=i.ledger_entry_id
    JOIN data_exports e ON e.id=r.export_id
    JOIN payment_records p ON p.ledger_entry_id=r.id
    JOIN support_audit_entries a ON a.id='payout:'||p.id
    WHERE b.id=${batchId} AND b.status IN ('pending','submitting') AND p.processor=b.processor
    AND b.submitted_by=a.actor_id AND p.patient_id=a.patient_id AND a.resource_id=p.campaign_id
    AND a.action='queued_payment_batch' AND a.resource_type='data_campaign'
    AND json_extract(b.metadata,'$.campaignId')=p.campaign_id
    AND json_extract(a.metadata,'$.batchId')=b.id AND json_extract(a.metadata,'$.paymentId')=p.id
    AND json_extract(a.metadata,'$.processor')=b.processor
    AND json_extract(a.metadata,'$.rewardType')=p.payment_method
    AND json_extract(a.metadata,'$.amountCents')=p.amount_cents
    AND json_extract(a.metadata,'$.currency')=p.currency
    AND json_extract(a.metadata,'$.itemCount')=json_extract(b.metadata,'$.admissionCount')
    AND (SELECT COUNT(*) FROM payment_batch_items WHERE batch_id=${batchId})=json_extract(b.metadata,'$.admissionCount')
    AND (SELECT COUNT(*) FROM payment_records WHERE batch_id=${batchId})=json_extract(b.metadata,'$.admissionCount')
    AND ${signedObligation} AND ${matchedPaymentRecord}
    ORDER BY p.id LIMIT 201`);
  if (!rows.length || rows.length > 200 || rows.length !== rows[0]?.expected)
    return null;
  return rows.map(({ paymentId, rewardType, amountCents, currency }) => ({
    paymentId,
    rewardType,
    amountCents,
    currency,
  }));
}

export async function holdPayout(
  db: Database,
  batchId: string,
  attempt?: number,
) {
  await db.run(sql`UPDATE payment_batches SET status='reconciliation_required',submission_lease_expires_at=NULL,
    notes='Signed obligation or audit missing; manual reconciliation required.',updated_at=unixepoch()
    WHERE id=${batchId} AND ${attempt === undefined ? sql`(status='pending' OR (status='submitting' AND coalesce(submission_lease_expires_at,0)<=unixepoch()))` : sql`status='submitting' AND retry_attempts=${attempt}`}`);
}
