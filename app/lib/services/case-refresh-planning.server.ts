import type { LineagePin } from "@workers/shared/analysis-lineage";
import { and, eq, sql } from "drizzle-orm";
import {
  CASE_REFRESH_WORK_TYPES,
  type CaseRefreshWorkType,
  type RequestCaseRefreshCommand,
} from "~/lib/case-refresh/types";
import { db } from "~/lib/database/db.server";
import {
  caseRefreshDependencies,
  caseRefreshEvents,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
  jobPaymentRecords,
  patientAnalysisState,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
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
  second_opinion: [],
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
  const refresh = await db.query.caseRefreshes.findFirst({
    where: eq(caseRefreshes.id, refreshId),
  });
  if (!refresh) return;
  const affected = and(
    eq(caseRefreshItems.refreshId, refreshId),
    sql`${caseRefreshItems.planningRevision} > ${refresh.initializedRevision}`,
  );
  const items = await db
    .select({
      id: caseRefreshItems.id,
      paymentRecordId: caseRefreshItems.paymentRecordId,
    })
    .from(caseRefreshItems)
    .where(affected);
  for (const item of items) {
    if (item.paymentRecordId)
      await refundPaymentRecord(
        item.paymentRecordId,
        "case_refresh_payment_failed",
      );
    await db
      .update(patientAnalysisState)
      .set({
        currentness: "failed",
        reasonCode: "payment_required",
        updatedAt: now,
      })
      .where(eq(patientAnalysisState.refreshItemId, item.id));
  }
  await db
    .update(caseRefreshItems)
    .set({
      status: "canceled",
      terminalReason: "payment_required",
      initializedAt: now,
      completedAt: now,
      updatedAt: now,
    })
    .where(affected);
  await db
    .update(caseRefreshes)
    .set({
      // An unaffordable extension never cancels or refunds previously admitted work.
      initializedRevision: refresh.planningRevision,
      ...(refresh.initializedRevision === 0
        ? {
            status: "canceled" as const,
            reasonCode: "payment_required",
            completedAt: now,
          }
        : {}),
      updatedAt: now,
    })
    .where(
      and(
        eq(caseRefreshes.id, refreshId),
        eq(caseRefreshes.planningRevision, refresh.planningRevision),
      ),
    );
}

