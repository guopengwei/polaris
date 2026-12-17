import { refundJobPaymentRecord } from "@workers/shared/payment";
import { and, asc, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import type { Database } from "~/lib/database/db.server";
import { caseRefreshItems, jobPaymentRecords } from "~/lib/database/schema";

export function caseExecutionKey(itemId: string, generation: number) {
  const base = `case-refresh-item:${itemId}`;
  return generation > 1 ? `${base}:generation:${generation}` : base;
}

// An interrupted operation can leave an item terminal before payment settlement
// (or even before the reservation id was attached). Only original billable
// reservations are eligible here; replacements have their own free receipt.
// Any old, live or completed canonical owner is a reason to leave it alone.
export function stoppedCaseWork(
  db: Database,
  filter: { refreshId?: string; itemId?: string; due?: Date },
) {
  return db
    .select({ paymentId: jobPaymentRecords.id, itemId: caseRefreshItems.id })
    .from(caseRefreshItems)
    .innerJoin(
      jobPaymentRecords,
      and(
        eq(jobPaymentRecords.jobId, caseRefreshItems.id),
        sql`${jobPaymentRecords.serviceType} = CASE WHEN ${caseRefreshItems.workType} = 'trial_candidate_assessment' THEN 'trial_matcher' ELSE ${caseRefreshItems.workType} END`,
        sql`(${caseRefreshItems.paymentRecordId} IS NULL OR ${caseRefreshItems.paymentRecordId} = ${jobPaymentRecords.id})`,
      ),
    )
    .where(
      and(
        filter.refreshId
          ? eq(caseRefreshItems.refreshId, filter.refreshId)
          : undefined,
        filter.itemId ? eq(caseRefreshItems.id, filter.itemId) : undefined,
        filter.due
          ? or(
              isNull(caseRefreshItems.nextReconcileAt),
              lte(caseRefreshItems.nextReconcileAt, filter.due),
            )
          : undefined,
        inArray(jobPaymentRecords.paymentStatus, [
          "reserved",
          "free_trial",
          "refunding",
        ]),
        or(
          inArray(caseRefreshItems.status, [
            "canceled",
            "excluded",
            "not_applicable",
          ]),
          and(
            eq(caseRefreshItems.status, "failed"),
            eq(caseRefreshItems.failurePhase, "dispatch"),
          ),
        ),
        sql`NOT EXISTS (SELECT 1 FROM llm_jobs j WHERE j.refresh_item_id = ${caseRefreshItems.id} AND j.status NOT IN ('failed','canceled'))`,
      ),
    )
    .orderBy(asc(caseRefreshItems.nextReconcileAt), asc(caseRefreshItems.id))
    .limit(50);
}

export async function settleStoppedCaseWork(
  db: Database,
  refreshId?: string,
  itemId?: string,
) {
  const rows = await stoppedCaseWork(db, { refreshId, itemId });
  for (const { paymentId } of rows) {
    await refundJobPaymentRecord(db, paymentId, "case_refresh_work_stopped");
  }
}

export function mtbReviewFingerprint(itemId: string, generation: number) {
  return `mtb:${itemId}:generation:${generation}`;
}
