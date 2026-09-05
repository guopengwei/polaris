import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, asc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { isAdminRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  analysisAdmissionReservations,
  caseRefreshEvents,
  caseRefreshes,
  caseRefreshItems,
  jobPaymentRecords,
  llmJobs,
  patientAnalysisState,
  user,
} from "~/lib/database/schema";

const RETRYABLE_FAMILIES = [
  "second_opinion",
  "trial_candidate_assessment",
] as const;

export async function getFailedCaseRefreshItems() {
  return db
    .select({
      id: caseRefreshItems.id,
      refreshId: caseRefreshItems.refreshId,
      workType: caseRefreshItems.workType,
      revision: caseRefreshItems.revision,
      failureCode: caseRefreshItems.failureCode,
    })
    .from(caseRefreshItems)
    .innerJoin(caseRefreshes, eq(caseRefreshes.id, caseRefreshItems.refreshId))
    .innerJoin(
      patientAnalysisState,
      eq(patientAnalysisState.refreshItemId, caseRefreshItems.id),
    )
    .innerJoin(llmJobs, eq(llmJobs.id, caseRefreshItems.canonicalJobId))
    .where(
      and(
        eq(caseRefreshItems.status, "failed"),
        eq(llmJobs.status, "failed"),
        inArray(caseRefreshItems.workType, RETRYABLE_FAMILIES),
        notInArray(caseRefreshes.status, ["canceled", "excluded"]),
        sql`COALESCE(${caseRefreshes.reasonCode}, '') <> 'operator_paused'`,
      ),
    )
    .orderBy(asc(caseRefreshItems.updatedAt))
    .limit(100);
}

