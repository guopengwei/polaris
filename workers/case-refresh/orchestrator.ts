import { snapshotPin } from "@workers/shared/analysis-lineage";
import { getWorkerDb } from "@workers/shared/database";
import { and, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import {
  caseExecutionKey,
  settleStoppedCaseWork,
} from "~/lib/case-refresh/execution";
import type {
  CanonicalJobTransitionV2,
  CaseRefreshQueueMessage,
  CaseRefreshStatus,
  CaseRefreshWorkType,
  RefreshItemStatus,
} from "~/lib/case-refresh/types";
import { getWorkloadDefinition } from "~/lib/case-refresh/workloads";
import {
  caseRefreshDependencies,
  caseRefreshEvents,
  caseRefreshes,
  caseRefreshItems,
  jobPaymentRecords,
  llmJobs,
  patientAnalysisState,
  patientContextSnapshots,
  releaseContracts,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import {
  getCaseRefreshFamilyRequest,
  resumeCaseRefreshPlanning,
} from "~/lib/services/case-refresh.server";
import { refundPaymentRecord } from "~/lib/services/payment-gate.server";
import {
  claimAdmission,
  createReviewTask,
  releaseAdmission,
} from "./admission";
import { publishArtifact } from "./artifact-publication";
import { appendAcceptedEvent } from "./events";
import {
  hasConfirmedGuidelineForRefresh,
  resumeGuidelineSelectionReviews,
} from "./guideline-selection";

import {
  reconcileTerminalProjections,
  recoverAdmittedItems,
  recoverDispatchFailure,
} from "./recovery";
import { planReleaseRefreshes, releaseItemSelected } from "./release-refresh";
import { handleSnapshotChanged } from "./snapshot-refresh";

type WorkerDb = ReturnType<typeof getWorkerDb>;

const TERMINAL_ITEM_STATUSES: readonly RefreshItemStatus[] = [
  "completed",
  "not_applicable",
  "review_required",
  "failed",
  "excluded",
  "canceled",
];

const STATE_RANK: Readonly<Record<string, number>> = {
  planned: 0,
  blocked: 0,
  admitted: 1,
  queued: 2,
  retrying: 2,
  running: 3,
  completed: 4,
  not_applicable: 4,
  review_required: 4,
  failed: 4,
  excluded: 4,
  canceled: 4,
};

function asWorkType(value: string): CaseRefreshWorkType {
  if (
    value === "guideline_recommendation" ||
    value === "guideline_analysis" ||
    value === "second_opinion" ||
    value === "trial_candidate_assessment" ||
    value === "molecular_tumor_board"
  ) {
    return value;
  }
  throw new Error("case_refresh_workload_unknown");
}

async function eventAlreadyAccepted(
  db: WorkerDb,
  eventId: string,
): Promise<boolean> {
  const event = await db.query.caseRefreshEvents.findFirst({
    columns: { eventId: true },
    where: eq(caseRefreshEvents.eventId, eventId),
  });
  return Boolean(event);
}

async function updateParentState(
  db: WorkerDb,
  refreshId: string,
  now: Date,
): Promise<void> {
  const refresh = await db.query.caseRefreshes.findFirst({
    where: eq(caseRefreshes.id, refreshId),
  });
  if (
    !refresh ||
    ["canceled", "excluded"].includes(refresh.status) ||
    refresh.initializedRevision !== refresh.planningRevision
  )
    return;
  const items = await db
    .select({ status: caseRefreshItems.status })
    .from(caseRefreshItems)
    .where(eq(caseRefreshItems.refreshId, refreshId));
  if (items.length === 0) return;
  const statuses = items.map((item) => item.status as RefreshItemStatus);
  let status: CaseRefreshStatus;
  let completedAt: Date | null = null;
  if (
    statuses.includes("review_required") &&
    !statuses.some((value) =>
      ["planned", "admitted", "queued", "running", "retrying"].includes(value),
    )
  ) {
    status = "waiting_for_review";
  } else if (
    statuses.some((value) => !TERMINAL_ITEM_STATUSES.includes(value))
  ) {
    status = statuses.some((value) => value === "running")
      ? "running"
      : statuses.some((value) => value === "queued" || value === "admitted")
        ? "queued"
        : statuses.some((value) =>
              ["completed", "failed", "retrying"].includes(value),
            )
          ? "running"
          : "planned";
  } else {
    completedAt = now;
    const failures = statuses.filter((value) => value === "failed").length;
    const reviews = statuses.filter(
      (value) => value === "review_required",
    ).length;
    const exclusions = statuses.filter((value) => value === "excluded").length;
    status =
      reviews > 0
        ? "waiting_for_review"
        : failures === statuses.length
          ? "failed"
          : failures > 0
            ? "partial"
            : exclusions === statuses.length
              ? "excluded"
              : "completed";
  }
  if (refresh.status === status) return;
  await db
    .update(caseRefreshes)
    .set({
      status,
      revision: sql`${caseRefreshes.revision} + 1`,
      completedAt,
      updatedAt: now,
    })
    .where(
      and(
        eq(caseRefreshes.id, refresh.id),
        eq(caseRefreshes.revision, refresh.revision),
      ),
    );
}

export async function admitReadyCaseRefreshItems(
  env: Env,
  refreshId: string,
): Promise<{ admitted: number; capacityBlocked: number; terminal: number }> {
  const db = getWorkerDb(env);
  if (!(await resumeCaseRefreshPlanning(refreshId)))
    return { admitted: 0, capacityBlocked: 0, terminal: 0 };
  const refresh = await db.query.caseRefreshes.findFirst({
    where: eq(caseRefreshes.id, refreshId),
  });
  if (
    !refresh ||
    refresh.initializedRevision !== refresh.planningRevision ||
    refresh.reasonCode === "operator_paused" ||
    ["completed", "failed", "excluded", "canceled"].includes(refresh.status)
  ) {
    return { admitted: 0, capacityBlocked: 0, terminal: 0 };
  }
  await recoverAdmittedItems(db, refresh.id);
  await reconcileDependencies(db, refresh.id, new Date());
  const snapshot = await db.query.patientContextSnapshots.findFirst({
    where: and(
      eq(patientContextSnapshots.id, refresh.snapshotId),
      eq(patientContextSnapshots.patientId, refresh.patientId),
    ),
  });
  if (!snapshot) return { admitted: 0, capacityBlocked: 0, terminal: 0 };
  const language = isLanguageCode(refresh.language)
    ? refresh.language
    : DEFAULT_LANGUAGE;
  await resumeGuidelineSelectionReviews(db, refresh, snapshot, language);
  const items = await db
    .select()
    .from(caseRefreshItems)
    .where(
      and(
        eq(caseRefreshItems.refreshId, refresh.id),
        sql`${caseRefreshItems.canonicalJobId} IS NULL`,
        inArray(caseRefreshItems.status, ["planned", "retrying"]),
      ),
    )
    .orderBy(caseRefreshItems.sequence);
  const result = { admitted: 0, capacityBlocked: 0, terminal: 0 };
  const admissions = await Promise.allSettled(
    items.map(async (item) => {
      const workType = asWorkType(item.workType);
      const definition = getWorkloadDefinition(workType);
      const intent = getCaseRefreshFamilyRequest(refresh, workType);
      const contract = await db.query.releaseContracts.findFirst({
        where: and(
          eq(releaseContracts.releaseSetId, refresh.releaseSetId),
          eq(releaseContracts.reportFamily, workType),
        ),
      });
      if (!contract) return;
      const existingJob = await db.query.llmJobs.findFirst({
        where: and(
          eq(llmJobs.refreshItemId, item.id),
          eq(llmJobs.patientId, refresh.patientId),
          eq(llmJobs.worker, definition.worker),
          eq(
            llmJobs.idempotencyKey,
            caseExecutionKey(item.id, item.retryGeneration),
          ),
        ),
      });
      if (existingJob) {
        if (
          ["queued", "processing"].includes(existingJob.status) &&
          !(await claimAdmission({
            env,
            db,
            refreshItemId: item.id,
            releaseSetId: refresh.releaseSetId,
            worker: definition.worker,
            weight: item.admissionWeight,
            now: new Date(),
          }))
        ) {
          result.capacityBlocked += 1;
          return;
        }
        const [linked] = await db
          .update(caseRefreshItems)
          .set({
            canonicalJobId: existingJob.id,
            status:
              existingJob.status === "processing"
                ? "running"
                : existingJob.status === "queued"
                  ? existingJob.attempt > 0
                    ? "retrying"
                    : "queued"
                  : item.status,
            revision: sql`${caseRefreshItems.revision} + 1`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(caseRefreshItems.id, item.id),
              eq(caseRefreshItems.revision, item.revision),
              inArray(caseRefreshItems.status, ["planned", "retrying"]),
            ),
          )
          .returning({ id: caseRefreshItems.id });
        if (!linked) return;
        return;
      }
      const selection =
        intent.trigger === "release_change"
          ? releaseItemSelected(refresh.patientId, item.id, workType)
          : undefined;
      if (selection) {
        const [skipped] = await db
          .update(caseRefreshItems)
          .set({
            status: "excluded",
            terminalReason: "release_selection_changed",
            completedAt: new Date(),
            updatedAt: new Date(),
            revision: sql`${caseRefreshItems.revision} + 1`,
          })
          .where(
            and(
              eq(caseRefreshItems.id, item.id),
              eq(caseRefreshItems.revision, item.revision),
              sql`NOT ${selection}`,
            ),
          )
          .returning({ revision: caseRefreshItems.revision });
        if (skipped) {
          await releaseAdmission(db, item.id, new Date(), {
            itemRevision: skipped.revision,
          });
          result.terminal++;
          return;
        }
      }
      const applicable = await definition.isApplicable({
        db,
        env,
        patientId: refresh.patientId,
        snapshotId: snapshot.id,
        snapshotHash: snapshot.inputHash,
        snapshotMetadata: snapshot.metadata,
        refreshItemId: item.id,
        requestedBy: intent.actorId,
        billingOwnerId: intent.billingOwnerId,
        releaseSetId: refresh.releaseSetId,
        policyVersion: refresh.policyVersion,
        language,
        contract,
      });
      if (!applicable) return;
      const now = new Date();
      const leaseToken = crypto.randomUUID();
      const admitted = await claimAdmission({
        env,
        db,
        refreshItemId: item.id,
        releaseSetId: refresh.releaseSetId,
        worker: definition.worker,
        weight: item.admissionWeight,
        now,
        leaseToken,
      });
      if (!admitted) {
        result.capacityBlocked += 1;
        return;
      }
      const [claimedItem] = await db
        .update(caseRefreshItems)
        .set({
          status: "admitted",
          revision: sql`${caseRefreshItems.revision} + 1`,
          updatedAt: now,
        })
        .where(
          and(
            eq(caseRefreshItems.id, item.id),
            eq(caseRefreshItems.revision, item.revision),
            inArray(caseRefreshItems.status, ["planned", "retrying"]),
            selection,
            sql`EXISTS (SELECT 1 FROM case_refreshes r WHERE r.id=${refresh.id}
              AND r.planning_revision=r.initialized_revision
              AND r.status IN ('planned','waiting_for_review','queued','running','partial')
              AND r.reason_code IS NOT 'operator_paused')`,
            sql`EXISTS (SELECT 1 FROM analysis_admission_reservations a WHERE a.refresh_item_id=${item.id}
              AND a.worker=${definition.worker} AND a.state='active'
              AND a.lease_expires_at>unixepoch())`,
          ),
        )
        .returning({ id: caseRefreshItems.id });
      // The reservation belongs to the item. A losing scheduler must never
      // release capacity already being used by the winning scheduler.
      if (!claimedItem) {
        await releaseAdmission(db, item.id, now, { losingToken: leaseToken });
        return;
      }
      const dispatchGuard = and(
        eq(caseRefreshItems.id, item.id),
        eq(caseRefreshItems.status, "admitted"),
        eq(caseRefreshItems.revision, item.revision + 1),
        eq(caseRefreshItems.retryGeneration, item.retryGeneration),
      );
      try {
        const retryPayment =
          item.retryGeneration > 1 && item.paymentRecordId
            ? await db.query.jobPaymentRecords.findFirst({
                columns: { metadata: true },
                where: eq(jobPaymentRecords.id, item.paymentRecordId),
              })
            : undefined;
        const retryLineage = retryPayment?.metadata
          ? JSON.parse(retryPayment.metadata).analysisLineage
          : undefined;
        const dispatched = await definition.dispatch({
          analysisLineage:
            retryLineage ??
            intent.analysisLineage ??
            snapshotPin(
              refresh.patientId,
              snapshot.inputHash,
              snapshot.metadata,
            ),
          db,
          env,
          patientId: refresh.patientId,
          snapshotId: snapshot.id,
          snapshotHash: snapshot.inputHash,
          snapshotMetadata: snapshot.metadata,
          refreshItemId: item.id,
          executionGeneration: item.retryGeneration,
          requestedBy: intent.actorId,
          billingOwnerId: intent.billingOwnerId,
          releaseSetId: refresh.releaseSetId,
          policyVersion: refresh.policyVersion,
          language,
          contract,
        });
        if (dispatched.status === "queued") {
          const [transitioned] = await db
            .update(caseRefreshItems)
            .set({
              status: "queued",
              canonicalJobId: dispatched.canonicalJobId,
              revision: sql`${caseRefreshItems.revision} + 1`,
              updatedAt: now,
            })
            .where(dispatchGuard)
            .returning({ id: caseRefreshItems.id });
          if (!transitioned) return;
          result.admitted += 1;
        } else {
          const [transitioned] = await db
            .update(caseRefreshItems)
            .set({
              status: dispatched.status,
              terminalReason: dispatched.reason,
              completedAt: now,
              revision: sql`${caseRefreshItems.revision} + 1`,
              updatedAt: now,
            })
            .where(dispatchGuard)
            .returning({ revision: caseRefreshItems.revision });
          if (!transitioned) return;
          if (
            dispatched.status === "review_required" &&
            !(
              item.workType === "molecular_tumor_board" &&
              dispatched.reason === "molecular_tumor_board_sources_unreadable"
            )
          ) {
            await createReviewTask(db, {
              item,
              refresh,
              reason: dispatched.reason,
              now,
            });
          }
          await releaseAdmission(db, item.id, now, {
            itemRevision: transitioned.revision,
          });
          result.terminal += 1;
        }
      } catch (error) {
        const failure = await definition.mapFailure({
          error,
          phase: "dispatch",
          attempt: item.dispatchFailures + 1,
          retryable: true,
        });
        if (await recoverDispatchFailure(db, item, failure, now))
          result.terminal += 1;
      }
    }),
  );
  for (const admission of admissions) {
    if (admission.status === "rejected") throw admission.reason;
  }
  if (result.terminal) {
    await settleStoppedCaseWork(db, refresh.id);
    await reconcileDependencies(db, refresh.id, new Date());
  }
  await reconcileTerminalProjections(db, refresh.id);
  await updateParentState(db, refresh.id, new Date());
  return result;
}

async function reconcileDependencies(
  db: WorkerDb,
  refreshId: string,
  now: Date,
) {
  let newlyReady = false;
  const dependent = alias(caseRefreshItems, "dependent");
  // Re-read after a transition so failures propagate through older, deeper plans.
  while (true) {
    const edges = await db
      .select({
        itemId: caseRefreshDependencies.itemId,
        status: caseRefreshItems.status,
        dependentFamily: dependent.workType,
      })
      .from(caseRefreshDependencies)
      .innerJoin(dependent, eq(dependent.id, caseRefreshDependencies.itemId))
      .innerJoin(
        caseRefreshItems,
        eq(caseRefreshItems.id, caseRefreshDependencies.prerequisiteItemId),
      )
      .where(
        and(
          eq(caseRefreshDependencies.refreshId, refreshId),
          eq(dependent.status, "blocked"),
        ),
      );
    const alreadySelected =
      edges.some(
        (edge) =>
          edge.dependentFamily === "guideline_analysis" &&
          edge.status !== "completed",
      ) && (await hasConfirmedGuidelineForRefresh(db, refreshId));
    const prerequisites = new Map<string, RefreshItemStatus[]>();
    for (const { itemId, status, dependentFamily } of edges) {
      const states = prerequisites.get(itemId) ?? [];
      // Pre-upgrade Second Opinion items can carry a retired guideline edge.
      if (
        dependentFamily !== "second_opinion" &&
        !(dependentFamily === "guideline_analysis" && alreadySelected)
      )
        states.push(status);
      prerequisites.set(itemId, states);
    }
    let changed = false;
    for (const [itemId, states] of prerequisites) {
      const status = states.every((state) => state === "completed")
        ? "planned"
        : states.includes("failed")
          ? "failed"
          : states.some((state) => state === "excluded" || state === "canceled")
            ? "excluded"
            : states.includes("not_applicable")
              ? "not_applicable"
              : null;
      if (!status) continue;
      const [transition] = await db
        .update(caseRefreshItems)
        .set({
          status,
          terminalReason:
            status === "planned" ? null : `prerequisite_${status}`,
          failureCode: status === "failed" ? "prerequisite_failed" : null,
          failureCategory: status === "failed" ? "orchestration" : null,
          failureRetryable: status === "failed" ? false : null,
          completedAt: status === "planned" ? null : now,
          updatedAt: now,
          revision: sql`${caseRefreshItems.revision} + 1`,
        })
        .where(
          and(
            eq(caseRefreshItems.id, itemId),
            eq(caseRefreshItems.status, "blocked"),
          ),
        )
        .returning({ id: caseRefreshItems.id });
      if (transition) {
        changed = true;
        if (status === "planned") newlyReady = true;
      }
    }
    if (!changed) break;
  }
  const settled = await db
    .select()
    .from(caseRefreshItems)
    .where(
      and(
        eq(caseRefreshItems.refreshId, refreshId),
        inArray(caseRefreshItems.terminalReason, [
          "prerequisite_failed",
          "prerequisite_excluded",
          "prerequisite_not_applicable",
        ]),
      ),
    );
  for (const item of settled) {
    await db
      .update(patientAnalysisState)
      .set({
        currentness:
          item.status === "failed"
            ? "failed"
            : item.status === "excluded"
              ? "excluded"
              : "not_applicable",
        reasonCode: item.terminalReason,
        revision: sql`${patientAnalysisState.revision} + 1`,
        updatedAt: now,
      })
      .where(
        and(
          eq(patientAnalysisState.refreshItemId, item.id),
          eq(patientAnalysisState.currentness, "refreshing"),
        ),
      );
    if (item.paymentRecordId)
      await refundPaymentRecord(
        item.paymentRecordId,
        item.terminalReason ?? "prerequisite_unavailable",
      );
  }
  return newlyReady;
}

async function handleCanonicalTransition(
  env: Env,
  db: WorkerDb,
  event: CanonicalJobTransitionV2,
): Promise<void> {
  if (await eventAlreadyAccepted(db, event.eventId)) return;
  const item = await db.query.caseRefreshItems.findFirst({
    where: eq(caseRefreshItems.id, event.refreshItemId),
  });
  if (!item || item.canonicalJobId !== event.canonicalJobId) return;
  const refresh = await db.query.caseRefreshes.findFirst({
    where: eq(caseRefreshes.id, item.refreshId),
  });
  const job = await db.query.llmJobs.findFirst({
    where: and(
      eq(llmJobs.id, event.canonicalJobId),
      eq(llmJobs.refreshItemId, item.id),
    ),
  });
  if (!refresh || !job) return;
  if (TERMINAL_ITEM_STATUSES.includes(item.status as RefreshItemStatus)) return;
  if (event.state === "completed" && job.status !== "completed") return;
  if (event.state === "failed" && job.status !== "failed") return;
  if (event.state === "canceled" && job.status !== "canceled") return;
  if (event.state === "retrying" && job.status !== "queued") return;
  if (event.state === "running" && job.status !== "processing") return;
  if (event.state === "queued" && job.status !== "queued") return;
  if (
    ["running", "queued", "retrying"].includes(event.state) &&
    event.occurredAt < job.updatedAt.getTime()
  )
    return;
  const targetStatus: RefreshItemStatus =
    event.state === "running"
      ? "running"
      : event.state === "queued"
        ? "queued"
        : event.state;
  if (
    (event.state !== "retrying" &&
      (STATE_RANK[item.status] ?? 0) > (STATE_RANK[targetStatus] ?? 0)) ||
    (TERMINAL_ITEM_STATUSES.includes(item.status as RefreshItemStatus) &&
      item.status !== targetStatus)
  ) {
    return;
  }

  const now = new Date(event.occurredAt);
  let publication: Awaited<ReturnType<typeof publishArtifact>> | undefined;
  if (targetStatus === "completed") {
    const resultArtifactId = job.resultRef ?? event.resultArtifactId ?? null;
    try {
      publication = await publishArtifact(db, {
        item,
        workType: asWorkType(item.workType),
        refresh,
        job,
        resultArtifactId,
        occurredAt: now,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "case_refresh_projection_retry"
      )
        throw error;
      if (
        error instanceof Error &&
        error.message === "case_refresh_pdf_pending" &&
        Date.now() - (job.completedAt ?? job.updatedAt).getTime() <
          24 * 60 * 60 * 1000
      ) {
        const [pending] = await db
          .update(caseRefreshItems)
          .set({
            status: "retrying",
            failureCode: "pdf_pending",
            failurePhase: "artifact_validation",
            failureRetryable: true,
            revision: sql`${caseRefreshItems.revision} + 1`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(caseRefreshItems.id, item.id),
              eq(caseRefreshItems.revision, item.revision),
            ),
          )
          .returning({ revision: caseRefreshItems.revision });
        if (pending)
          await releaseAdmission(db, item.id, new Date(), {
            itemRevision: pending.revision,
          });
        return;
      }
      const failure = await getWorkloadDefinition(
        asWorkType(item.workType),
      ).mapFailure({
        error,
        phase: "artifact_validation",
        attempt: job.attempt,
        retryable: true,
      });
      const [invalid] = await db
        .update(caseRefreshItems)
        .set({
          status: item.retryGeneration >= 3 ? "failed" : "retrying",
          completedAt: item.retryGeneration >= 3 ? new Date() : null,
          ...(item.retryGeneration >= 3
            ? {}
            : {
                canonicalJobId: null,
                retryGeneration: sql`${caseRefreshItems.retryGeneration} + 1`,
              }),
          failureCategory: failure.category,
          failureCode: failure.code,
          failurePhase: failure.phase,
          failureRetryable: failure.retryable,
          diagnosticFingerprint: failure.diagnosticFingerprint,
          revision: sql`${caseRefreshItems.revision} + 1`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(caseRefreshItems.id, item.id),
            eq(caseRefreshItems.revision, item.revision),
          ),
        )
        .returning({ revision: caseRefreshItems.revision });
      if (!invalid) return;
      await releaseAdmission(db, item.id, new Date(), {
        itemRevision: invalid.revision,
      });
      await reconcileDependencies(db, refresh.id, new Date());
      await reconcileTerminalProjections(db, refresh.id);
      await updateParentState(db, refresh.id, new Date());
      return;
    }
  }

  const [updated] = await db
    .update(caseRefreshItems)
    .set({
      status: targetStatus,
      resultArtifactId:
        targetStatus === "completed"
          ? (job.resultRef ??
            event.resultArtifactId ??
            (
              await getWorkloadDefinition(
                asWorkType(item.workType),
              ).resolveResult(db, job.id)
            ).resultArtifactId)
          : item.resultArtifactId,
      resultArtifactKind:
        targetStatus === "completed"
          ? getWorkloadDefinition(asWorkType(item.workType)).ownerTable
          : item.resultArtifactKind,
      terminalReason:
        targetStatus === "completed"
          ? publication === "promoted"
            ? "validated"
            : "validated_historical"
          : targetStatus === "failed"
            ? "generation_failed"
            : item.terminalReason,
      failureCode:
        targetStatus === "failed" ? (event.failureCode ?? "job_failed") : null,
      failureCategory: targetStatus === "failed" ? "provider" : null,
      failurePhase: targetStatus === "failed" ? job.phase : null,
      failureRetryable: targetStatus === "failed" ? false : null,
      startedAt: targetStatus === "running" ? now : item.startedAt,
      completedAt: TERMINAL_ITEM_STATUSES.includes(targetStatus) ? now : null,
      revision: sql`${caseRefreshItems.revision} + 1`,
      updatedAt: now,
    })
    .where(
      and(
        eq(caseRefreshItems.id, item.id),
        eq(caseRefreshItems.revision, item.revision),
        inArray(caseRefreshItems.status, [
          "planned",
          "admitted",
          "queued",
          "running",
          "retrying",
        ]),
      ),
    )
    .returning();
  if (!updated) return;
  await appendAcceptedEvent(db, {
    eventId: event.eventId,
    refreshId: refresh.id,
    refreshItemId: item.id,
    eventType: "canonical_job_transition",
    fromState: item.status,
    toState: targetStatus,
    revision: updated.revision,
    failureCode: event.failureCode,
    occurredAt: event.occurredAt,
  });
  if (TERMINAL_ITEM_STATUSES.includes(targetStatus)) {
    await releaseAdmission(db, item.id, now, {
      itemRevision: updated.revision,
    });
    if (await reconcileDependencies(db, refresh.id, now)) {
      await admitReadyCaseRefreshItems(env, refresh.id);
      return;
    }
  }
  await reconcileTerminalProjections(db, refresh.id);
  await updateParentState(db, refresh.id, new Date());
}

export async function processCaseRefreshMessage(
  env: Env,
  message: CaseRefreshQueueMessage,
): Promise<void> {
  const db = getWorkerDb(env);
  switch (message.type) {
    case "canonical_job_transition":
      await handleCanonicalTransition(env, db, message);
      return;
    case "refresh_requested":
      await admitReadyCaseRefreshItems(env, message.refreshId);
      return;
    case "snapshot_changed":
      await handleSnapshotChanged(db, message);
      return;
    case "release_activated":
      await planReleaseRefreshes(env, message.releaseSetId);
      return;
    case "history_backfill":
      return;
  }
}
