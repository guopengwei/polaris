import { releaseAdmission } from "@workers/case-refresh/admission";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { cancelSupersededPendingJob } from "@workers/shared/llm-jobs/supersession";
import { and, eq, inArray, sql } from "drizzle-orm";
import {
  CASE_REFRESH_WORK_TYPES,
  type CaseRefreshWorkType,
} from "~/lib/case-refresh/types";
import { db } from "~/lib/database/db.server";
import {
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
  documents,
  llmJobs,
  patientAnalysisState,
  patientConditionDecisions,
  patientResolutionCommands,
  patientResolutionPhases,
  userGuidelineSelections,
} from "~/lib/database/schema";
import {
  conditionCandidateMatches,
  type PatientDecision,
  patientDecisionSchema,
} from "~/lib/patient-actions";
import { requestCaseRefresh } from "./case-refresh.server";
import { retryFailedCaseRefreshItem } from "./case-refresh-retry.server";
import { dispatchDocumentRetry } from "./document-retry-dispatch.server";
import {
  buildReviewPlan,
  type ReviewPlan,
} from "./document-review-plan.server";
import {
  appendResolutionPhase,
  claimResolutionCommand,
  getResolutionPhase,
  type ResolutionCommand,
  ResolutionSourceChangedError,
  reviewerAuthority,
} from "./patient-action-commands.server";
import { recordPatientActionMetric } from "./patient-action-metrics.server";
import { getPatientActionDetails } from "./patient-action-queries.server";
import {
  getPatientConditionDecision,
  sameConditionDecision,
} from "./patient-condition-decision.server";
import { ensureLatestSnapshot } from "./patient-context.server";
import {
  claimMtbRegeneration,
  waitingForMtbRegistration,
} from "./patient-mtb-regeneration.server";
import { getLatestPatientSnapshot } from "./patient-snapshot-read.server";
import { resolvePatientWorkspaceAccessForActor } from "./patient-workspace-access.server";
import { refundPaymentRecord } from "./payment-gate.server";

