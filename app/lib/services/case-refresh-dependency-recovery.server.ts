import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  caseRefreshDependencies,
  caseRefreshItems,
  jobPaymentRecords,
  patientAnalysisState,
} from "~/lib/database/schema";
import { refundPaymentRecord } from "./payment-gate.server";

export async function recoverFailedDependencies(input: {
  refreshId: string;
  rootItemId: string;
  retryId: string;
  billingOwnerId: string;
}) {
  const edges = await db
    .select()
    .from(caseRefreshDependencies)
    .where(eq(caseRefreshDependencies.refreshId, input.refreshId));
  const descendants = new Set([input.rootItemId]);
  for (let pass = 0; pass < edges.length; pass++)
    for (const edge of edges)
      if (descendants.has(edge.prerequisiteItemId))
        descendants.add(edge.itemId);
  descendants.delete(input.rootItemId);
  if (!descendants.size) return;
  const items = await db
    .select()
    .from(caseRefreshItems)
    .where(
      and(
        inArray(caseRefreshItems.id, [...descendants]),
        eq(caseRefreshItems.status, "failed"),
        eq(caseRefreshItems.terminalReason, "prerequisite_failed"),
      ),
    );
  const now = new Date();
  for (const item of items) {
    if (item.paymentRecordId)
      await refundPaymentRecord(item.paymentRecordId, "dependency_recovery");
    const paymentId = `${input.retryId}:dependency:${item.id}`;
    await db
      .insert(jobPaymentRecords)
      .values({
        id: paymentId,
        userId: input.billingOwnerId,
        jobId: paymentId,
        serviceType:
          item.workType === "trial_candidate_assessment"
            ? "trial_matcher"
            : item.workType,
        paymentStatus: "free_upgrade",
        creditsCharged: 0,
        metadata: JSON.stringify({
          sourcePaymentRecordId: item.paymentRecordId,
          rootRecoveryId: input.retryId,
          caseRefreshItemId: item.id,
        }),
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();
    await db
      .update(caseRefreshItems)
      .set({
        status: "blocked",
        paymentRecordId: paymentId,
        canonicalJobId: null,
        retryGeneration: sql`${caseRefreshItems.retryGeneration} + 1`,
        terminalReason: null,
        failureCode: null,
        failureCategory: null,
        failurePhase: null,
        failureRetryable: null,
        startedAt: null,
        completedAt: null,
        revision: sql`${caseRefreshItems.revision} + 1`,
        updatedAt: now,
      })
      .where(
        and(
          eq(caseRefreshItems.id, item.id),
          eq(caseRefreshItems.revision, item.revision),
          eq(caseRefreshItems.status, "failed"),
        ),
      );
  }
  await db
    .update(patientAnalysisState)
    .set({
      currentness: "refreshing",
      reasonCode: "dependency_recovery",
      revision: sql`${patientAnalysisState.revision} + 1`,
      updatedAt: now,
    })
    .where(
      and(
        inArray(patientAnalysisState.refreshItemId, [...descendants]),
        eq(patientAnalysisState.currentness, "failed"),
        sql`EXISTS (SELECT 1 FROM case_refresh_items i WHERE i.id = ${patientAnalysisState.refreshItemId} AND i.status = 'blocked')`,
      ),
    );
}