/** Retry an execution through normal admission, retaining its failed job/payment. */
export async function retryFailedCaseRefreshItem(input: {
  itemId: string;
  actorId: string;
  expectedRevision: number;
  reason: string;
}) {
  if (!input.reason.trim() || !Number.isSafeInteger(input.expectedRevision)) {
    throw new Response("invalid_retry_command", { status: 400 });
  }
  const actor = await db.query.user.findFirst({
    where: eq(user.id, input.actorId),
    columns: { role: true },
  });
  if (!actor || !isAdminRole(actor.role)) {
    throw new Response(null, { status: 403 });
  }
  const item = await db.query.caseRefreshItems.findFirst({
    where: eq(caseRefreshItems.id, input.itemId),
  });
  if (!item) throw new Response(null, { status: 404 });
  const retryId = `operator-retry:${item.id}:${input.expectedRevision}`;
  const refresh = await db.query.caseRefreshes.findFirst({
    where: eq(caseRefreshes.id, item.refreshId),
  });
  if (
    !refresh ||
    ["canceled", "excluded"].includes(refresh.status) ||
    refresh.reasonCode === "operator_paused"
  ) {
    throw new Response("refresh_not_retryable", { status: 409 });
  }
  // Repeating the same revision resumes delivery; it never creates another execution.
  if (item.paymentRecordId !== retryId) {
    if (item.revision !== input.expectedRevision) {
      throw new Response("stale_revision", { status: 409 });
    }
    if (
      item.status !== "failed" ||
      !RETRYABLE_FAMILIES.some((family) => family === item.workType) ||
      !item.canonicalJobId
    ) {
      throw new Response("item_not_retryable", { status: 409 });
    }
    const [job, projection, payment] = await Promise.all([
      db.query.llmJobs.findFirst({
        where: eq(llmJobs.id, item.canonicalJobId),
      }),
      db.query.patientAnalysisState.findFirst({
        where: and(
          eq(patientAnalysisState.patientId, refresh.patientId),
          eq(patientAnalysisState.reportFamily, item.workType),
          eq(patientAnalysisState.refreshItemId, item.id),
        ),
      }),
      item.paymentRecordId
        ? db.query.jobPaymentRecords.findFirst({
            where: eq(jobPaymentRecords.id, item.paymentRecordId),
          })
        : undefined,
    ]);
    if (job?.status !== "failed" || !projection) {
      throw new Response("item_not_current_failed_execution", { status: 409 });
    }
    if (payment?.paymentStatus === "reserved") {
      throw new Response("failed_payment_not_settled", { status: 409 });
    }
    const now = new Date();
    await db
      .insert(jobPaymentRecords)
      .values({
        id: retryId,
        userId: refresh.billingOwnerId,
        serviceType:
          item.workType === "second_opinion"
            ? "second_opinion"
            : "trial_matcher",
        jobId: retryId,
        paymentStatus: "free_upgrade",
        creditsCharged: 0,
        metadata: JSON.stringify({
          caseRefreshId: refresh.id,
          caseRefreshItemId: item.id,
          sourceJobId: job.id,
          sourcePaymentRecordId: item.paymentRecordId,
          actorId: input.actorId,
          reason: input.reason.trim(),
        }),
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();
    await db
      .insert(caseRefreshEvents)
      .values({
        eventId: retryId,
        refreshId: refresh.id,
        refreshItemId: item.id,
        actorId: input.actorId,
        eventType: "operator_retry_requested",
        fromState: "failed",
        toState: "retrying",
        revision: input.expectedRevision,
        reasonCode: "operator_retry",
        occurredAt: now,
        acceptedAt: now,
      })
      .onConflictDoNothing();
    // A released reservation must re-enter the normal capacity check.
    await db
      .update(analysisAdmissionReservations)
      .set({
        state: "expired",
        updatedAt: now,
      })
      .where(
        and(
          eq(analysisAdmissionReservations.refreshItemId, item.id),
          eq(analysisAdmissionReservations.state, "released"),
        ),
      );
    const [updated] = await db
      .update(caseRefreshItems)
      .set({
        status: "retrying",
        canonicalJobId: null,
        paymentRecordId: retryId,
        retryGeneration: sql`${caseRefreshItems.retryGeneration} + 1`,
        terminalReason: null,
        failureCategory: null,
        failureCode: null,
        failurePhase: null,
        failureRetryable: null,
        diagnosticFingerprint: null,
        startedAt: null,
        completedAt: null,
        revision: sql`${caseRefreshItems.revision} + 1`,
        updatedAt: now,
      })
      .where(
        and(
          eq(caseRefreshItems.id, item.id),
          eq(caseRefreshItems.revision, input.expectedRevision),
          eq(caseRefreshItems.status, "failed"),
        ),
      )
      .returning();
    if (!updated) {
      const winner = await db.query.caseRefreshItems.findFirst({
        where: eq(caseRefreshItems.id, item.id),
      });
      if (winner?.paymentRecordId !== retryId) {
        throw new Response("stale_revision", { status: 409 });
      }
    }
  }
  const now = new Date();
  await db
    .update(caseRefreshes)
    .set({
      status: "planned",
      completedAt: null,
      revision: sql`${caseRefreshes.revision} + 1`,
      updatedAt: now,
    })
    .where(
      and(
        eq(caseRefreshes.id, refresh.id),
        inArray(caseRefreshes.status, ["failed", "partial"]),
        sql`EXISTS (SELECT 1 FROM case_refresh_items WHERE id = ${item.id} AND status = 'retrying')`,
      ),
    );
  await db
    .update(patientAnalysisState)
    .set({
      currentness: "refreshing",
      reasonCode: "operator_retry",
      revision: sql`${patientAnalysisState.revision} + 1`,
      updatedAt: now,
    })
    .where(
      and(
        eq(patientAnalysisState.refreshItemId, item.id),
        eq(patientAnalysisState.currentness, "failed"),
        sql`EXISTS (SELECT 1 FROM case_refresh_items WHERE id = ${item.id} AND status IN ('retrying', 'queued', 'running', 'admitted'))`,
      ),
    );
  await getRuntimeEnv().CASE_REFRESH_QUEUE?.send({
    version: 1,
    type: "refresh_requested",
    eventId: crypto.randomUUID(),
    refreshId: refresh.id,
    occurredAt: now.getTime(),
  });
  return { refreshId: refresh.id, itemId: item.id, retryId };
}