export async function resolvePatientAction(input: {
  patientId: string;
  actorId: string;
  issueId: string;
  expectedRevision: number;
  sourceFingerprint: string;
  idempotencyKey: string;
  decision: unknown;
  saveForLater?: boolean;
}) {
  const access = await resolvePatientWorkspaceAccessForActor(
    input.actorId,
    input.patientId,
  );
  if (!access.capabilities["review.resolve"])
    throw new Response(null, {
      status: access.effectiveAccess === "none" ? 404 : 403,
    });
  if (
    !input.idempotencyKey.trim() ||
    input.idempotencyKey.length > 200 ||
    !Number.isSafeInteger(input.expectedRevision)
  )
    throw new Response("invalid_command", { status: 400 });
  if (
    input.saveForLater &&
    (!input.decision ||
      typeof input.decision !== "object" ||
      Array.isArray(input.decision) ||
      JSON.stringify(input.decision).length > 250000)
  )
    throw new Response("invalid_draft", { status: 422 });
  const parsed = input.saveForLater
    ? null
    : patientDecisionSchema.safeParse(input.decision);
  if (parsed && !parsed.success)
    throw new Response("invalid_decision", { status: 422 });
  const decision = parsed?.success ? parsed.data : input.decision;
  const existing = await db.query.patientResolutionCommands.findFirst({
    where: and(
      eq(patientResolutionCommands.patientId, input.patientId),
      eq(patientResolutionCommands.idempotencyKey, input.idempotencyKey),
    ),
  });
  const details = existing
    ? null
    : await getPatientActionDetails(
        input.patientId,
        input.actorId,
        input.issueId,
      );
  if (
    details &&
    ((!input.saveForLater &&
      details.issue.revision !== input.expectedRevision) ||
      (!input.saveForLater &&
        details.issue.fingerprint !== input.sourceFingerprint) ||
      (details.issue.group === "resolved" && !details.issue.canResolve))
  )
    throw new Response("stale_evidence", { status: 409 });
  let reviewPlan: ReviewPlan | undefined;
  if (details && parsed?.success) {
    const selectedDecision = parsed.data;
    const kind = details.issue.kind;
    const type = parsed.data.type;
    if (
      type !== "exclude" &&
      type !== "historical_only" &&
      type !== "regenerate" &&
      !(
        type === kind ||
        (type === "document_date" &&
          kind === "document" &&
          details.issue.reasonCode === "missing_clinical_dates") ||
        (type === "document" &&
          kind === "configuration" &&
          details.issue.id.startsWith("document:"))
      )
    )
      throw new Response("decision_not_supported", { status: 422 });
    if (
      (type === "document" || type === "document_date") &&
      !details.issue.id.startsWith("document:")
    )
      throw new Response("document_reference_required", { status: 422 });
    if (
      (type === "historical_only" && kind !== "historical") ||
      (type === "regenerate" &&
        !["historical", "dependency", "document"].includes(kind))
    )
      throw new Response("decision_not_supported", { status: 422 });
    if (
      parsed.data.type === "condition" &&
      parsed.data.provenance === "personal_knowledge" &&
      (parsed.data.sourceDocumentId ||
        parsed.data.sourceJobId ||
        parsed.data.entryMode === "candidate")
    )
      throw new Response("evidence_reference_not_applicable", { status: 422 });
    if (
      selectedDecision.type === "condition" &&
      selectedDecision.provenance === "record" &&
      (!conditionCandidateMatches(selectedDecision, details.candidates) ||
        !details.evidence.some(
          (record) =>
            record.status !== "archived" &&
            record.documentId === selectedDecision.sourceDocumentId &&
            (record.sourceJobId ?? null) ===
              (selectedDecision.sourceJobId ?? null),
        ))
    )
      throw new Response("evidence_reference_required", { status: 422 });
    if (selectedDecision.type === "document") {
      const record = details.evidence.find(
        (row) => `document:${row.documentId}` === details.issue.id,
      );
      if (!record)
        throw new Response("document_reference_required", { status: 422 });
      reviewPlan = buildReviewPlan(selectedDecision.facts, record);
    }
    if (type === "guideline") {
      const recommendations: unknown = JSON.parse(
        details.recommendations ?? "[]",
      );
      const candidates = Array.isArray(recommendations)
        ? recommendations
        : recommendations && typeof recommendations === "object"
          ? ((recommendations as { recommendations?: unknown[] })
              .recommendations ?? [])
          : [];
      if (
        !candidates.some(
          (candidate: unknown) =>
            candidate &&
            typeof candidate === "object" &&
            ((candidate as { id?: string; guidelineId?: string }).id ??
              (candidate as { guidelineId?: string }).guidelineId) ===
              (parsed.data as { guidelineId: string }).guidelineId,
        )
      )
        throw new Response("guideline_selection_not_offered", { status: 422 });
    }
  }
  const command = await claimResolutionCommand({
    patientId: input.patientId,
    actorId: input.actorId,
    issueId: input.issueId,
    sourceRevision: input.expectedRevision,
    sourceFingerprint: input.sourceFingerprint,
    idempotencyKey: input.idempotencyKey,
    commandKind: input.saveForLater ? "draft" : "resolve",
    reviewerAuthority: reviewerAuthority(access),
    decision: JSON.stringify(decision),
    evidenceReferences:
      existing?.evidenceReferences ??
      JSON.stringify({
        reviewPlan,
        taskId: details?.issue.taskId,
        taskRevision: details?.issue.taskRevision,
        itemId: details?.issue.itemId,
        refreshId: details?.issue.refreshId,
        snapshotId: details?.snapshotId,
        sourceDocumentIds: details?.issue.sourceDocumentIds,
        affectedWork: details?.issue.affectedWork,
        sourceWasResolved: details?.issue.group === "resolved",
      }),
  });
  if (input.saveForLater)
    return { commandId: command.id, state: "draft" as const };
  // Once accepted, partial application is repaired by the minute reconciler.
  try {
    await applyPatientResolutionCommand(command);
  } catch (error) {
    if (error instanceof Response && error.status < 500) throw error;
    return { commandId: command.id, state: "saved_pending" as const };
  }
  if (await getResolutionPhase(command.id, "superseded"))
    throw new Response("stale_evidence", { status: 409 });
  const work = await getResolutionPhase(command.id, "work_resumed");
  const affected = JSON.parse(command.evidenceReferences) as {
    affectedWork?: string[];
  };
  return {
    commandId: command.id,
    state:
      (parsed?.success && parsed.data.type === "document_date") ||
      work?.refreshId ||
      (parsed?.success &&
        parsed.data.type === "regenerate" &&
        affected.affectedWork?.includes("deep_search"))
        ? ("resuming" as const)
        : ("saved" as const),
  };
}

