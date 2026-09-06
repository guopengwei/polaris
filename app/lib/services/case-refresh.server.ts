import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { getActiveReleaseSet } from "~/lib/case-refresh/release";
import {
  CASE_REFRESH_WORK_TYPES,
  type CaseRefreshItemView,
  type CaseRefreshReceipt,
  type CaseRefreshStatus,
  type CaseRefreshView,
  type CaseRefreshWorkType,
  type ClinicalReviewReceipt,
  type PatientAnalysisFamilyState,
  type PatientAnalysisState,
  type RefreshItemStatus,
  type RequestCaseRefreshCommand,
  type ResolveClinicalReviewCommand,
} from "~/lib/case-refresh/types";
import { isAdminRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  caseRefreshDependencies,
  caseRefreshEvents,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewEvents,
  clinicalReviewTasks,
  jobPaymentRecords,
  patientAnalysisState,
  patientContextSnapshots,
  releaseContracts,
  user,
} from "~/lib/database/schema";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { resolvePatientWorkspaceAccessForActor } from "./patient-workspace-access.server";
import {
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
} from "./payment-gate.server";

const FAMILY_SEQUENCE = new Map(
  CASE_REFRESH_WORK_TYPES.map((family, index) => [family, index + 1]),
);

const FAMILY_DEPENDENCIES: Readonly<
  Record<CaseRefreshWorkType, readonly CaseRefreshWorkType[]>
> = {
  guideline_recommendation: [],
  guideline_analysis: ["guideline_recommendation"],
  second_opinion: ["guideline_analysis"],
  trial_candidate_assessment: [],
  molecular_tumor_board: [],
};

const ADMISSION_WEIGHT: Readonly<Record<CaseRefreshWorkType, number>> = {
  guideline_recommendation: 1,
  guideline_analysis: 2,
  second_opinion: 3,
  trial_candidate_assessment: 5,
  molecular_tumor_board: 4,
};

const PAYMENT_SERVICE_TYPE: Readonly<
  Record<
    CaseRefreshWorkType,
    | "guideline_recommendation"
    | "guideline_analysis"
    | "second_opinion"
    | "trial_matcher"
    | "molecular_tumor_board"
  >
> = {
  guideline_recommendation: "guideline_recommendation",
  guideline_analysis: "guideline_analysis",
  second_opinion: "second_opinion",
  trial_candidate_assessment: "trial_matcher",
  molecular_tumor_board: "molecular_tumor_board",
};

function isFreeUpgradeTrigger(command: RequestCaseRefreshCommand): boolean {
  return (
    command.trigger === "document_change" ||
    command.trigger === "release_change" ||
    command.trigger === "clinical_rework"
  );
}

async function cancelRefreshForPaymentFailure(
  refreshId: string,
  now: Date,
): Promise<void> {
  const items = await db
    .select({ paymentRecordId: caseRefreshItems.paymentRecordId })
    .from(caseRefreshItems)
    .where(eq(caseRefreshItems.refreshId, refreshId));
  for (const item of items) {
    if (item.paymentRecordId) {
      await refundPaymentRecord(
        item.paymentRecordId,
        "case_refresh_payment_failed",
      );
    }
  }
  await db
    .update(caseRefreshItems)
    .set({
      status: "canceled",
      terminalReason: "payment_required",
      completedAt: now,
      updatedAt: now,
    })
    .where(eq(caseRefreshItems.refreshId, refreshId));
  await db
    .update(caseRefreshes)
    .set({
      status: "canceled",
      reasonCode: "payment_required",
      completedAt: now,
      updatedAt: now,
    })
    .where(eq(caseRefreshes.id, refreshId));
}