async function ensureCaseRefreshItemPayment(input: {
  command: RequestCaseRefreshCommand;
  actorRole: string | null;
  refreshId: string;
  itemId: string;
  family: CaseRefreshWorkType;
  snapshotId: string;
  releaseSetId: string;
  now: Date;
}): Promise<string | null> {
  const existingItem = await db.query.caseRefreshItems.findFirst({
    columns: { paymentRecordId: true },
    where: eq(caseRefreshItems.id, input.itemId),
  });
  if (existingItem?.paymentRecordId) return existingItem.paymentRecordId;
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
    if (!input.actorRole)
      throw new Error("case_refresh_billing_intent_missing");
    const payment = await processJobPayment(
      input.command.billingOwnerId,
      input.actorRole,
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

export function isCaseRefreshWorkType(
  value: string,
): value is CaseRefreshWorkType {
  return CASE_REFRESH_WORK_TYPES.includes(value as CaseRefreshWorkType);
}

export function addDependencyClosure(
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
  if (metadata?.condition?.label.trim()) return null;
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

export type PlanningRequest = {
  key: string;
  command: RequestCaseRefreshCommand & { analysisLineage?: LineagePin };
  families: CaseRefreshWorkType[];
  actorRole: string | null;
};
export type PlanningCommand = { version: 1; requests: PlanningRequest[] };

function readPlanningCommand(value: string | null): PlanningCommand | null {
  if (!value) return null;
  const plan = JSON.parse(value) as PlanningCommand;
  if (plan.version !== 1 || !Array.isArray(plan.requests)) {
    throw new Error("case_refresh_planning_command_invalid");
  }
  return plan;
}

export function requiresCaseRefreshLineage(family: string) {
  return [
    "guideline_analysis",
    "second_opinion",
    "trial_candidate_assessment",
  ].includes(family);
}

export function getCaseRefreshFamilyRequest(
  refresh: typeof caseRefreshes.$inferSelect,
  family: CaseRefreshWorkType,
) {
  return (
    readPlanningCommand(refresh.planningCommand)?.requests.find((request) =>
      request.families.includes(family),
    )?.command ?? { ...refresh, analysisLineage: undefined }
  );
}

/** Reconstruct all durable writes before publishing admission eligibility. */
export async function resumeCaseRefreshPlanning(
  refreshId: string,
): Promise<boolean> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const canonical = await db.query.caseRefreshes.findFirst({
      where: eq(caseRefreshes.id, refreshId),
    });
    if (!canonical || ["canceled", "excluded"].includes(canonical.status))
      return false;
    if (canonical.initializedRevision === canonical.planningRevision)
      return true;
    const plan = readPlanningCommand(canonical.planningCommand);
    // Pre-upgrade partial plans cannot reveal which families the caller requested.
    // An authorized retry must attach the command; never guess a full bundle.
    if (!plan) {
      await db
        .update(caseRefreshes)
        .set({ reasonCode: "planning_command_missing" })
        .where(
          and(
            eq(caseRefreshes.id, canonical.id),
            sql`${caseRefreshes.planningCommand} IS NULL`,
            sql`${caseRefreshes.initializedRevision} != ${caseRefreshes.planningRevision}`,
          ),
        );
      return false;
    }
    const snapshot = await db.query.patientContextSnapshots.findFirst({
      where: and(
        eq(patientContextSnapshots.id, canonical.snapshotId),
        eq(patientContextSnapshots.patientId, canonical.patientId),
      ),
    });
    if (!snapshot) throw new Error("case_refresh_snapshot_not_found");
    const families = addDependencyClosure(
      new Set(plan.requests.flatMap((request) => request.families)),
    );
    const now = new Date();
    const needsCondition = (family: CaseRefreshWorkType) =>
      family === "guideline_recommendation" || family === "second_opinion";
    const conditionReview = families.some(needsCondition)
      ? resolveConditionReview(snapshot.metadata)
      : null;
    const itemByFamily = new Map<CaseRefreshWorkType, string>();
    for (const family of families) {
      const itemId = crypto.randomUUID();
      itemByFamily.set(family, itemId);
      const blocked = FAMILY_DEPENDENCIES[family].some((dependency) =>
        families.includes(dependency),
      );
      const reviewRequired = needsCondition(family) && conditionReview !== null;
      await db
        .insert(caseRefreshItems)
        .values({
          id: itemId,
          refreshId: canonical.id,
          sequence: FAMILY_SEQUENCE.get(family) ?? 0,
          workType: family,
          admissionWeight: ADMISSION_WEIGHT[family],
          planningRevision: canonical.planningRevision,
          status: reviewRequired
            ? "review_required"
            : blocked
              ? "blocked"
              : "planned",
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing();
    }
    for (const family of families) {
      const intent = plan.requests.find((request) =>
        request.families.includes(family),
      );
      if (!intent) throw new Error("case_refresh_billing_intent_missing");
      const command = intent.command;
      const reviewRequired = needsCondition(family) && conditionReview !== null;
      const persisted = await db.query.caseRefreshItems.findFirst({
        columns: { id: true, initializedAt: true, status: true },
        where: and(
          eq(caseRefreshItems.refreshId, canonical.id),
          eq(caseRefreshItems.workType, family),
        ),
      });
      if (!persisted) throw new Error("case_refresh_item_persistence_failed");
      itemByFamily.set(family, persisted.id);
      if (
        persisted.initializedAt ||
        ["canceled", "excluded"].includes(persisted.status)
      )
        continue;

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
            policyVersion: canonical.policyVersion,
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
        actorRole: intent.actorRole,
        refreshId: canonical.id,
        itemId: persisted.id,
        family,
        snapshotId: snapshot.id,
        releaseSetId: canonical.releaseSetId,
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
          releaseSetId: canonical.releaseSetId,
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
            releaseSetId: canonical.releaseSetId,
            reasonCode:
              command.trigger === "document_change"
                ? "patient_snapshot_changed"
                : command.trigger === "release_change"
                  ? "release_contract_changed"
                  : "refresh_requested",
            revision: sql`${patientAnalysisState.revision} + 1`,
            updatedAt: now,
          },
          setWhere: sql`(${command.trigger} <> 'release_change' OR (
              patient_analysis_state.currentness <> 'excluded'
              AND (patient_analysis_state.refresh_item_id = ${persisted.id}
                OR (patient_analysis_state.currentness = 'stale' AND patient_analysis_state.reason_code = 'release_contract_changed')
                OR (${family} = 'guideline_recommendation' AND patient_analysis_state.artifact_id IS NULL))
            )) AND EXISTS (SELECT 1 FROM case_refresh_items i WHERE i.id=${persisted.id} AND i.initialized_at IS NULL)
            AND NOT EXISTS (
              SELECT 1 FROM case_refreshes incoming
              JOIN release_sets pinned ON pinned.id = incoming.release_set_id
              JOIN case_refreshes selected ON selected.id = patient_analysis_state.refresh_id
              WHERE incoming.id = ${canonical.id} AND pinned.retains_existing_results = 1
                AND selected.release_set_id <> pinned.id
                AND (selected.rowid > incoming.rowid OR selected.release_set_id = (
                  SELECT active_release_set_id FROM release_activations WHERE id = 'global'
                ))
            )`,
        });
      await db
        .update(caseRefreshItems)
        .set({ initializedAt: now })
        .where(
          and(
            eq(caseRefreshItems.id, persisted.id),
            sql`${caseRefreshItems.initializedAt} IS NULL`,
          ),
        );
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

    // Event identity is deterministic across retries of this planning revision.
    await db
      .insert(caseRefreshEvents)
      .values({
        eventId: `planning:${canonical.id}:${canonical.planningRevision}`,
        refreshId: canonical.id,
        actorId: canonical.actorId,
        eventType: "refresh_planned",
        toState: canonical.status,
        revision: canonical.revision,
        reasonCode: canonical.reasonCode ?? canonical.trigger,
        occurredAt: now,
        acceptedAt: now,
      })
      .onConflictDoNothing();
    const [published] = await db
      .update(caseRefreshes)
      .set({
        initializedRevision: canonical.planningRevision,
        ...(families.length === 0
          ? { status: "completed" as const, completedAt: now }
          : canonical.status === "planned" &&
              conditionReview &&
              families.every(
                (family) =>
                  needsCondition(family) || family === "guideline_analysis",
              )
            ? { status: "waiting_for_review" as const }
            : {}),
        updatedAt: now,
      })
      .where(
        and(
          eq(caseRefreshes.id, canonical.id),
          eq(caseRefreshes.planningRevision, canonical.planningRevision),
          eq(caseRefreshes.initializedRevision, canonical.initializedRevision),
          sql`${caseRefreshes.status} NOT IN ('canceled','excluded')`,
        ),
      )
      .returning({ id: caseRefreshes.id });
    if (published) return true;
  }
  throw new Error("case_refresh_planning_contention");
}

export async function appendPlanningRequest(
  refreshId: string,
  request: PlanningRequest,
): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const refresh = await db.query.caseRefreshes.findFirst({
      where: eq(caseRefreshes.id, refreshId),
    });
    if (!refresh) throw new Error("case_refresh_not_found");
    const plan = readPlanningCommand(refresh.planningCommand) ?? {
      version: 1,
      requests: [],
    };
    if (
      !refresh.planningCommand &&
      refresh.initializedRevision !== refresh.planningRevision &&
      request.key !== refresh.idempotencyKey
    ) {
      throw new Error("case_refresh_original_planning_command_required");
    }
    if (!refresh.planningCommand) {
      const persistedItems = await db
        .select({ family: caseRefreshItems.workType })
        .from(caseRefreshItems)
        .where(eq(caseRefreshItems.refreshId, refresh.id));
      const knownFamilies = addDependencyClosure(
        new Set(
          persistedItems
            .map(({ family }) => family)
            .filter(isCaseRefreshWorkType),
        ),
      );
      if (knownFamilies.length) {
        const actor = refresh.actorId
          ? await db.query.user.findFirst({
              columns: { role: true },
              where: eq(user.id, refresh.actorId),
            })
          : null;
        plan.requests.push({
          key: `legacy:${refresh.id}`,
          families: knownFamilies,
          actorRole: actor?.role ?? null,
          command: {
            patientId: refresh.patientId,
            actorId: refresh.actorId,
            billingOwnerId: refresh.billingOwnerId,
            trigger: refresh.trigger,
            snapshotId: refresh.snapshotId,
            releaseSetId: refresh.releaseSetId,
            idempotencyKey: refresh.idempotencyKey,
            requestedFamilies: knownFamilies,
          },
        });
      }
    }
    if (plan.requests.some(({ key }) => key === request.key)) return;
    const knownFamilies = new Set(
      plan.requests.flatMap((entry) => entry.families),
    );
    const expands = request.families.some(
      (family) => !knownFamilies.has(family),
    );
    if (
      expands &&
      ["completed", "failed", "excluded", "canceled"].includes(refresh.status)
    )
      throw new Error("case_refresh_retry_planning_selection");
    // Existing family intents are never replaced by an extension's billing owner.
    plan.requests.push(request);
    const [updated] = await db
      .update(caseRefreshes)
      .set({
        planningCommand: JSON.stringify(plan),
        ...(expands || !refresh.planningCommand
          ? { planningRevision: sql`${caseRefreshes.planningRevision} + 1` }
          : {}),
        ...(refresh.reasonCode === "planning_command_missing"
          ? {
              reasonCode: request.command.reasonCode ?? request.command.trigger,
            }
          : {}),
        revision: sql`${caseRefreshes.revision} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(caseRefreshes.id, refresh.id),
          eq(caseRefreshes.revision, refresh.revision),
        ),
      )
      .returning({ id: caseRefreshes.id });
    if (updated) return;
  }
  throw new Error("case_refresh_planning_contention");
}
