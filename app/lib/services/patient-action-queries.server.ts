import { extractGuidelineRecommendations } from "@workers/guideline/recommendations";
import { getR2Binding } from "@workers/shared/bindings";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  analysisArtifactProvenance,
  biomarkerResults,
  caseRefreshDependencies,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
  documentEntities,
  documentInsights,
  documents,
  guidelineJobs,
  llmJobs,
  patientAnalysisState,
  patientResolutionCommands,
  patientResolutionPhases,
  timelineEvents,
} from "~/lib/database/schema";
import { readInsightTextArtifacts } from "~/lib/documents/insight-artifacts";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { NCCN_GUIDELINE_IDS } from "~/lib/guidelines/nccn-ids";
import type { PatientAction, PatientActions } from "~/lib/patient-actions";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";
import {
  classifyActionDocument,
  classifyReviewTask,
  documentReferences,
} from "./patient-action-classification";
import { recordPatientActionMetric } from "./patient-action-metrics.server";
import { getNextPatientRetryTime } from "./patient-recovery-lineage.server";
import { getPatientPdfActions } from "./patient-report-actions-read.server";
import { resolvePatientWorkspaceAccessForActor } from "./patient-workspace-access.server";

export async function getPatientActions(
  patientId: string,
  actorId: string,
): Promise<PatientActions> {
  const access = await resolvePatientWorkspaceAccessForActor(
    actorId,
    patientId,
  );
  if (!access.capabilities["clinical-report.read"])
    throw new Response(null, {
      status: access.effectiveAccess === "none" ? 404 : 403,
    });
  const [openTasks, recentTasks, records, items, edges, latestSnapshot] =
    await Promise.all([
      db
        .select()
        .from(clinicalReviewTasks)
        .where(
          and(
            eq(clinicalReviewTasks.patientId, patientId),
            inArray(clinicalReviewTasks.status, ["open", "claimed"]),
          ),
        )
        .orderBy(desc(clinicalReviewTasks.createdAt), clinicalReviewTasks.id),
      db
        .select()
        .from(clinicalReviewTasks)
        .where(
          and(
            eq(clinicalReviewTasks.patientId, patientId),
            inArray(clinicalReviewTasks.status, ["resolved", "excluded"]),
          ),
        )
        .orderBy(desc(clinicalReviewTasks.updatedAt), clinicalReviewTasks.id)
        .limit(50),
      db
        .select()
        .from(documents)
        .where(
          and(
            eq(documents.patientId, patientId),
            sql`(${documents.status} IN ('manual_review', 'failed') OR (${documents.status} = 'ready' AND EXISTS (SELECT 1 FROM ${documentInsights} i WHERE i.document_id = ${documents.id} AND CASE WHEN json_valid(i.insight_metadata) THEN json_extract(i.insight_metadata, '$.manualOverride') END = 1 AND i.rowid = (SELECT rowid FROM document_insights latest WHERE latest.document_id = ${documents.id} ORDER BY latest.updated_at DESC, latest.rowid DESC LIMIT 1))))`,
          ),
        ),
      db
        .select({ item: caseRefreshItems, refresh: caseRefreshes })
        .from(caseRefreshItems)
        .innerJoin(
          caseRefreshes,
          eq(caseRefreshItems.refreshId, caseRefreshes.id),
        )
        .where(eq(caseRefreshes.patientId, patientId))
        .orderBy(
          caseRefreshes.createdAt,
          sql`case_refreshes.rowid`,
          caseRefreshItems.sequence,
        ),
      db
        .select({
          itemId: caseRefreshDependencies.itemId,
          prerequisiteItemId: caseRefreshDependencies.prerequisiteItemId,
        })
        .from(caseRefreshDependencies)
        .innerJoin(
          caseRefreshes,
          eq(caseRefreshes.id, caseRefreshDependencies.refreshId),
        )
        .where(eq(caseRefreshes.patientId, patientId)),
      getLatestPatientSnapshot(db, patientId),
    ]);
  const newestByFamily = new Map<string, (typeof items)[number]>();
  for (const row of items) newestByFamily.set(row.item.workType, row);
  const states = await db
    .select()
    .from(patientAnalysisState)
    .where(eq(patientAnalysisState.patientId, patientId));
  const authorizedFamilies = new Set(
    [...newestByFamily.values()]
      .filter(
        ({ item, refresh }) =>
          !["failed", "excluded", "canceled", "not_applicable"].includes(
            item.status,
          ) &&
          !["excluded", "canceled"].includes(refresh.status) &&
          (!["succeeded", "cached"].includes(item.status) ||
            !states.some(
              (state) =>
                state.reportFamily === item.workType &&
                ["failed", "excluded"].includes(state.currentness),
            )),
      )
      .map(({ item }) => item.workType),
  );
  const downstream = new Map<string, string[]>();
  const upstream = new Map<string, string[]>();
  for (const edge of edges) {
    const children = downstream.get(edge.prerequisiteItemId) ?? [];
    children.push(edge.itemId);
    downstream.set(edge.prerequisiteItemId, children);
    const parents = upstream.get(edge.itemId) ?? [];
    parents.push(edge.prerequisiteItemId);
    upstream.set(edge.itemId, parents);
  }
  function traversal(adjacency: Map<string, string[]>) {
    const cache = new Map<string, Set<string>>();
    return (start: string) => {
      const cached = cache.get(start);
      if (cached) return cached;
      const visited = new Set<string>();
      const pending = [...(adjacency.get(start) ?? [])];
      for (let i = 0; i < pending.length; i++) {
        const id = pending[i];
        if (!id || visited.has(id)) continue;
        visited.add(id);
        for (const next of adjacency.get(id) ?? []) pending.push(next);
      }
      cache.set(start, visited);
      return visited;
    };
  }
  const upstreamOf = traversal(upstream);
  const downstreamOf = traversal(downstream);
  const descendants = (itemId: string) => {
    const ids = downstreamOf(itemId);
    return [
      ...new Set(
        items
          .filter(
            ({ item }) =>
              (item.id === itemId || ids.has(item.id)) &&
              authorizedFamilies.has(item.workType),
          )
          .map(({ item }) => item.workType),
      ),
    ];
  };
  const issues: PatientAction[] = [];
  const documentIssueIds = new Set<string>();
  const now = new Date();
  let conditionRepresented = false;
  for (const task of [...openTasks, ...recentTasks]) {
    if (task.status === "superseded") continue;
    const sourceDocumentIds = task.sourceDocumentId
      ? [task.sourceDocumentId]
      : documentReferences(task.evidenceReferences);
    const doc = sourceDocumentIds[0]
      ? await db.query.documents.findFirst({
          where: and(
            eq(documents.id, sourceDocumentIds[0]),
            eq(documents.patientId, patientId),
          ),
        })
      : undefined;
    const relatedItem = items.find(
      ({ item }) => item.id === task.refreshItemId,
    )?.item;
    const documentInsight =
      task.kind === "document_review" && doc
        ? await db.query.documentInsights.findFirst({
            where: eq(documentInsights.documentId, doc.id),
            orderBy: [desc(documentInsights.updatedAt), sql`rowid DESC`],
          })
        : undefined;
    const { open, reasonCode, technical, kind, group } = classifyReviewTask(
      task,
      doc,
      documentInsight,
      relatedItem?.terminalReason,
    );
    if (task.kind === "document_review" && doc) {
      if (
        doc.status === "failed" ||
        (technical && !open) ||
        documentIssueIds.has(doc.id)
      )
        continue;
      documentIssueIds.add(doc.id);
    }
    if (kind === "condition" && open) {
      if (conditionRepresented) continue;
      conditionRepresented = true;
    }
    const provenance =
      task.kind === "migration_ambiguity"
        ? await db.query.analysisArtifactProvenance.findFirst({
            where: and(
              eq(analysisArtifactProvenance.id, task.inputFingerprint),
              eq(analysisArtifactProvenance.patientId, patientId),
            ),
          })
        : undefined;
    const fingerprint = await sha256Hex(
      JSON.stringify({
        task: task.inputFingerprint,
        revision: task.revision,
        snapshot: latestSnapshot?.id,
        documentVersion: doc?.statusVersion,
      }),
    );
    const retryAt =
      technical && doc
        ? await getNextPatientRetryTime(patientId, `document:${doc.id}`, now)
        : null;
    issues.push({
      id:
        task.kind === "document_review" && doc
          ? `document:${doc.id}`
          : `review:${task.id}`,
      kind,
      reasonCode,
      group,
      revision:
        task.kind === "document_review" && doc
          ? doc.statusVersion
          : task.revision,
      fingerprint,
      affectedWork: provenance
        ? [provenance.reportFamily]
        : kind === "condition" && task.inputFingerprint.endsWith(":condition")
          ? items
              .filter(
                ({ item, refresh }) =>
                  refresh.id === task.refreshId &&
                  authorizedFamilies.has(item.workType) &&
                  [
                    "guideline_recommendation",
                    "guideline_analysis",
                    "second_opinion",
                  ].includes(item.workType),
              )
              .map(({ item }) => item.workType)
          : task.refreshItemId
            ? descendants(task.refreshItemId)
            : task.kind === "document_review"
              ? [...authorizedFamilies]
              : [],
      sourceDocumentIds,
      sourceDocumentTitle:
        task.kind === "document_review" ? (doc?.title ?? null) : undefined,
      excluded:
        task.status === "excluded" ||
        task.resolutionCode === "historical_only" ||
        doc?.status === "archived",
      taskId: task.id,
      itemId: task.refreshItemId,
      refreshId: task.refreshId,
      canResolve:
        (open ||
          (task.status === "resolved" &&
            (kind === "condition" ||
              (kind === "document" && doc?.status === "ready")))) &&
        access.capabilities["review.resolve"] &&
        (kind !== "configuration" || Boolean(doc)),
      canRetry:
        open && kind === "failure" && access.capabilities["analysis.recover"],
      canExclude:
        (open || (kind === "document" && doc?.status === "ready")) &&
        access.capabilities["review.resolve"],
      nextRetryAt: retryAt && retryAt > now ? retryAt.toISOString() : null,
      cost: 0,
    });
  }
  for (const record of records) {
    if (documentIssueIds.has(record.id)) continue;
    const insight = await db.query.documentInsights.findFirst({
      where: eq(documentInsights.documentId, record.id),
      orderBy: [desc(documentInsights.updatedAt), sql`rowid DESC`],
    });
    const { reason, retryable, kind, group } = classifyActionDocument(
      record.status,
      insight,
    );
    const retryAt = retryable
      ? await getNextPatientRetryTime(patientId, `document:${record.id}`, now)
      : null;
    issues.push({
      id: `document:${record.id}`,
      kind,
      reasonCode: reason,
      group,
      revision: record.statusVersion,
      fingerprint: await sha256Hex(
        JSON.stringify({
          documentId: record.id,
          version: record.statusVersion,
          insight: insight?.updatedAt,
          snapshot: latestSnapshot?.id,
        }),
      ),
      affectedWork: [...authorizedFamilies],
      sourceDocumentIds: [record.id],
      sourceDocumentTitle: record.title,
      canResolve: access.capabilities["review.resolve"],
      canRetry: retryable && access.capabilities["analysis.recover"],
      canExclude: access.capabilities["review.resolve"],
      nextRetryAt: retryAt && retryAt > now ? retryAt.toISOString() : null,
      cost: 0,
      taskId: null,
      itemId: null,
      refreshId: null,
    });
  }
  for (const { item, refresh } of newestByFamily.values()) {
    if (
      item.status !== "failed" ||
      item.terminalReason === "prerequisite_failed" ||
      ["excluded", "canceled"].includes(refresh.status)
    )
      continue;
    // Review tasks representing exhausted trials point to the same execution.
    const represented = issues.find(
      (issue) => issue.itemId === item.id && issue.kind === "failure",
    );
    if (represented) issues.splice(issues.indexOf(represented), 1);
    const job = item.canonicalJobId
      ? await db.query.llmJobs.findFirst({
          where: eq(llmJobs.id, item.canonicalJobId),
        })
      : undefined;
    const next = await getNextPatientRetryTime(
      patientId,
      `failure:${item.id}`,
      now,
      job?.providerRetryAt,
    );
    issues.push({
      id: `failure:${item.id}`,
      kind: "failure",
      reasonCode: item.failureCode ?? "generation_failed",
      group: "service",
      revision: item.revision,
      fingerprint: `${refresh.snapshotId}:${item.id}:${item.revision}:${latestSnapshot?.id ?? ""}`,
      affectedWork: descendants(item.id),
      sourceDocumentIds: [],
      canResolve: false,
      canRetry:
        access.capabilities["analysis.recover"] &&
        (Boolean(item.canonicalJobId) ||
          item.terminalReason === "dispatch_exhausted") &&
        refresh.reasonCode !== "operator_paused",
      canExclude: access.capabilities["review.resolve"],
      nextRetryAt: next > now ? next.toISOString() : null,
      cost: 0,
      taskId: null,
      itemId: item.id,
      refreshId: refresh.id,
    });
  }
  for (const issue of issues) {
    if (issue.kind !== "dependency" || !issue.itemId) continue;
    const ancestors = upstreamOf(issue.itemId);
    const root = issues.find(
      (candidate) =>
        candidate.group !== "resolved" &&
        candidate.itemId &&
        ancestors.has(candidate.itemId),
    );
    if (root) {
      issue.prerequisiteIssueId = root.id;
      issue.canResolve = false;
    }
  }
  issues.push(
    ...(await getPatientPdfActions(
      patientId,
      access.capabilities["analysis.recover"],
    )),
  );
  const pendingCommands = await db
    .select()
    .from(patientResolutionCommands)
    .where(
      and(
        eq(patientResolutionCommands.patientId, patientId),
        inArray(patientResolutionCommands.commandKind, ["resolve", "retry"]),
        sql`NOT EXISTS (SELECT 1 FROM ${patientResolutionPhases} p WHERE p.command_id = ${patientResolutionCommands.id} AND p.phase = 'complete')`,
      ),
    );
  for (const command of pendingCommands) {
    const issue = issues.find((issue) => issue.id === command.issueId);
    if (issue) {
      issue.pendingApplication = true;
      issue.group = "input";
      issue.canResolve = false;
      issue.canRetry = false;
      issue.canExclude = false;
    } else {
      const evidence = JSON.parse(command.evidenceReferences) as {
        sourceDocumentIds?: string[];
        affectedWork?: string[];
        taskId?: string;
        itemId?: string;
        refreshId?: string;
      };
      issues.push({
        id: command.issueId,
        kind: command.issueId.startsWith("document:")
          ? "document"
          : command.commandKind === "retry"
            ? "failure"
            : "condition",
        reasonCode: "resolution_pending",
        group: "input",
        revision: command.sourceRevision,
        fingerprint: command.sourceFingerprint,
        affectedWork: evidence.affectedWork ?? [],
        sourceDocumentIds: evidence.sourceDocumentIds ?? [],
        taskId: evidence.taskId ?? null,
        itemId: evidence.itemId ?? null,
        refreshId: evidence.refreshId ?? null,
        canResolve: false,
        canRetry: false,
        canExclude: false,
        cost: 0,
        nextRetryAt: null,
        pendingApplication: true,
      });
    }
  }
  const counts = { input: 0, service: 0, resolved: 0, total: 0 };
  for (const issue of issues) counts[issue.group]++;
  counts.total = counts.input + counts.service;
  const openDates = openTasks
    .filter((task) => ["open", "claimed"].includes(task.status))
    .map((task) => task.createdAt.getTime());
  const stuck = new Set(
    items
      .filter(({ refresh }) => refresh.status === "running")
      .map(({ refresh }) => refresh.id),
  );
  for (const { item } of items)
    if (
      ["planned", "admitted", "queued", "running", "retrying"].includes(
        item.status,
      )
    )
      stuck.delete(item.refreshId);
  recordPatientActionMetric(
    "patient_action.read",
    {},
    {
      unresolved: counts.total,
      oldestAgeSeconds: openDates.length
        ? Math.max(0, (Date.now() - Math.min(...openDates)) / 1000)
        : 0,
      processingWithoutExecutableWork: stuck.size,
    },
  );
  return {
    patientId,
    issues,
    counts,
    signature: await sha256Hex(JSON.stringify(issues)),
  };
}