type ResolutionEvidence = {
  taskId?: string;
  taskRevision?: number;
  itemId?: string;
  refreshId?: string;
  snapshotId?: string;
  sourceDocumentIds?: string[];
  affectedWork?: string[];
  sourceWasResolved?: boolean;
};

async function applyPatientResolutionCommand(command: ResolutionCommand) {
  if (await getResolutionPhase(command.id, "complete")) return;
  if (command.commandKind === "retry") {
    if (command.issueId.startsWith("pdf:")) {
      const { resumeReportPdfRecovery } = await import(
        "./patient-report-recovery.server"
      );
      await resumeReportPdfRecovery(command);
      return;
    }
    if (command.issueId.startsWith("document:")) {
      const { resumeDocumentRecovery } = await import(
        "./patient-action-recovery.server"
      );
      await resumeDocumentRecovery(command);
      return;
    }
    const decision = JSON.parse(command.decision) as { reason: string };
    await retryFailedCaseRefreshItem({
      itemId: command.issueId.slice("failure:".length),
      actorId: command.actorId,
      expectedRevision: command.sourceRevision,
      reason: decision.reason,
      idempotencyKey: command.idempotencyKey,
      acceptedCommandId: command.id,
    });
    return;
  }
  if (command.commandKind === "draft") return;
  const decision = patientDecisionSchema.parse(JSON.parse(command.decision));
  if (decision.type === "document_date") {
    try {
      await dispatchDocumentRetry({
        patientId: command.patientId,
        actorId: command.actorId,
        documentId: command.issueId.slice(9),
        env: getRuntimeEnv(),
        recoveryJobId: `document-recovery:${command.id}`,
        expectedRevision: command.sourceRevision,
        dateConfirmationCommandId: command.id,
      });
    } catch (error) {
      if (!(error instanceof Response) || error.status !== 409) throw error;
      await supersedeResolution(
        command,
        JSON.parse(command.evidenceReferences) as ResolutionEvidence,
      );
      return;
    }
    await appendResolutionPhase(command.id, "work_resumed");
    await appendResolutionPhase(command.id, "complete");
    return;
  }
  const evidence = JSON.parse(command.evidenceReferences) as ResolutionEvidence;
  const documentId = command.issueId.startsWith("document:")
    ? command.issueId.slice(9)
    : evidence.sourceDocumentIds?.[0];
  if (!(await getResolutionPhase(command.id, "evidence_applied"))) {
    try {
      await applyEvidence(command, decision, documentId);
    } catch (error) {
      if (!(error instanceof ResolutionSourceChangedError)) throw error;
      await supersedeResolution(command, evidence);
      return;
    }
    await appendResolutionPhase(command.id, "evidence_applied");
  }
  if (
    (decision.type === "document" ||
      (decision.type === "exclude" &&
        command.issueId.startsWith("document:"))) &&
    !(await getResolutionPhase(command.id, "work_resumed"))
  ) {
    const current = await db.query.documents.findFirst({
      where: and(
        eq(documents.id, documentId ?? ""),
        eq(documents.patientId, command.patientId),
      ),
    });
    if (
      !current ||
      current.status !== (decision.type === "exclude" ? "archived" : "ready") ||
      current.lastResolutionCommandId !== command.id ||
      current.statusVersion !== command.sourceRevision + 1
    ) {
      await supersedeResolution(command, evidence);
      return;
    }
  }
  const regenerateMtb =
    decision.type === "regenerate" &&
    evidence.itemId &&
    evidence.affectedWork?.includes("molecular_tumor_board");
  let snapshotPhase = await getResolutionPhase(command.id, "snapshot_rebuilt");
  if (!snapshotPhase) {
    const snapshot =
      regenerateMtb ||
      decision.type === "historical_only" ||
      (decision.type === "exclude" && !command.issueId.startsWith("document:"))
        ? await getLatestPatientSnapshot(db, command.patientId)
        : await ensureLatestSnapshot(db, command.patientId);
    if (!snapshot) throw new Error("patient_resolution_snapshot_pending");
    if (decision.type === "condition") {
      const metadata = JSON.parse(snapshot.metadata ?? "{}") as {
        condition?: { decisionId?: string };
      };
      const selected = await getPatientConditionDecision(db, command.patientId);
      if (
        !sameConditionDecision(
          selected,
          decision,
          command.actorId,
          command.reviewerAuthority,
        ) ||
        metadata.condition?.decisionId !== selected?.id
      )
        throw new Error("patient_resolution_condition_not_applied");
    }
    await appendResolutionPhase(command.id, "snapshot_rebuilt", {
      snapshotId: snapshot.id,
    });
    snapshotPhase = await getResolutionPhase(command.id, "snapshot_rebuilt");
  }
  const historicalOnly = decision.type === "historical_only";
  const excluded =
    decision.type === "exclude" && !command.issueId.startsWith("document:");
  let workPhase = await getResolutionPhase(command.id, "work_resumed");
  if (!workPhase) {
    const changed = snapshotPhase?.snapshotId !== evidence.snapshotId;
    let refreshId =
      evidence.sourceWasResolved || historicalOnly
        ? undefined
        : evidence.refreshId;
    const claimed =
      regenerateMtb &&
      evidence.itemId &&
      snapshotPhase?.snapshotId &&
      (await claimMtbRegeneration(
        command,
        evidence.itemId,
        snapshotPhase.snapshotId,
      ));
    if (claimed) {
      if (!refreshId || !getRuntimeEnv().CASE_REFRESH_QUEUE)
        throw new Error("patient_resolution_dispatch_pending");
    } else if (
      !historicalOnly &&
      (excluded || changed || decision.type === "regenerate")
    ) {
      const affected = (evidence.affectedWork ?? []).filter(
        (family): family is CaseRefreshWorkType =>
          CASE_REFRESH_WORK_TYPES.includes(family as CaseRefreshWorkType),
      );
      const owningRefreshes = [
        ...new Set([
          ...(evidence.refreshId ? [evidence.refreshId] : []),
          ...(
            await db
              .select({ id: caseRefreshes.id })
              .from(caseRefreshes)
              .where(
                and(
                  eq(caseRefreshes.patientId, command.patientId),
                  inArray(caseRefreshes.status, [
                    "planned",
                    "waiting_for_review",
                    "running",
                    "queued",
                    "partial",
                  ]),
                ),
              )
          ).map((refresh) => refresh.id),
        ]),
      ];
      for (const oldRefreshId of owningRefreshes) {
        const oldRefresh = await db.query.caseRefreshes.findFirst({
          where: eq(caseRefreshes.id, oldRefreshId),
        });
        if (
          oldRefresh?.idempotencyKey ===
          `${command.patientId}:patient-resolution:${command.id}`
        )
          continue;
        const oldItems = await db
          .select()
          .from(caseRefreshItems)
          .where(
            and(
              eq(caseRefreshItems.refreshId, oldRefreshId),
              inArray(caseRefreshItems.workType, affected),
              inArray(caseRefreshItems.status, [
                "planned",
                "admitted",
                "queued",
                "blocked",
                "review_required",
                "retrying",
                ...(excluded ? ["failed" as const] : []),
              ]),
            ),
          );
        for (const item of oldItems) {
          const [updated] = await db
            .update(caseRefreshItems)
            .set({
              status: excluded ? "excluded" : "canceled",
              terminalReason: excluded
                ? `user_excluded:${command.id}`
                : `superseded_by_resolution:${command.id}`,
              completedAt: new Date(),
              revision: sql`${caseRefreshItems.revision} + 1`,
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(caseRefreshItems.id, item.id),
                eq(caseRefreshItems.revision, item.revision),
                sql`NOT EXISTS (SELECT 1 FROM ${llmJobs} j WHERE j.refresh_item_id = ${caseRefreshItems.id} AND j.status = 'processing')`,
              ),
            )
            .returning({ id: caseRefreshItems.id });
          if (updated) {
            await releaseAdmission(db, item.id, new Date());
            if (item.canonicalJobId)
              await cancelSupersededPendingJob(db, item.canonicalJobId);
            await db
              .update(clinicalReviewTasks)
              .set({
                status: "superseded",
                revision: sql`${clinicalReviewTasks.revision} + 1`,
                updatedAt: new Date(),
              })
              .where(
                and(
                  eq(clinicalReviewTasks.refreshItemId, item.id),
                  inArray(clinicalReviewTasks.status, ["open", "claimed"]),
                  sql`${clinicalReviewTasks.id} <> ${evidence.taskId ?? ""}`,
                ),
              );
            await db
              .update(patientAnalysisState)
              .set({
                currentness: excluded ? "excluded" : "stale",
                reasonCode: excluded ? "user_excluded" : "resolution_pending",
                revision: sql`${patientAnalysisState.revision} + 1`,
                updatedAt: new Date(),
              })
              .where(eq(patientAnalysisState.refreshItemId, item.id));
          }
        }
        // Repeated application settles a reservation even after a crash following cancellation.
        const canceled = await db
          .select()
          .from(caseRefreshItems)
          .where(
            and(
              eq(caseRefreshItems.refreshId, oldRefreshId),
              inArray(caseRefreshItems.terminalReason, [
                `user_excluded:${command.id}`,
                `superseded_by_resolution:${command.id}`,
              ]),
            ),
          );
        for (const item of canceled) {
          if (item.canonicalJobId)
            await cancelSupersededPendingJob(db, item.canonicalJobId);
          await releaseAdmission(db, item.id, new Date());
          if (item.paymentRecordId)
            await refundPaymentRecord(
              item.paymentRecordId,
              "patient_resolution_settled",
            );
        }
      }
      if (
        !excluded &&
        evidence.affectedWork?.includes("deep_search") &&
        decision.type === "regenerate" &&
        snapshotPhase?.snapshotId
      ) {
        const { regenerateHistoricalDeepSearch } = await import(
          "./patient-historical-deep-search.server"
        );
        await regenerateHistoricalDeepSearch(command, snapshotPhase.snapshotId);
      }
      if (!excluded) {
        const families = (evidence.affectedWork ?? []).filter(
          (family): family is CaseRefreshWorkType =>
            CASE_REFRESH_WORK_TYPES.includes(family as CaseRefreshWorkType),
        );
        if (families.length) {
          const receipt = await requestCaseRefresh({
            patientId: command.patientId,
            actorId: null,
            billingOwnerId: command.patientId,
            trigger: "document_change",
            requestedFamilies: families,
            snapshotId: snapshotPhase?.snapshotId ?? undefined,
            idempotencyKey: `patient-resolution:${command.id}`,
            reasonCode: "patient_resolution",
          });
          refreshId = receipt.refreshId;
        }
      }
    } else if (evidence.itemId && !evidence.sourceWasResolved) {
      await db
        .update(caseRefreshItems)
        .set({
          status: "planned",
          terminalReason: null,
          completedAt: null,
          revision: sql`${caseRefreshItems.revision} + 1`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(caseRefreshItems.id, evidence.itemId),
            eq(caseRefreshItems.status, "review_required"),
          ),
        );
    }
    if (refreshId) {
      await db
        .update(caseRefreshes)
        .set({
          status: "planned",
          completedAt: null,
          revision: sql`${caseRefreshes.revision} + 1`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(caseRefreshes.id, refreshId),
            inArray(caseRefreshes.status, ["waiting_for_review", "partial"]),
          ),
        );
      await getRuntimeEnv().CASE_REFRESH_QUEUE?.send({
        version: 1,
        type: "refresh_requested",
        eventId: crypto.randomUUID(),
        refreshId,
        occurredAt: Date.now(),
      });
    }
    await appendResolutionPhase(command.id, "work_resumed", {
      snapshotId: snapshotPhase?.snapshotId,
      refreshId,
    });
    workPhase = await getResolutionPhase(command.id, "work_resumed");
  }
  if (
    regenerateMtb &&
    evidence.itemId &&
    evidence.taskId &&
    (await waitingForMtbRegistration(
      command.id,
      evidence.itemId,
      evidence.taskId,
    ))
  )
    return;
  if (decision.type === "condition") {
    await db
      .update(clinicalReviewTasks)
      .set({
        status: "superseded",
        updatedAt: new Date(),
        revision: sql`${clinicalReviewTasks.revision} + 1`,
      })
      .where(
        and(
          eq(clinicalReviewTasks.patientId, command.patientId),
          inArray(clinicalReviewTasks.kind, [
            "condition_ambiguity",
            "missing_condition_evidence",
          ]),
          inArray(clinicalReviewTasks.status, ["open", "claimed"]),
          sql`${clinicalReviewTasks.id} <> ${evidence.taskId ?? ""}`,
          sql`${clinicalReviewTasks.inputFingerprint} LIKE '%:condition'`,
          sql`COALESCE(${clinicalReviewTasks.reasonCode}, '') NOT IN ('guideline_selection_required', 'guideline_analysis_missing', 'molecular_tumor_board_sources_missing', 'molecular_tumor_board_sources_unreadable')`,
        ),
      );
  }
  if (decision.type === "historical_only" && evidence.taskId) {
    const task = await db.query.clinicalReviewTasks.findFirst({
      where: eq(clinicalReviewTasks.id, evidence.taskId),
    });
    if (task)
      await db
        .update(patientAnalysisState)
        .set({
          currentness: "excluded",
          reasonCode: "historical_only",
          revision: sql`${patientAnalysisState.revision} + 1`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(patientAnalysisState.patientId, command.patientId),
            eq(
              patientAnalysisState.artifactProvenanceId,
              task.inputFingerprint,
            ),
            sql`${patientAnalysisState.currentness} <> 'refreshing'`,
          ),
        );
  }
  if (evidence.taskId && !command.issueId.startsWith("document:")) {
    await db
      .update(clinicalReviewTasks)
      .set({
        status: excluded || historicalOnly ? "excluded" : "resolved",
        resolution: command.decision,
        resolutionCode: decision.type,
        reviewerAuthority: command.reviewerAuthority,
        assignedTo: command.actorId,
        exclusionReason: excluded || historicalOnly ? decision.reason : null,
        resolvedAt: new Date(),
        revision: sql`${clinicalReviewTasks.revision} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(clinicalReviewTasks.id, evidence.taskId),
          eq(clinicalReviewTasks.patientId, command.patientId),
          eq(clinicalReviewTasks.revision, command.sourceRevision),
          inArray(
            clinicalReviewTasks.status,
            decision.type === "condition"
              ? ["open", "claimed", "resolved"]
              : ["open", "claimed"],
          ),
        ),
      );
  }
  recordPatientActionMetric(
    "patient_action.resolution.completed",
    { decision: decision.type, authority: command.reviewerAuthority },
    {
      count: 1,
      resumeLatencyMs: Math.max(0, Date.now() - command.createdAt.getTime()),
    },
  );
  await appendResolutionPhase(command.id, "complete", {
    snapshotId: snapshotPhase?.snapshotId,
    refreshId: workPhase?.refreshId,
  });
}

async function supersedeResolution(
  command: ResolutionCommand,
  evidence: ResolutionEvidence,
) {
  await appendResolutionPhase(command.id, "superseded");
  if (evidence.taskId && !command.issueId.startsWith("document:"))
    await db
      .update(clinicalReviewTasks)
      .set({
        status: "superseded",
        resolutionCode: "source_changed",
        updatedAt: new Date(),
        revision: sql`${clinicalReviewTasks.revision} + 1`,
      })
      .where(
        and(
          eq(clinicalReviewTasks.id, evidence.taskId),
          eq(clinicalReviewTasks.patientId, command.patientId),
          inArray(clinicalReviewTasks.status, ["open", "claimed"]),
        ),
      );
  await appendResolutionPhase(command.id, "complete");
}

async function applyEvidence(
  command: ResolutionCommand,
  decision: PatientDecision,
  documentId?: string,
) {
  if (decision.type === "condition") {
    const previous = await getPatientConditionDecision(
      db,
      command.patientId,
      true,
    );
    if (
      sameConditionDecision(
        previous,
        decision,
        command.actorId,
        command.reviewerAuthority,
      )
    )
      return;
    await db
      .insert(patientConditionDecisions)
      .values({
        id: command.id,
        patientId: command.patientId,
        label: decision.label,
        provenance: decision.provenance,
        sourceDocumentId: decision.sourceDocumentId ?? null,
        sourceJobId: decision.sourceJobId ?? null,
        reviewerAuthority: command.reviewerAuthority,
        actorId: command.actorId,
        supersedesDecisionId:
          previous?.id === command.id
            ? previous.supersedesDecisionId
            : previous?.id,
        createdAt: command.createdAt,
      })
      .onConflictDoNothing();
  } else if (decision.type === "document") {
    if (!documentId) throw new Error("document_reference_required");
    const { updateDocumentMarkdown } = await import(
      "./document-insights.server"
    );
    await updateDocumentMarkdown({
      documentId,
      patientId: command.patientId,
      actorId: command.actorId,
      markdown: decision.markdown,
      facts: decision.facts,
      manualReviewId: `manual:${command.id}`,
    });
  } else if (decision.type === "guideline") {
    await db
      .insert(userGuidelineSelections)
      .values({
        patientId: command.patientId,
        selectedGuidelineId: decision.guidelineId,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userGuidelineSelections.patientId,
        set: {
          selectedGuidelineId: decision.guidelineId,
          updatedAt: new Date(),
        },
      });
  } else if (
    decision.type === "exclude" &&
    documentId &&
    command.issueId.startsWith("document:")
  ) {
    // D1 batches are forbidden here. The archive itself is a durable
    // receipt; a lost acknowledgement resumes only its own task revision.
    const receipt = and(
      eq(documents.id, documentId),
      eq(documents.patientId, command.patientId),
      eq(documents.status, "archived"),
      eq(documents.statusVersion, command.sourceRevision + 1),
      eq(documents.lastResolutionCommandId, command.id),
    );
    const [archived] = await db
      .update(documents)
      .set({
        status: "archived",
        archivedAt: new Date(),
        statusVersion: sql`${documents.statusVersion} + 1`,
        lastResolutionCommandId: command.id,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(documents.id, documentId),
          eq(documents.patientId, command.patientId),
          eq(documents.statusVersion, command.sourceRevision),
          sql`${documents.status} <> 'archived'`,
        ),
      )
      .returning({ id: documents.id });
    if (!archived && !(await db.query.documents.findFirst({ where: receipt })))
      throw new ResolutionSourceChangedError("document_source_changed");
    const { taskId, taskRevision } = JSON.parse(
      command.evidenceReferences,
    ) as ResolutionEvidence;
    if (!taskId || taskRevision === undefined) return;
    await db
      .update(clinicalReviewTasks)
      .set({
        status: "excluded",
        resolution: command.decision,
        resolutionCode: "exclude",
        reviewerAuthority: command.reviewerAuthority,
        assignedTo: command.actorId,
        exclusionReason: decision.reason,
        resolvedAt: new Date(),
        updatedAt: new Date(),
        revision: sql`${clinicalReviewTasks.revision} + 1`,
      })
      .where(
        and(
          eq(clinicalReviewTasks.patientId, command.patientId),
          eq(clinicalReviewTasks.id, taskId),
          eq(clinicalReviewTasks.revision, taskRevision),
          sql`EXISTS (SELECT 1 FROM ${documents} WHERE ${receipt})`,
          eq(clinicalReviewTasks.kind, "document_review"),
          inArray(clinicalReviewTasks.status, ["open", "claimed", "resolved"]),
          sql`(${clinicalReviewTasks.sourceDocumentId} = ${documentId} OR EXISTS (SELECT 1 FROM json_each(${clinicalReviewTasks.evidenceReferences}) ref WHERE ref.value = ${documentId} OR CASE WHEN ref.type = 'object' THEN COALESCE(json_extract(ref.value, '$.documentId'), json_extract(ref.value, '$.sourceDocumentId')) END = ${documentId}))`,
        ),
      );
  }
}

export async function resumePatientResolutionById(id: string) {
  const command = await db.query.patientResolutionCommands.findFirst({
    where: and(
      eq(patientResolutionCommands.id, id),
      inArray(patientResolutionCommands.commandKind, ["resolve", "retry"]),
    ),
  });
  if (command) await applyPatientResolutionCommand(command);
}

export async function pendingPatientResolutionIds(limit = 25) {
  const kv = getRuntimeEnv().APP_KV;
  let cursor: { time: number; id: string } | null = null;
  try {
    const stored = await kv?.get("patient-resolution-reconcile-cursor");
    if (stored) cursor = JSON.parse(stored);
  } catch {
    /* A cursor is only a scanning optimization. */
  }
  const load = (after: typeof cursor) =>
    db
      .select({
        id: patientResolutionCommands.id,
        createdAt: patientResolutionCommands.createdAt,
      })
      .from(patientResolutionCommands)
      .where(
        and(
          inArray(patientResolutionCommands.commandKind, ["resolve", "retry"]),
          sql`NOT EXISTS (SELECT 1 FROM ${patientResolutionPhases} p WHERE p.command_id = ${patientResolutionCommands.id} AND p.phase = 'complete')`,
          after
            ? sql`(${patientResolutionCommands.createdAt} > ${after.time} OR (${patientResolutionCommands.createdAt} = ${after.time} AND ${patientResolutionCommands.id} > ${after.id}))`
            : undefined,
        ),
      )
      .orderBy(
        patientResolutionCommands.createdAt,
        patientResolutionCommands.id,
      )
      .limit(limit);
  let pending = await load(cursor);
  if (!pending.length && cursor) pending = await load(null);
  const last = pending.at(-1);
  if (last)
    await kv?.put(
      "patient-resolution-reconcile-cursor",
      JSON.stringify({
        time: Math.floor(last.createdAt.getTime() / 1000),
        id: last.id,
      }),
    );
  return pending.map((row) => row.id);
}

export async function resumePatientResolutionCommands(limit = 25) {
  let completed = 0;
  for (const id of await pendingPatientResolutionIds(limit)) {
    try {
      await resumePatientResolutionById(id);
      if (await getResolutionPhase(id, "complete")) completed++;
    } catch {
      /* Remains durable and visible as pending. */
    }
  }
  return completed;
}
