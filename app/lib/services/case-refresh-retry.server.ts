import {
  type LineagePin,
  requireSnapshotLineage,
} from "@workers/shared/analysis-lineage";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, asc, eq, inArray, notInArray, or, sql } from "drizzle-orm";
import { hasSupersedingBroadActivation } from "~/lib/case-refresh/release";
import { CASE_REFRESH_WORK_TYPES } from "~/lib/case-refresh/types";
import { db } from "~/lib/database/db.server";
import {
  analysisAdmissionReservations,
  caseRefreshEvents,
  caseRefreshes,
  caseRefreshItems,
  jobPaymentRecords,
  llmJobs,
  patientAnalysisState,
  patientContextSnapshots,
  patientResolutionCommands,
} from "~/lib/database/schema";
import { recoverFailedDependencies } from "./case-refresh-dependency-recovery.server";
import {
  getCaseRefreshFamilyRequest,
  requiresCaseRefreshLineage,
} from "./case-refresh-planning.server";
import {
  appendResolutionPhase,
  claimResolutionCommand,
  reviewerAuthority,
} from "./patient-action-commands.server";
import { resumeCaseRecoverySuccessor } from "./patient-case-recovery-successor.server";
import { getPatientRecoveryRootIssue } from "./patient-recovery-lineage.server";
import { getLatestPatientSnapshot } from "./patient-snapshot-read.server";
import { resolvePatientWorkspaceAccessForActor } from "./patient-workspace-access.server";

