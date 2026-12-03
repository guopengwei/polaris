import { snapshotPin } from "@workers/shared/analysis-lineage";
import { getWorkerDb } from "@workers/shared/database";
import { and, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { getActiveReleaseSet } from "~/lib/case-refresh/release";
import type {
  CanonicalJobTransitionV2,
  CaseRefreshQueueMessage,
  CaseRefreshStatus,
  CaseRefreshWorkType,
  RefreshItemStatus,
} from "~/lib/case-refresh/types";
import { getWorkloadDefinition } from "~/lib/case-refresh/workloads";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  analysisArtifactProvenance,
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
  requestCaseRefresh,
  resumeCaseRefreshPlanning,
} from "~/lib/services/case-refresh.server";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";
import { refundPaymentRecord } from "~/lib/services/payment-gate.server";
import {
  claimAdmission,
  createReviewTask,
  releaseAdmission,
} from "./admission";
import { appendAcceptedEvent } from "./events";
import {
  hasConfirmedGuidelineForRefresh,
  resumeGuidelineSelectionReviews,
} from "./guideline-selection";

import { reconcileTerminalProjections, recoverAdmittedItems } from "./recovery";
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
  if (!refresh || refresh.initializedRevision !== refresh.planningRevision)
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
        where: item.canonicalJobId
          ? eq(llmJobs.id, item.canonicalJobId)
          : and(
              eq(llmJobs.refreshItemId, item.id),
              eq(
                llmJobs.idempotencyKey,
                item.retryGeneration > 1
                  ? `case-refresh-item:${item.id}:generation:${item.retryGeneration}`
                  : `case-refresh-item:${item.id}`,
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
      const admitted = await claimAdmission({
        env,
        db,
        refreshItemId: item.id,
        releaseSetId: refresh.releaseSetId,
        worker: definition.worker,
        weight: item.admissionWeight,
        now,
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
            sql`EXISTS (SELECT 1 FROM case_refreshes r WHERE r.id=${refresh.id} AND r.planning_revision=r.initialized_revision)`,
          ),
        )
        .returning({ id: caseRefreshItems.id });
      // The reservation belongs to the item. A losing scheduler must never
      // release capacity already being used by the winning scheduler.
      if (!claimedItem) return;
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
          if (dispatched.status === "not_applicable" && item.paymentRecordId) {
            await refundPaymentRecord(
              item.paymentRecordId,
              "case_refresh_not_applicable",
            );
          }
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
            .returning({ id: caseRefreshItems.id });
          if (!transitioned) return;
          if (dispatched.status === "review_required") {
            await createReviewTask(db, {
              item,
              refresh,
              reason: dispatched.reason,
              now,
            });
          }
          await releaseAdmission(db, item.id, now);
          result.terminal += 1;
        }
      } catch (error) {
        const failure = await definition.mapFailure({
          error,
          phase: "dispatch",
          attempt: item.retryGeneration,
          retryable: true,
        });
        await db
          .update(caseRefreshItems)
          .set({
            status: item.retryGeneration >= 3 ? "failed" : "retrying",
            completedAt: item.retryGeneration >= 3 ? now : null,
            retryGeneration: sql`${caseRefreshItems.retryGeneration} + 1`,
            failureCategory: failure.category,
            failureCode: failure.code,
            failurePhase: failure.phase,
            failureRetryable: failure.retryable,
            diagnosticFingerprint: failure.diagnosticFingerprint,
            revision: sql`${caseRefreshItems.revision} + 1`,
            updatedAt: now,
          })
          .where(dispatchGuard);
      }
    }),
  );
  for (const admission of admissions) {
    if (admission.status === "rejected") throw admission.reason;
  }
  if (result.terminal) await reconcileDependencies(db, refresh.id, new Date());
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

