import { requireSnapshotLineage } from "@workers/shared/analysis-lineage";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import {
  getActiveReleaseSet,
  selectedResultReleaseIds,
} from "~/lib/case-refresh/release";
import {
  CASE_REFRESH_WORK_TYPES,
  type CaseRefreshItemView,
  type CaseRefreshReceipt,
  type CaseRefreshStatus,
  type CaseRefreshView,
  type CaseRefreshWorkType,
  type PatientAnalysisFamilyState,
  type PatientAnalysisState,
  type RefreshItemStatus,
  type RequestCaseRefreshCommand,
} from "~/lib/case-refresh/types";
import { isAdminRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  caseRefreshDependencies,
  caseRefreshes,
  caseRefreshItems,
  patientAnalysisState,
  patientContextSnapshots,
  releaseContracts,
  user,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";
import {
  addDependencyClosure,
  appendPlanningRequest,
  isCaseRefreshWorkType,
  type PlanningCommand,
  type PlanningRequest,
  requiresCaseRefreshLineage,
  resumeCaseRefreshPlanning,
} from "./case-refresh-planning.server";

export {
  getCaseRefreshFamilyRequest,
  resumeCaseRefreshPlanning,
} from "./case-refresh-planning.server";

import { resolvePatientWorkspaceAccessForActor } from "./patient-workspace-access.server";

function toIso(value: Date | null): string | null {
  return value?.toISOString() ?? null;
}

async function requireRequestAuthorization(
  command: RequestCaseRefreshCommand,
): Promise<void> {
  if (command.actorId === null) {
    if (
      command.trigger === "document_change" ||
      command.trigger === "release_change"
    ) {
      return;
    }
    throw new Response(null, { status: 403 });
  }

  const actor = await db.query.user.findFirst({
    columns: { role: true },
    where: eq(user.id, command.actorId),
  });
  if (!actor) throw new Response(null, { status: 404 });

  if (
    command.trigger === "operator" ||
    command.trigger === "clinical_rework" ||
    command.trigger === "release_change"
  ) {
    if (!isAdminRole(actor.role)) throw new Response(null, { status: 403 });
    return;
  }

  const access = await resolvePatientWorkspaceAccessForActor(
    command.actorId,
    command.patientId,
  );
  if (!access.capabilities["analysis.standard.run"]) {
    throw new Response(null, {
      status: access.effectiveAccess === "none" ? 404 : 403,
    });
  }
  if (access.billingOwner.userId !== command.billingOwnerId) {
    throw new Error("case_refresh_billing_owner_mismatch");
  }
}

async function resolveSnapshot(command: RequestCaseRefreshCommand) {
  if (command.snapshotId) {
    const snapshot = await db.query.patientContextSnapshots.findFirst({
      where: and(
        eq(patientContextSnapshots.id, command.snapshotId),
        eq(patientContextSnapshots.patientId, command.patientId),
      ),
    });
    if (!snapshot) throw new Error("case_refresh_snapshot_not_found");
    return snapshot;
  }

  const snapshot = await getLatestPatientSnapshot(db, command.patientId);
  if (!snapshot) throw new Error("case_refresh_snapshot_not_found");
  return snapshot;
}

async function resolveRelease(command: RequestCaseRefreshCommand) {
  const active = await getActiveReleaseSet(db);
  const release =
    active &&
    (!command.releaseSetId || command.releaseSetId === active.release.id)
      ? active.release
      : null;
  if (!release) throw new Error("case_refresh_active_release_missing");
  if (
    command.trigger === "release_change" &&
    active?.scope === "future_runs_only"
  )
    throw new Error("case_refresh_release_backfill_disabled");

  const activationRevision = active?.activation?.revision ?? 0;
  if (
    command.activationRevision !== undefined &&
    command.activationRevision !== activationRevision
  )
    throw new Error("case_refresh_activation_changed");
  const contracts = await db
    .select()
    .from(releaseContracts)
    .where(eq(releaseContracts.releaseSetId, release.id));
  const byFamily = new Map(
    contracts.map((contract) => [contract.reportFamily, contract]),
  );
  for (const family of CASE_REFRESH_WORK_TYPES) {
    if (!byFamily.has(family)) {
      throw new Error(`case_refresh_release_contract_missing:${family}`);
    }
  }
  const policyVersions = new Set(
    contracts.map((contract) => contract.policyVersion),
  );
  if (policyVersions.size !== 1) {
    throw new Error("case_refresh_release_policy_inconsistent");
  }
  const policyVersion = contracts[0]?.policyVersion;
  if (!policyVersion) throw new Error("case_refresh_release_contract_missing");
  return { release, policyVersion, activationRevision };
}

async function resolveRequestedFamilies(
  command: RequestCaseRefreshCommand,
): Promise<CaseRefreshWorkType[]> {
  if (command.requestedFamilies && command.trigger !== "release_change") {
    return addDependencyClosure(new Set(command.requestedFamilies));
  }
  if (
    command.trigger !== "document_change" &&
    command.trigger !== "release_change"
  ) {
    return [...CASE_REFRESH_WORK_TYPES];
  }

  const previous = await db
    .select({
      reportFamily: patientAnalysisState.reportFamily,
      currentness: patientAnalysisState.currentness,
      artifactId: patientAnalysisState.artifactId,
      reasonCode: patientAnalysisState.reasonCode,
    })
    .from(patientAnalysisState)
    .where(eq(patientAnalysisState.patientId, command.patientId));
  // Resolve each eligible root separately. Closing the union first would
  // silently re-add an excluded prerequisite (e.g. recommendation → analysis).
  const exclusions = new Set(
    previous
      .filter((s) => s.currentness === "excluded")
      .map((s) => s.reportFamily),
  );
  const roots = new Set<CaseRefreshWorkType>();
  for (const state of previous) {
    const family = state.reportFamily;
    if (
      !isCaseRefreshWorkType(family) ||
      (!state.artifactId &&
        !(
          command.trigger === "release_change" &&
          state.currentness === "stale" &&
          state.reasonCode === "release_contract_changed"
        )) ||
      state.currentness === "failed"
    )
      continue;
    if (
      command.trigger === "release_change" &&
      (state.currentness !== "stale" ||
        state.reasonCode !== "release_contract_changed" ||
        (command.requestedFamilies &&
          !command.requestedFamilies.includes(family)))
    )
      continue;
    const closure = addDependencyClosure(new Set([family]));
    if (!closure.some((f) => exclusions.has(f))) roots.add(family);
  }
  return addDependencyClosure(roots);
}

function receiptFromRow(
  row: typeof caseRefreshes.$inferSelect,
  itemCount: number,
): CaseRefreshReceipt {
  return {
    refreshId: row.id,
    patientId: row.patientId,
    snapshotId: row.snapshotId,
    releaseSetId: row.releaseSetId,
    status: row.status as CaseRefreshStatus,
    revision: row.revision,
    itemCount,
  };
}

async function readReceipt(refreshId: string): Promise<CaseRefreshReceipt> {
  const refresh = await db.query.caseRefreshes.findFirst({
    where: eq(caseRefreshes.id, refreshId),
  });
  if (!refresh) throw new Error("case_refresh_not_found");
  if (refresh.initializedRevision !== refresh.planningRevision) {
    if (!(await resumeCaseRefreshPlanning(refreshId)))
      throw new Error("case_refresh_planning_command_missing");
    return readReceipt(refreshId);
  }
  const items = await db
    .select({ id: caseRefreshItems.id })
    .from(caseRefreshItems)
    .where(
      and(
        eq(caseRefreshItems.refreshId, refreshId),
        sql`${caseRefreshItems.planningRevision} <= ${refresh.initializedRevision}`,
      ),
    );
  return receiptFromRow(refresh, items.length);
}

async function enqueueRefresh(
  refreshId: string,
  wakePending = false,
): Promise<void> {
  const env = getRuntimeEnv();
  const queue = env.CASE_REFRESH_QUEUE;
  if (!queue) return;
  const refresh = await db.query.caseRefreshes.findFirst({
    where: eq(caseRefreshes.id, refreshId),
  });
  if (
    !refresh ||
    refresh.initializedRevision !== refresh.planningRevision ||
    ["completed", "canceled", "failed", "excluded"].includes(refresh.status) ||
    (refresh.queueEnqueuedAt && !wakePending)
  )
    return;
  if (refresh.queueEnqueuedAt) {
    if (refresh.reasonCode === "operator_paused") return;
    const pending = await db.query.caseRefreshItems.findFirst({
      columns: { id: true },
      where: and(
        eq(caseRefreshItems.refreshId, refresh.id),
        inArray(caseRefreshItems.status, ["planned", "retrying"]),
      ),
    });
    if (!pending) return;
  }

  const now = new Date();
  const eventId = crypto.randomUUID();
  await db
    .update(caseRefreshes)
    .set({
      dispatchPendingAt: now,
      dispatchAttempts: sql`${caseRefreshes.dispatchAttempts} + 1`,
      lastDispatchError: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(caseRefreshes.id, refresh.id),
        eq(caseRefreshes.dispatchGeneration, refresh.dispatchGeneration),
        eq(caseRefreshes.revision, refresh.revision),
      ),
    );
  try {
    await queue.send({
      version: 1,
      type: "refresh_requested",
      eventId,
      refreshId,
      occurredAt: now.getTime(),
    });
    await db
      .update(caseRefreshes)
      .set({
        queueEnqueuedAt: now,
        dispatchPendingAt: null,
        lastDispatchError: null,
        updatedAt: now,
      })
      .where(
        and(
          eq(caseRefreshes.id, refresh.id),
          eq(caseRefreshes.dispatchGeneration, refresh.dispatchGeneration),
        ),
      );
  } catch {
    await db
      .update(caseRefreshes)
      .set({ lastDispatchError: "queue_send_failed", updatedAt: now })
      .where(eq(caseRefreshes.id, refresh.id));
  }
}

/** All standard analysis requests retain their complete initialization command. */
export async function requestCaseRefresh(
  command: RequestCaseRefreshCommand,
): Promise<CaseRefreshReceipt> {
  if (!command.idempotencyKey.trim())
    throw new Error("case_refresh_idempotency_key_required");
  await requireRequestAuthorization(command);
  const scopedIdempotencyKey = `${command.patientId}:${command.idempotencyKey}`;
  const existing = await db.query.caseRefreshes.findFirst({
    where: or(
      eq(caseRefreshes.idempotencyKey, scopedIdempotencyKey),
      sql`EXISTS (SELECT 1 FROM json_each(${caseRefreshes.planningCommand}, '$.requests') r WHERE json_extract(r.value, '$.key')=${scopedIdempotencyKey})`,
    ),
  });
  if (
    existing?.planningCommand ||
    (existing && existing.initializedRevision === existing.planningRevision)
  ) {
    await resumeCaseRefreshPlanning(existing.id);
    await enqueueRefresh(existing.id);
    return readReceipt(existing.id);
  }
  if (existing && !existing.planningCommand && !command.requestedFamilies)
    throw new Error("case_refresh_original_planning_command_required");
  const [snapshot, release, families, actor] = await Promise.all([
    existing
      ? db.query.patientContextSnapshots.findFirst({
          where: eq(patientContextSnapshots.id, existing.snapshotId),
        })
      : resolveSnapshot(command),
    existing
      ? Promise.resolve({
          release: { id: existing.releaseSetId },
          policyVersion: existing.policyVersion,
          activationRevision: existing.activationRevision,
        })
      : resolveRelease(command),
    resolveRequestedFamilies(command),
    db.query.user.findFirst({
      columns: { role: true, preferredLanguage: true },
      where: eq(user.id, command.actorId ?? command.patientId),
    }),
  ]);
  if (!snapshot) throw new Error("case_refresh_snapshot_not_found");
  const language = isLanguageCode(actor?.preferredLanguage)
    ? actor.preferredLanguage
    : DEFAULT_LANGUAGE;
  const request: PlanningRequest = {
    key: scopedIdempotencyKey,
    command: {
      ...command,
      analysisLineage:
        !existing && families.some(requiresCaseRefreshLineage)
          ? requireSnapshotLineage(command.patientId, snapshot)
          : undefined,
      snapshotId: snapshot.id,
      releaseSetId: release.release.id,
      requestedFamilies: families,
    },
    families,
    actorRole: command.actorId ? (actor?.role ?? null) : null,
  };
  const activeRefresh =
    existing ??
    (await db.query.caseRefreshes.findFirst({
      where: and(
        eq(caseRefreshes.patientId, command.patientId),
        eq(caseRefreshes.snapshotId, snapshot.id),
        eq(caseRefreshes.releaseSetId, release.release.id),
        eq(caseRefreshes.activationRevision, release.activationRevision),
        inArray(caseRefreshes.status, [
          "planned",
          "waiting_for_review",
          "queued",
          "running",
        ]),
      ),
      orderBy: [desc(caseRefreshes.createdAt)],
    }));
  let canonicalId = activeRefresh?.id;
  if (!canonicalId) {
    const now = new Date();
    await db
      .insert(caseRefreshes)
      .values({
        id: crypto.randomUUID(),
        patientId: command.patientId,
        trigger: command.trigger,
        actorKind: command.actorId ? "user" : "system",
        actorId: command.actorId,
        billingOwnerId: command.billingOwnerId,
        snapshotId: snapshot.id,
        releaseSetId: release.release.id,
        policyVersion: release.policyVersion,
        activationRevision: release.activationRevision,
        status: "planned",
        idempotencyKey: scopedIdempotencyKey,
        reasonCode: command.reasonCode ?? null,
        planningCommand: JSON.stringify({
          version: 1,
          requests: [request],
        } satisfies PlanningCommand),
        language,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();
    const canonical = await db.query.caseRefreshes.findFirst({
      where: or(
        eq(caseRefreshes.idempotencyKey, scopedIdempotencyKey),
        and(
          eq(caseRefreshes.patientId, command.patientId),
          eq(caseRefreshes.snapshotId, snapshot.id),
          eq(caseRefreshes.releaseSetId, release.release.id),
          eq(caseRefreshes.activationRevision, release.activationRevision),
          inArray(caseRefreshes.status, [
            "planned",
            "waiting_for_review",
            "queued",
            "running",
          ]),
        ),
      ),
    });
    if (!canonical) throw new Error("case_refresh_persistence_failed");
    canonicalId = canonical.id;
  }
  try {
    await appendPlanningRequest(canonicalId, request);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "case_refresh_retry_planning_selection"
    )
      return requestCaseRefresh(command);
    throw error;
  }
  await resumeCaseRefreshPlanning(canonicalId);
  await enqueueRefresh(
    canonicalId,
    command.trigger === "user_request" || command.trigger === "operator",
  );
  return readReceipt(canonicalId);
}

function toItemView(
  row: typeof caseRefreshItems.$inferSelect,
): CaseRefreshItemView {
  return {
    id: row.id,
    sequence: row.sequence,
    workType: row.workType as CaseRefreshWorkType,
    status: row.status as RefreshItemStatus,
    canonicalJobId: row.canonicalJobId,
    resultArtifactId: row.resultArtifactId,
    terminalReason: row.terminalReason,
    failure:
      row.failureCategory &&
      row.failureCode &&
      row.failurePhase &&
      row.diagnosticFingerprint
        ? {
            category: row.failureCategory as NonNullable<
              CaseRefreshItemView["failure"]
            >["category"],
            code: row.failureCode,
            phase: row.failurePhase,
            retryable: row.failureRetryable ?? false,
            attempt: row.retryGeneration,
            diagnosticFingerprint: row.diagnosticFingerprint,
          }
        : null,
    revision: row.revision,
  };
}

export async function getCaseRefresh(
  refreshId: string,
): Promise<CaseRefreshView> {
  const refresh = await db.query.caseRefreshes.findFirst({
    where: eq(caseRefreshes.id, refreshId),
  });
  if (!refresh) throw new Response(null, { status: 404 });
  const [items, dependencies] = await Promise.all([
    db
      .select()
      .from(caseRefreshItems)
      .where(eq(caseRefreshItems.refreshId, refresh.id))
      .orderBy(asc(caseRefreshItems.sequence)),
    db
      .select({
        itemId: caseRefreshDependencies.itemId,
        prerequisiteItemId: caseRefreshDependencies.prerequisiteItemId,
      })
      .from(caseRefreshDependencies)
      .where(eq(caseRefreshDependencies.refreshId, refresh.id)),
  ]);
  return {
    ...receiptFromRow(refresh, items.length),
    trigger: refresh.trigger,
    actorId: refresh.actorId,
    billingOwnerId: refresh.billingOwnerId,
    policyVersion: refresh.policyVersion,
    reasonCode: refresh.reasonCode,
    items: items.map(toItemView),
    dependencies,
    createdAt: refresh.createdAt.toISOString(),
    updatedAt: refresh.updatedAt.toISOString(),
  };
}

function toFamilyState(
  row: typeof patientAnalysisState.$inferSelect,
): PatientAnalysisFamilyState {
  return {
    reportFamily: row.reportFamily,
    currentness: row.currentness,
    artifactId: row.artifactId,
    refreshId: row.refreshId,
    refreshItemId: row.refreshItemId,
    snapshotId: row.snapshotId,
    releaseSetId: row.releaseSetId,
    reasonCode: row.reasonCode,
    generatedAt: toIso(row.generatedAt),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getPatientAnalysisState(
  patientId: string,
): Promise<PatientAnalysisState> {
  const [snapshot, activeRelease, families] = await Promise.all([
    getLatestPatientSnapshot(db, patientId),
    getActiveReleaseSet(db),
    db
      .select({
        family: patientAnalysisState,
        releaseAccepted: inArray(
          patientAnalysisState.releaseSetId,
          selectedResultReleaseIds(db),
        ).mapWith(Boolean),
      })
      .from(patientAnalysisState)
      .where(eq(patientAnalysisState.patientId, patientId))
      .orderBy(asc(patientAnalysisState.reportFamily)),
  ]);
  return {
    patientId,
    currentSnapshotId: snapshot?.id ?? null,
    activeReleaseSetId: activeRelease?.release.id ?? null,
    families: families.map(({ family, releaseAccepted }) => {
      const view = toFamilyState(family);
      if (
        view.currentness === "current" &&
        (view.snapshotId !== (snapshot?.id ?? null) ||
          (view.releaseSetId === null
            ? Boolean(activeRelease)
            : !releaseAccepted))
      ) {
        return {
          ...view,
          currentness: "stale" as const,
          reasonCode:
            view.snapshotId !== (snapshot?.id ?? null)
              ? "patient_snapshot_changed"
              : "release_contract_changed",
        };
      }
      return view;
    }),
  };
}