const RETRYABLE_FAMILIES = CASE_REFRESH_WORK_TYPES;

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
    .leftJoin(llmJobs, eq(llmJobs.id, caseRefreshItems.canonicalJobId))
    .where(
      and(
        eq(caseRefreshItems.status, "failed"),
        or(
          eq(llmJobs.status, "failed"),
          and(
            eq(caseRefreshItems.terminalReason, "dispatch_exhausted"),
            sql`${caseRefreshItems.canonicalJobId} IS NULL`,
          ),
        ),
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
  idempotencyKey?: string;
  acceptedCommandId?: string;
  sourceFingerprint?: string;
}) {
  if (!input.reason.trim() || !Number.isSafeInteger(input.expectedRevision)) {
    throw new Response("invalid_retry_command", { status: 400 });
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
  const access = await resolvePatientWorkspaceAccessForActor(
    input.actorId,
    refresh.patientId,
  );
  const accepted =
    input.acceptedCommandId || input.idempotencyKey
      ? await db.query.patientResolutionCommands.findFirst({
          where: and(
            input.acceptedCommandId
              ? eq(patientResolutionCommands.id, input.acceptedCommandId)
              : eq(
                  patientResolutionCommands.idempotencyKey,
                  input.idempotencyKey ?? "",
                ),
            eq(patientResolutionCommands.actorId, input.actorId),
            eq(patientResolutionCommands.patientId, refresh.patientId),
            eq(patientResolutionCommands.issueId, `failure:${item.id}`),
            eq(
              patientResolutionCommands.sourceRevision,
              input.expectedRevision,
            ),
            eq(patientResolutionCommands.commandKind, "retry"),
          ),
        })
      : undefined;
  if (
    !access.capabilities["analysis.recover"] &&
    !(input.acceptedCommandId && accepted)
  )
    throw new Response(null, {
      status: access.effectiveAccess === "none" ? 404 : 403,
    });
  const undispatched =
    !item.canonicalJobId &&
    item.terminalReason === "dispatch_exhausted" &&
    item.failurePhase === "dispatch";
  const sourceJob = item.canonicalJobId
    ? await db.query.llmJobs.findFirst({
        where: eq(llmJobs.id, item.canonicalJobId),
      })
    : undefined;
  if (
    item.paymentRecordId !== retryId &&
    (item.status !== "failed" ||
      item.revision !== input.expectedRevision ||
      (!undispatched &&
        (!sourceJob ||
          (sourceJob.status !== "failed" &&
            item.failurePhase !== "artifact_validation"))))
  ) {
    throw new Response("item_not_retryable", { status: 409 });
  }
  if (item.paymentRecordId !== retryId && !accepted) {
    const [projection, payment] = await Promise.all([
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
    if (!projection)
      throw new Response("item_not_current_failed_execution", { status: 409 });
    if (
      (item.paymentRecordId && !payment) ||
      (payment &&
        !["charged", "refunded", "free_admin", "free_upgrade"].includes(
          payment.paymentStatus,
        ))
    )
      throw new Response("failed_payment_not_settled", { status: 409 });
  }
  const latestSnapshot = await getLatestPatientSnapshot(db, refresh.patientId);
  const recoveryEvidence = accepted
    ? (JSON.parse(accepted.evidenceReferences) as {
        snapshotId?: string;
        analysisLineage?: LineagePin;
      })
    : null;
  const snapshotId =
    recoveryEvidence?.snapshotId ?? latestSnapshot?.id ?? refresh.snapshotId;
  if (
    !accepted &&
    input.sourceFingerprint &&
    input.sourceFingerprint !==
      `${refresh.snapshotId}:${item.id}:${input.expectedRevision}:${latestSnapshot?.id ?? ""}`
  )
    throw new Response("stale_evidence", { status: 409 });
  let retryLineage = recoveryEvidence?.analysisLineage;
  if (
    !accepted &&
    item.paymentRecordId !== retryId &&
    requiresCaseRefreshLineage(item.workType)
  ) {
    const original = getCaseRefreshFamilyRequest(
      refresh,
      item.workType as (typeof CASE_REFRESH_WORK_TYPES)[number],
    ).analysisLineage;
    if (original && snapshotId === refresh.snapshotId) {
      retryLineage = original;
    } else {
      const selected =
        latestSnapshot?.id === snapshotId
          ? latestSnapshot
          : await db.query.patientContextSnapshots.findFirst({
              where: and(
                eq(patientContextSnapshots.id, snapshotId),
                eq(patientContextSnapshots.patientId, refresh.patientId),
              ),
            });
      if (!selected) throw new Error("case_refresh_snapshot_not_found");
      retryLineage = requireSnapshotLineage(refresh.patientId, selected);
    }
  }
  const recoveryCommand = await claimResolutionCommand(
    {
      patientId: refresh.patientId,
      issueId: `failure:${item.id}`,
      actorId: input.actorId,
      reviewerAuthority:
        accepted?.reviewerAuthority ?? reviewerAuthority(access),
      decision: JSON.stringify({ type: "retry", reason: input.reason }),
      evidenceReferences:
        accepted?.evidenceReferences ??
        JSON.stringify({
          snapshotId,
          analysisLineage: retryLineage,
          recoveryRootIssueId: await getPatientRecoveryRootIssue(
            refresh.patientId,
            `failure:${item.id}`,
          ),
        }),
      sourceRevision: input.expectedRevision,
      sourceFingerprint:
        accepted?.sourceFingerprint ??
        input.sourceFingerprint ??
        `${refresh.snapshotId}:${item.id}:${input.expectedRevision}`,
      idempotencyKey: input.idempotencyKey ?? retryId,
      commandKind: "retry",
    },
    new Date(),
    sourceJob?.providerRetryAt &&
      sourceJob.providerRetryAt > sourceJob.availableAt
      ? sourceJob.providerRetryAt
      : sourceJob?.availableAt,
  );
  if (
    snapshotId !== refresh.snapshotId ||
    (await hasSupersedingBroadActivation(db, refresh.activationRevision))
  )
    return resumeCaseRecoverySuccessor(
      recoveryCommand,
      item,
      refresh.billingOwnerId,
      snapshotId,
    );
  // Repeating the same revision resumes delivery; it never creates another execution.
  if (item.paymentRecordId !== retryId) {
    if (item.revision !== input.expectedRevision) {
      throw new Response("stale_revision", { status: 409 });
    }
    if (
      item.status !== "failed" ||
      !RETRYABLE_FAMILIES.some((family) => family === item.workType) ||
      (!item.canonicalJobId && !undispatched)
    ) {
      throw new Response("item_not_retryable", { status: 409 });
    }
    const [job, projection, payment] = await Promise.all([
      item.canonicalJobId
        ? db.query.llmJobs.findFirst({
            where: eq(llmJobs.id, item.canonicalJobId),
          })
        : undefined,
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
    if (
      (!undispatched &&
        (!job ||
          (job.status !== "failed" &&
            item.failurePhase !== "artifact_validation"))) ||
      !projection
    ) {
      throw new Response("item_not_current_failed_execution", { status: 409 });
    }
    if (
      (item.paymentRecordId && !payment) ||
      (payment &&
        !["charged", "refunded", "free_admin", "free_upgrade"].includes(
          payment.paymentStatus,
        ))
    ) {
      throw new Response("failed_payment_not_settled", { status: 409 });
    }
    const now = new Date();
    await db
      .insert(jobPaymentRecords)
      .values({
        id: retryId,
        userId: refresh.billingOwnerId,
        serviceType:
          item.workType === "trial_candidate_assessment"
            ? "trial_matcher"
            : item.workType,
        jobId: retryId,
        paymentStatus: "free_upgrade",
        creditsCharged: 0,
        metadata: JSON.stringify({
          caseRefreshId: refresh.id,
          caseRefreshItemId: item.id,
          analysisLineage: retryLineage,
          sourceJobId: job?.id ?? null,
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
        dispatchFailures: 0,
        nextReconcileAt: null,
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
  await recoverFailedDependencies({
    refreshId: refresh.id,
    rootItemId: item.id,
    retryId,
    billingOwnerId: refresh.billingOwnerId,
  });
  const now = new Date();
  await db
    .update(caseRefreshes)
    .set({
      status: "planned",
      nextReconcileAt: null,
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
  const [selection] = await db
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
    )
    .returning({ id: patientAnalysisState.id });
  if (
    !selection &&
    (await hasSupersedingBroadActivation(db, refresh.activationRevision))
  ) {
    return resumeCaseRecoverySuccessor(
      recoveryCommand,
      item,
      refresh.billingOwnerId,
      snapshotId,
    );
  }
  await appendResolutionPhase(recoveryCommand.id, "work_resumed", {
    refreshId: refresh.id,
    snapshotId: refresh.snapshotId,
  });
  await getRuntimeEnv().CASE_REFRESH_QUEUE?.send({
    version: 1,
    type: "refresh_requested",
    eventId: crypto.randomUUID(),
    refreshId: refresh.id,
    occurredAt: now.getTime(),
  });
  await appendResolutionPhase(recoveryCommand.id, "complete", {
    refreshId: refresh.id,
  });
  return { refreshId: refresh.id, itemId: item.id, retryId };
}