export async function getPatientActionDetails(
  patientId: string,
  actorId: string,
  issueId: string,
) {
  const actions = await getPatientActions(patientId, actorId);
  const issue = actions.issues.find((issue) => issue.id === issueId);
  if (!issue) throw new Response(null, { status: 404 });
  const snapshot = await getLatestPatientSnapshot(db, patientId);
  const evidenceIds = new Set(issue.sourceDocumentIds);
  const metadata = parsePatientSnapshotMetadata(snapshot?.metadata);
  for (const candidate of metadata?.conditionCandidates ?? [])
    evidenceIds.add(candidate.sourceDocumentId);
  if (issue.kind === "condition" && evidenceIds.size === 0) {
    const patientRecords = await db
      .select({ id: documents.id })
      .from(documents)
      .where(eq(documents.patientId, patientId))
      .limit(30);
    for (const record of patientRecords) evidenceIds.add(record.id);
  }
  const evidence = await Promise.all(
    [...evidenceIds].slice(0, 30).map(async (documentId) => {
      const document = await db.query.documents.findFirst({
        where: and(
          eq(documents.id, documentId),
          eq(documents.patientId, patientId),
        ),
      });
      if (!document) return null;
      const [insight, entities] = await Promise.all([
        db.query.documentInsights.findFirst({
          where: eq(documentInsights.documentId, document.id),
          orderBy: [desc(documentInsights.updatedAt), sql`rowid DESC`],
        }),
        db
          .select()
          .from(documentEntities)
          .where(eq(documentEntities.documentId, document.id)),
      ]);
      const text = insight
        ? await readInsightTextArtifacts({ r2: getR2Binding(), insight }).catch(
            () => ({ markdown: null, extractedText: null }),
          )
        : null;
      return {
        documentId: document.id,
        title: document.title,
        status: document.status,
        documentDate: document.documentDate,
        contentType: document.contentType,
        labResults: (
          await db
            .select()
            .from(biomarkerResults)
            .where(eq(biomarkerResults.documentId, document.id))
        ).map((row) =>
          row.resultType === "numeric" && row.value !== null
            ? {
                reviewId: row.id,
                type: "numeric" as const,
                name: row.biomarker,
                value: row.value,
                unit: row.unit ?? "",
                observedAt: row.observedAt ?? "",
                ...(row.referenceMin !== null
                  ? { referenceMin: row.referenceMin }
                  : {}),
                ...(row.referenceMax !== null
                  ? { referenceMax: row.referenceMax }
                  : {}),
              }
            : {
                reviewId: row.id,
                type: "qualitative" as const,
                name: row.biomarker,
                value: row.stringValue ?? String(row.value ?? ""),
                observedAt: row.observedAt ?? "",
              },
        ),
        timelineEvents: (
          await db
            .select()
            .from(timelineEvents)
            .where(eq(timelineEvents.documentId, document.id))
        ).map((row) => ({
          reviewId: row.id,
          eventType: row.eventType,
          eventDate: row.eventDate ?? "",
          title: row.title,
          description: row.description ?? "",
        })),
        sourceJobId: insight?.jobId ?? null,
        text: text?.markdown ?? text?.extractedText ?? "",
        summary: insight?.summary ?? "",
        entities: entities.map((entity) => ({
          kind: entity.entityType,
          value: entity.value,
        })),
      };
    }),
  );
  const recommendation =
    issue.kind === "guideline"
      ? await db.query.guidelineJobs.findFirst({
          where: and(
            eq(guidelineJobs.patientId, patientId),
            eq(guidelineJobs.type, "recommendation"),
            eq(guidelineJobs.contextHash, snapshot?.inputHash ?? ""),
            eq(guidelineJobs.status, "completed"),
          ),
          orderBy: [desc(guidelineJobs.updatedAt)],
        })
      : undefined;
  let recommendations = NCCN_GUIDELINE_IDS.map((guidelineId) => ({
    guidelineId,
  }));
  if (recommendation?.result) {
    try {
      const candidates = extractGuidelineRecommendations(
        JSON.parse(recommendation.result),
        NCCN_GUIDELINE_IDS,
        5,
      );
      if (candidates.length) recommendations = candidates;
    } catch {
      /* Keep the catalog available when the model could not decide. */
    }
  }
  const draft = await db.query.patientResolutionCommands.findFirst({
    where: and(
      eq(patientResolutionCommands.patientId, patientId),
      eq(patientResolutionCommands.issueId, issueId),
      eq(patientResolutionCommands.actorId, actorId),
      eq(patientResolutionCommands.commandKind, "draft"),
    ),
    orderBy: [desc(patientResolutionCommands.createdAt), sql`rowid DESC`],
  });
  return {
    issue,
    snapshotId: snapshot?.id ?? null,
    condition: metadata?.condition ?? null,
    candidates: metadata?.conditionCandidates ?? [],
    evidence: evidence.filter((record) => record !== null),
    recommendations:
      issue.kind === "guideline"
        ? JSON.stringify(recommendations)
        : (recommendation?.result ?? null),
    draft: draft
      ? {
          decision: draft.decision,
          revision: draft.sourceRevision,
          fingerprint: draft.sourceFingerprint,
        }
      : null,
  };
}