async function publishArtifact(
  db: WorkerDb,
  input: {
    item: typeof caseRefreshItems.$inferSelect;
    refresh: typeof caseRefreshes.$inferSelect;
    job: typeof llmJobs.$inferSelect;
    resultArtifactId: string | null;
    occurredAt: Date;
  },
): Promise<void> {
  const workType = asWorkType(input.item.workType);
  const definition = getWorkloadDefinition(workType);
  const resolved = await definition.resolveResult(db, input.job.id);
  const resultArtifactId =
    input.resultArtifactId ?? input.job.resultRef ?? resolved.resultArtifactId;
  const pdfKey =
    resolved.pdfKey && resolved.pdfKey !== "failed"
      ? resolved.pdfKey
      : input.job.pdfKey;
  const contract = await db.query.releaseContracts.findFirst({
    where: and(
      eq(releaseContracts.releaseSetId, input.refresh.releaseSetId),
      eq(releaseContracts.reportFamily, workType),
    ),
  });
  if (!contract) throw new Error("case_refresh_release_contract_missing");
  if (
    input.job.releaseSetId !== input.refresh.releaseSetId ||
    input.job.policyVersion !== contract.policyVersion ||
    input.job.promptVersion !== contract.promptVersion ||
    input.job.schemaVersion !== contract.schemaVersion ||
    !definition.validateResult({
      resultArtifactId,
      pdfKey: pdfKey ?? (definition.requiresPdf ? "pending" : null),
    })
  ) {
    throw new Error("case_refresh_artifact_validation_failed");
  }
  if (!resultArtifactId) {
    throw new Error("case_refresh_result_artifact_missing");
  }
  if (definition.requiresPdf && (!pdfKey || pdfKey === "failed"))
    throw new Error("case_refresh_pdf_pending");
  if (input.job.resultRef !== resultArtifactId || input.job.pdfKey !== pdfKey) {
    await db
      .update(llmJobs)
      .set({ resultRef: resultArtifactId, pdfKey, updatedAt: input.occurredAt })
      .where(eq(llmJobs.id, input.job.id));
  }

  const previousState = await db.query.patientAnalysisState.findFirst({
    where: and(
      eq(patientAnalysisState.patientId, input.refresh.patientId),
      eq(patientAnalysisState.reportFamily, workType),
    ),
  });
  const provenanceId = crypto.randomUUID();
  await db
    .insert(analysisArtifactProvenance)
    .values({
      id: provenanceId,
      patientId: input.refresh.patientId,
      reportFamily: workType,
      artifactKind: definition.ownerTable,
      artifactId: resultArtifactId,
      snapshotId: input.refresh.snapshotId,
      releaseSetId: input.refresh.releaseSetId,
      releaseContractId: contract.id,
      model: contract.model,
      promptVersion: contract.promptVersion,
      schemaVersion: contract.schemaVersion,
      policyVersion: contract.policyVersion,
      refreshItemId: input.item.id,
      supersedesProvenanceId: previousState?.artifactProvenanceId ?? null,
      resultValidatedAt: input.occurredAt,
      pdfValidatedAt: definition.requiresPdf ? input.occurredAt : null,
      generatedAt: input.job.completedAt ?? input.occurredAt,
      createdAt: input.occurredAt,
    })
    .onConflictDoNothing();
  const provenance = await db.query.analysisArtifactProvenance.findFirst({
    where: and(
      eq(analysisArtifactProvenance.artifactKind, definition.ownerTable),
      eq(analysisArtifactProvenance.artifactId, resultArtifactId),
    ),
  });
  if (!provenance)
    throw new Error("case_refresh_provenance_persistence_failed");

  const [latestSnapshot, activeRelease] = await Promise.all([
    getLatestPatientSnapshot(db, input.refresh.patientId),
    getActiveReleaseSet(db),
  ]);
  const current =
    latestSnapshot?.id === input.refresh.snapshotId &&
    activeRelease?.release.id === input.refresh.releaseSetId;
  await db
    .update(patientAnalysisState)
    .set({
      currentness: current ? "current" : "stale",
      artifactProvenanceId: provenance.id,
      artifactId: resultArtifactId,
      refreshId: input.refresh.id,
      refreshItemId: input.item.id,
      snapshotId: input.refresh.snapshotId,
      releaseSetId: input.refresh.releaseSetId,
      reasonCode: current ? null : "superseded_during_refresh",
      generatedAt: input.job.completedAt ?? input.occurredAt,
      revision: sql`${patientAnalysisState.revision} + 1`,
      updatedAt: input.occurredAt,
    })
    .where(
      and(
        eq(patientAnalysisState.patientId, input.refresh.patientId),
        eq(patientAnalysisState.reportFamily, workType),
        eq(patientAnalysisState.revision, previousState?.revision ?? 0),
        eq(patientAnalysisState.refreshItemId, input.item.id),
        sql`EXISTS (SELECT 1 FROM release_sets r WHERE r.id=${input.refresh.releaseSetId} AND r.runtime_mode='case_refresh' AND (r.id=(SELECT active_release_set_id FROM release_activations WHERE id='global') OR (NOT EXISTS (SELECT 1 FROM release_activations WHERE id='global') AND r.status='active')))`,
        sql`${input.refresh.snapshotId} = COALESCE((SELECT snapshot_id FROM patient_snapshot_heads WHERE patient_id=${input.refresh.patientId}), (SELECT id FROM patient_context_snapshots WHERE patient_id=${input.refresh.patientId} ORDER BY generated_at DESC,created_at DESC,rowid DESC LIMIT 1))`,
        sql`EXISTS (SELECT 1 FROM case_refresh_items i WHERE i.id=${input.item.id} AND i.revision=${input.item.revision} AND i.status IN ('planned','admitted','queued','running','retrying'))`,
      ),
    );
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
  if (targetStatus === "completed") {
    const resultArtifactId = event.resultArtifactId ?? job.resultRef;
    try {
      await publishArtifact(db, {
        item,
        refresh,
        job,
        resultArtifactId,
        occurredAt: now,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "case_refresh_pdf_pending" &&
        Date.now() - (job.completedAt ?? job.updatedAt).getTime() <
          24 * 60 * 60 * 1000
      ) {
        await db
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
          );
        await releaseAdmission(db, item.id, new Date());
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
      await db
        .update(caseRefreshItems)
        .set({
          status: item.retryGeneration >= 3 ? "failed" : "retrying",
          completedAt: item.retryGeneration >= 3 ? new Date() : null,
          retryGeneration: sql`${caseRefreshItems.retryGeneration} + 1`,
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
        );
      await releaseAdmission(db, item.id, new Date());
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
          ? (event.resultArtifactId ??
            job.resultRef ??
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
          ? "validated"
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
    await releaseAdmission(db, item.id, now);
    if (await reconcileDependencies(db, refresh.id, now)) {
      await admitReadyCaseRefreshItems(env, refresh.id);
      return;
    }
  }
  await reconcileTerminalProjections(db, refresh.id);
  await updateParentState(db, refresh.id, new Date());
}

export async function planReleaseRefreshes(
  env: Env,
  releaseSetId: string,
  limit = 50,
): Promise<number> {
  const db = getWorkerDb(env);
  const patients = await db
    .select({ patientId: patientAnalysisState.patientId })
    .from(patientAnalysisState)
    .where(
      and(
        eq(patientAnalysisState.currentness, "stale"),
        eq(patientAnalysisState.reasonCode, "release_contract_changed"),
        inArray(patientAnalysisState.reportFamily, [
          "guideline_recommendation",
          "guideline_analysis",
          "second_opinion",
          "trial_candidate_assessment",
          "molecular_tumor_board",
        ]),
        sql`${patientAnalysisState.artifactId} IS NOT NULL`,
      ),
    )
    .groupBy(patientAnalysisState.patientId)
    .limit(limit);
  for (const { patientId } of patients) {
    await requestCaseRefresh({
      patientId,
      trigger: "release_change",
      actorId: null,
      billingOwnerId: patientId,
      releaseSetId,
      idempotencyKey: `release-change:${releaseSetId}:${patientId}`,
      reasonCode: "release_contract_changed",
    });
  }
  return patients.length;
}

export async function reconcileSnapshotDrift(
  env: Env,
  limit = 50,
): Promise<number> {
  const db = getWorkerDb(env);
  const rows = await env.DB.prepare(
    `SELECT state.patient_id AS patientId,
            state.snapshot_id AS previousSnapshotId,
            latest.id AS currentSnapshotId
     FROM patient_analysis_state state
     INNER JOIN patient_context_snapshots latest
       ON latest.id = COALESCE((SELECT snapshot_id FROM patient_snapshot_heads WHERE patient_id = state.patient_id), (
         SELECT candidate.id
         FROM patient_context_snapshots candidate
         WHERE candidate.patient_id = state.patient_id
         ORDER BY candidate.generated_at DESC, candidate.created_at DESC, candidate.rowid DESC
         LIMIT 1
       ))
     WHERE (state.artifact_id IS NOT NULL OR state.currentness = 'refreshing' OR state.reason_code = 'patient_snapshot_changed')
       AND (state.snapshot_id IS NULL OR state.snapshot_id != latest.id)
       AND state.currentness IN ('current', 'stale', 'refreshing')
       AND state.report_family IN ('guideline_recommendation', 'guideline_analysis', 'second_opinion', 'trial_candidate_assessment', 'molecular_tumor_board')
     GROUP BY state.patient_id
     LIMIT ?`,
  )
    .bind(limit)
    .all<{
      patientId: string;
      previousSnapshotId: string | null;
      currentSnapshotId: string;
    }>();
  for (const row of rows.results) {
    const eventId = await sha256Hex(
      `snapshot-drift:${row.patientId}:${row.currentSnapshotId}`,
    );
    await handleSnapshotChanged(db, {
      version: 1,
      type: "snapshot_changed",
      eventId,
      patientId: row.patientId,
      previousSnapshotId: row.previousSnapshotId,
      currentSnapshotId: row.currentSnapshotId,
      changedInsightIds: [],
      occurredAt: Date.now(),
    });
  }
  return rows.results.length;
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
