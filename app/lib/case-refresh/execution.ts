import { refundJobPaymentRecord } from "@workers/shared/payment";
import { and, eq, inArray, or, sql } from "drizzle-orm";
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
export async function settleStoppedCaseWork(db: Database, refreshId?: string) {
  const rows = await db
    .select({ paymentId: jobPaymentRecords.id })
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
        refreshId ? eq(caseRefreshItems.refreshId, refreshId) : undefined,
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
    .limit(50);
  for (const { paymentId } of rows) {
    await refundJobPaymentRecord(db, paymentId, "case_refresh_work_stopped");
  }
}