async function ensureCaseRefreshItemPayment(input: {
  command: RequestCaseRefreshCommand;
  refreshId: string;
  itemId: string;
  family: CaseRefreshWorkType;
  snapshotId: string;
  releaseSetId: string;
  now: Date;
}): Promise<string | null> {
  if (isFreeUpgradeTrigger(input.command)) {
    await db
      .insert(jobPaymentRecords)
      .values({
        id: crypto.randomUUID(),
        userId: input.command.billingOwnerId,
        serviceType: PAYMENT_SERVICE_TYPE[input.family],
        jobId: input.itemId,
        paymentStatus: "free_upgrade",
        creditsCharged: 0,
        metadata: JSON.stringify({
          caseRefreshId: input.refreshId,
          caseRefreshItemId: input.itemId,
          trigger: input.command.trigger,
          snapshotId: input.snapshotId,
          releaseSetId: input.releaseSetId,
        }),
        createdAt: input.now,
        updatedAt: input.now,
      })
      .onConflictDoNothing();
  } else if (input.family !== "guideline_recommendation") {
    if (!input.command.actorId) throw new Error("case_refresh_actor_missing");
    const actor = await db.query.user.findFirst({
      columns: { role: true },
      where: eq(user.id, input.command.actorId),
    });
    if (!actor) throw new Response(null, { status: 404 });
    const payment = await processJobPayment(
      input.command.billingOwnerId,
      actor.role,
      input.itemId,
      PAYMENT_SERVICE_TYPE[input.family],
    );
    if (!payment.canProceed) {
      await cancelRefreshForPaymentFailure(input.refreshId, input.now);
      throw new PaymentRequiredError(
        payment.reason,
        payment.creditBalance,
        payment.freeTrialRemaining,
      );
    }
  } else {
    return null;
  }
  const payment = await db.query.jobPaymentRecords.findFirst({
    columns: { id: true },
    where: and(
      eq(jobPaymentRecords.serviceType, PAYMENT_SERVICE_TYPE[input.family]),
      eq(jobPaymentRecords.jobId, input.itemId),
    ),
  });
  if (!payment) throw new Error("case_refresh_payment_persistence_failed");
  return payment.id;
}

function toIso(value: Date | null): string | null {
  return value?.toISOString() ?? null;
}

function isCaseRefreshWorkType(value: string): value is CaseRefreshWorkType {
  return CASE_REFRESH_WORK_TYPES.includes(value as CaseRefreshWorkType);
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

  const snapshot = await db.query.patientContextSnapshots.findFirst({
    where: eq(patientContextSnapshots.patientId, command.patientId),
    orderBy: [
      desc(patientContextSnapshots.generatedAt),
      desc(patientContextSnapshots.createdAt),
    ],
  });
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
  return { release, policyVersion };
}

function addDependencyClosure(
  requested: ReadonlySet<CaseRefreshWorkType>,
): CaseRefreshWorkType[] {
  const selected = new Set(requested);
  let changed = true;
  while (changed) {
    changed = false;
    for (const family of selected) {
      for (const dependency of FAMILY_DEPENDENCIES[family]) {
        if (!selected.has(dependency)) {
          selected.add(dependency);
          changed = true;
        }
      }
    }
  }
  return CASE_REFRESH_WORK_TYPES.filter((family) => selected.has(family));
}

function resolveConditionReview(metadataValue: string | null) {
  const metadata = parsePatientSnapshotMetadata(metadataValue);
  if (metadata?.condition) return null;
  return {
    kind:
      (metadata?.conditionCandidates?.length ?? 0) > 1
        ? ("condition_ambiguity" as const)
        : ("missing_condition_evidence" as const),
    evidenceReferences: (metadata?.conditionCandidates ?? []).map(
      ({ sourceDocumentId, sourceJobId }) => ({
        sourceDocumentId,
        sourceJobId,
      }),
    ),
  };
}

async function resolveRequestedFamilies(
  command: RequestCaseRefreshCommand,
): Promise<CaseRefreshWorkType[]> {
  if (command.requestedFamilies) {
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
      artifactId: patientAnalysisState.artifactId,
    })
    .from(patientAnalysisState)
    .where(eq(patientAnalysisState.patientId, command.patientId));
  return addDependencyClosure(
    new Set(
      previous
        .filter(
          (
            state,
          ): state is typeof state & { reportFamily: CaseRefreshWorkType } =>
            state.artifactId !== null &&
            isCaseRefreshWorkType(state.reportFamily),
        )
        .map((state) => state.reportFamily),
    ),
  );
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
  const items = await db
    .select({ id: caseRefreshItems.id })
    .from(caseRefreshItems)
    .where(eq(caseRefreshItems.refreshId, refreshId));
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
  if (!refresh || (refresh.queueEnqueuedAt && !wakePending)) return;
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

/**
 * The write entrypoint for all standard analysis bundles. Planning, billing
 * ownership, release pinning, dependencies, and recovery stay behind this
 * interface.
 */
export async function requestCaseRefresh(
  command: RequestCaseRefreshCommand,
): Promise<CaseRefreshReceipt> {
  if (!command.idempotencyKey.trim()) {
    throw new Error("case_refresh_idempotency_key_required");
  }
  await requireRequestAuthorization(command);
  const scopedIdempotencyKey = `${command.patientId}:${command.idempotencyKey}`;
  const existing = await db.query.caseRefreshes.findFirst({
    where: eq(caseRefreshes.idempotencyKey, scopedIdempotencyKey),
  });
  if (existing) {
    await enqueueRefresh(existing.id);
    return readReceipt(existing.id);
  }

  const [snapshot, release, families] = await Promise.all([
    resolveSnapshot(command),
    resolveRelease(command),
    resolveRequestedFamilies(command),
  ]);
  const activeRefresh = await db.query.caseRefreshes.findFirst({
    where: and(
      eq(caseRefreshes.patientId, command.patientId),
      eq(caseRefreshes.snapshotId, snapshot.id),
      eq(caseRefreshes.releaseSetId, release.release.id),
      inArray(caseRefreshes.status, [
        "planned",
        "waiting_for_review",
        "queued",
        "running",
      ]),
    ),
    orderBy: [desc(caseRefreshes.createdAt)],
  });
  if (activeRefresh) {
    await enqueueRefresh(
      activeRefresh.id,
      command.trigger === "user_request" || command.trigger === "operator",
    );
    return readReceipt(activeRefresh.id);
  }
  const now = new Date();
  const refreshId = crypto.randomUUID();
  const conditionReview = families.includes("guideline_recommendation")
    ? resolveConditionReview(snapshot.metadata)
    : null;
  const refreshStatus =
    families.length === 0
      ? "completed"
      : conditionReview
        ? "waiting_for_review"
        : "planned";
  await db
    .insert(caseRefreshes)
    .values({
      id: refreshId,
      patientId: command.patientId,
      trigger: command.trigger,
      actorKind: command.actorId ? "user" : "system",
      actorId: command.actorId,
      billingOwnerId: command.billingOwnerId,
      snapshotId: snapshot.id,
      releaseSetId: release.release.id,
      policyVersion: release.policyVersion,
      status: refreshStatus,
      idempotencyKey: scopedIdempotencyKey,
      reasonCode: command.reasonCode ?? null,
      completedAt: families.length === 0 ? now : null,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();

  const canonicalByIdempotency = await db.query.caseRefreshes.findFirst({
    where: eq(caseRefreshes.idempotencyKey, scopedIdempotencyKey),
  });
  const canonical =
    canonicalByIdempotency ??
    (await db.query.caseRefreshes.findFirst({
      where: and(
        eq(caseRefreshes.patientId, command.patientId),
        eq(caseRefreshes.snapshotId, snapshot.id),
        eq(caseRefreshes.releaseSetId, release.release.id),
        inArray(caseRefreshes.status, [
          "planned",
          "waiting_for_review",
          "queued",
          "running",
        ]),
      ),
    }));
  if (!canonical) throw new Error("case_refresh_persistence_failed");

  const itemByFamily = new Map<CaseRefreshWorkType, string>();
  for (const family of families) {
    const itemId = crypto.randomUUID();
    itemByFamily.set(family, itemId);
    const blocked = FAMILY_DEPENDENCIES[family].some((dependency) =>
      families.includes(dependency),
    );
    const reviewRequired =
      family === "guideline_recommendation" && conditionReview !== null;
    await db
      .insert(caseRefreshItems)
      .values({
        id: itemId,
        refreshId: canonical.id,
        sequence: FAMILY_SEQUENCE.get(family) ?? 0,
        workType: family,
        admissionWeight: ADMISSION_WEIGHT[family],
        status: reviewRequired
          ? "review_required"
          : blocked
            ? "blocked"
            : "planned",
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();
    const persisted = await db.query.caseRefreshItems.findFirst({
      columns: { id: true },
      where: and(
        eq(caseRefreshItems.refreshId, canonical.id),
        eq(caseRefreshItems.workType, family),
      ),
    });
    if (!persisted) throw new Error("case_refresh_item_persistence_failed");
    itemByFamily.set(family, persisted.id);

    if (reviewRequired && conditionReview) {
      await db
        .insert(clinicalReviewTasks)
        .values({
          id: crypto.randomUUID(),
          patientId: command.patientId,
          refreshId: canonical.id,
          refreshItemId: persisted.id,
          kind: conditionReview.kind,
          status: "open",
          inputFingerprint: `${snapshot.id}:condition`,
          policyVersion: release.policyVersion,
          evidenceReferences: JSON.stringify(
            conditionReview.evidenceReferences,
          ),
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing();
    }

    const paymentRecordId = await ensureCaseRefreshItemPayment({
      command,
      refreshId: canonical.id,
      itemId: persisted.id,
      family,
      snapshotId: snapshot.id,
      releaseSetId: release.release.id,
      now,
    });
    if (paymentRecordId) {
      await db
        .update(caseRefreshItems)
        .set({ paymentRecordId, updatedAt: now })
        .where(
          and(
            eq(caseRefreshItems.id, persisted.id),
            sql`${caseRefreshItems.paymentRecordId} IS NULL`,
          ),
        );
    }

    await db
      .insert(patientAnalysisState)
      .values({
        id: crypto.randomUUID(),
        patientId: command.patientId,
        reportFamily: family,
        currentness: reviewRequired ? "review_required" : "refreshing",
        refreshId: canonical.id,
        refreshItemId: persisted.id,
        snapshotId: snapshot.id,
        releaseSetId: release.release.id,
        reasonCode:
          command.trigger === "document_change"
            ? "patient_snapshot_changed"
            : command.trigger === "release_change"
              ? "release_contract_changed"
              : "refresh_requested",
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [
          patientAnalysisState.patientId,
          patientAnalysisState.reportFamily,
        ],
        set: {
          currentness: reviewRequired ? "review_required" : "refreshing",
          refreshId: canonical.id,
          refreshItemId: persisted.id,
          snapshotId: snapshot.id,
          releaseSetId: release.release.id,
          reasonCode:
            command.trigger === "document_change"
              ? "patient_snapshot_changed"
              : command.trigger === "release_change"
                ? "release_contract_changed"
                : "refresh_requested",
          revision: sql`${patientAnalysisState.revision} + 1`,
          updatedAt: now,
        },
      });
  }

  for (const family of families) {
    const itemId = itemByFamily.get(family);
    if (!itemId) continue;
    for (const dependency of FAMILY_DEPENDENCIES[family]) {
      const prerequisiteItemId = itemByFamily.get(dependency);
      if (!prerequisiteItemId) continue;
      await db
        .insert(caseRefreshDependencies)
        .values({
          id: crypto.randomUUID(),
          refreshId: canonical.id,
          itemId,
          prerequisiteItemId,
          createdAt: now,
        })
        .onConflictDoNothing();
    }
  }

  await db
    .insert(caseRefreshEvents)
    .values({
      eventId: crypto.randomUUID(),
      refreshId: canonical.id,
      actorId: command.actorId,
      eventType: "refresh_planned",
      toState: refreshStatus,
      revision: canonical.revision,
      reasonCode: command.reasonCode ?? command.trigger,
      occurredAt: now,
      acceptedAt: now,
    })
    .onConflictDoNothing();
  if (families.length > 0) await enqueueRefresh(canonical.id);
  return readReceipt(canonical.id);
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
    db.query.patientContextSnapshots.findFirst({
      columns: { id: true },
      where: eq(patientContextSnapshots.patientId, patientId),
      orderBy: [
        desc(patientContextSnapshots.generatedAt),
        desc(patientContextSnapshots.createdAt),
      ],
    }),
    getActiveReleaseSet(db),
    db
      .select()
      .from(patientAnalysisState)
      .where(eq(patientAnalysisState.patientId, patientId))
      .orderBy(asc(patientAnalysisState.reportFamily)),
  ]);
  return {
    patientId,
    currentSnapshotId: snapshot?.id ?? null,
    activeReleaseSetId: activeRelease?.release.id ?? null,
    families: families.map((family) => {
      const view = toFamilyState(family);
      if (
        view.currentness === "current" &&
        (view.snapshotId !== (snapshot?.id ?? null) ||
          view.releaseSetId !== (activeRelease?.release.id ?? null))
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

async function requireClinicalReviewer(
  actorId: string,
  patientId: string,
): Promise<void> {
  const actor = await db.query.user.findFirst({
    columns: { role: true },
    where: eq(user.id, actorId),
  });
  if (!actor) throw new Response(null, { status: 404 });
  if (isAdminRole(actor.role)) return;
  const access = await resolvePatientWorkspaceAccessForActor(
    actorId,
    patientId,
  );
  if (
    !access.actor.isProfessional ||
    !access.capabilities["document.review"] ||
    (access.actor.role !== "caregiver_family_doctor" &&
      access.actor.role !== "caregiver_oncologist")
  ) {
    throw new Response(null, {
      status: access.effectiveAccess === "none" ? 404 : 403,
    });
  }
}

export async function resolveClinicalReview(
  command: ResolveClinicalReviewCommand,
): Promise<ClinicalReviewReceipt> {
  if (!command.freshSession) throw new Response(null, { status: 401 });
  if (!command.reason.trim()) {
    throw new Error("clinical_review_reason_required");
  }
  const task = await db.query.clinicalReviewTasks.findFirst({
    where: eq(clinicalReviewTasks.id, command.taskId),
  });
  if (!task) throw new Response(null, { status: 404 });
  await requireClinicalReviewer(command.actorId, task.patientId);

  const targetStatus =
    command.action === "reopen"
      ? "open"
      : command.action === "exclude"
        ? "excluded"
        : "resolved";
  const now = new Date();
  const [updated] = await db
    .update(clinicalReviewTasks)
    .set({
      status: targetStatus,
      assignedTo: command.action === "reopen" ? null : command.actorId,
      resolutionCode: command.resolutionCode ?? command.action,
      resolution: command.resolution ?? null,
      exclusionReason: command.action === "exclude" ? command.reason : null,
      revision: sql`${clinicalReviewTasks.revision} + 1`,
      resolvedAt: command.action === "reopen" ? null : now,
      updatedAt: now,
    })
    .where(
      and(
        eq(clinicalReviewTasks.id, task.id),
        eq(clinicalReviewTasks.revision, command.expectedRevision),
        command.action === "reopen"
          ? inArray(clinicalReviewTasks.status, ["resolved", "excluded"])
          : inArray(clinicalReviewTasks.status, ["open", "claimed"]),
      ),
    )
    .returning();
  if (!updated) throw new Response("stale_revision", { status: 409 });

  await db.insert(clinicalReviewEvents).values({
    eventId: crypto.randomUUID(),
    taskId: task.id,
    actorId: command.actorId,
    eventType: `review_${command.action}`,
    fromState: task.status,
    toState: targetStatus,
    revision: updated.revision,
    reasonCode: command.reason,
    occurredAt: now,
  });
  if (updated.refreshItemId && updated.refreshId) {
    const itemStatus =
      command.action === "resolve"
        ? "planned"
        : command.action === "exclude"
          ? "excluded"
          : "review_required";
    await db
      .update(caseRefreshItems)
      .set({
        status: itemStatus,
        terminalReason:
          command.action === "exclude"
            ? "clinical_exclusion"
            : command.action === "reopen"
              ? "clinical_review_reopened"
              : null,
        completedAt: command.action === "exclude" ? now : null,
        revision: sql`${caseRefreshItems.revision} + 1`,
        updatedAt: now,
      })
      .where(eq(caseRefreshItems.id, updated.refreshItemId));
    await db
      .update(patientAnalysisState)
      .set({
        currentness:
          command.action === "resolve"
            ? "refreshing"
            : command.action === "exclude"
              ? "excluded"
              : "review_required",
        reasonCode:
          command.action === "exclude"
            ? "clinical_exclusion"
            : command.action === "reopen"
              ? "clinical_review_reopened"
              : "clinical_review_resolved",
        revision: sql`${patientAnalysisState.revision} + 1`,
        updatedAt: now,
      })
      .where(eq(patientAnalysisState.refreshItemId, updated.refreshItemId));
    await db
      .update(caseRefreshes)
      .set({
        status: "planned",
        exclusionFingerprint:
          command.action === "exclude"
            ? `${updated.inputFingerprint}:${updated.policyVersion}`
            : null,
        revision: sql`${caseRefreshes.revision} + 1`,
        completedAt: null,
        updatedAt: now,
      })
      .where(eq(caseRefreshes.id, updated.refreshId));
    const queue = getRuntimeEnv().CASE_REFRESH_QUEUE;
    if (queue) {
      await queue.send({
        version: 1,
        type: "refresh_requested",
        eventId: crypto.randomUUID(),
        refreshId: updated.refreshId,
        occurredAt: now.getTime(),
      });
    }
  }
  return {
    taskId: updated.id,
    status: targetStatus,
    revision: updated.revision,
    refreshId: updated.refreshId,
    refreshItemId: updated.refreshItemId,
  };
}
