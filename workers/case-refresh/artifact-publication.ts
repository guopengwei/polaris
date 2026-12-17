import type { getWorkerDb } from "@workers/shared/database";
import { and, eq, inArray, sql } from "drizzle-orm";
import { selectedResultReleaseIds } from "~/lib/case-refresh/release";
import type { CaseRefreshWorkType } from "~/lib/case-refresh/types";
import { getWorkloadDefinition } from "~/lib/case-refresh/workloads";
import {
  analysisArtifactProvenance,
  type caseRefreshes,
  type caseRefreshItems,
  llmJobs,
  patientAnalysisState,
  releaseContracts,
} from "~/lib/database/schema";

type WorkerDb = ReturnType<typeof getWorkerDb>;

export async function publishArtifact(
  db: WorkerDb,
  input: {
    item: typeof caseRefreshItems.$inferSelect;
    workType: CaseRefreshWorkType;
    refresh: typeof caseRefreshes.$inferSelect;
    job: typeof llmJobs.$inferSelect;
    resultArtifactId: string | null;
    occurredAt: Date;
  },
): Promise<"promoted" | "superseded" | "no_longer_selected"> {
  const workType = input.workType;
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
  // Keep the validated report identity available for the PDF worker's completion
  // notification, including older executions which didn't record a result ref.
  if (input.job.resultRef !== resultArtifactId || input.job.pdfKey !== pdfKey) {
    await db
      .update(llmJobs)
      .set({ resultRef: resultArtifactId, pdfKey, updatedAt: input.occurredAt })
      .where(eq(llmJobs.id, input.job.id));
  }
  if (definition.requiresPdf && (!pdfKey || pdfKey === "failed"))
    throw new Error("case_refresh_pdf_pending");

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

  const selectedHead = sql`EXISTS (SELECT 1 FROM patient_snapshot_selection head
    WHERE head.patient_id=${input.refresh.patientId}
      AND head.dirty=0 AND head.snapshot_id=${input.refresh.snapshotId})`;
  const permittedRelease = inArray(
    sql<string>`${input.refresh.releaseSetId}`,
    selectedResultReleaseIds(db),
  );
  const [promoted] = await db
    .update(patientAnalysisState)
    .set({
      currentness: "current",
      artifactProvenanceId: provenance.id,
      artifactId: resultArtifactId,
      refreshId: input.refresh.id,
      refreshItemId: input.item.id,
      snapshotId: input.refresh.snapshotId,
      releaseSetId: input.refresh.releaseSetId,
      reasonCode: null,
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
        permittedRelease,
        selectedHead,
        sql`EXISTS (SELECT 1 FROM case_refresh_items i WHERE i.id=${input.item.id} AND i.revision=${input.item.revision} AND i.status IN ('planned','admitted','queued','running','retrying'))`,
      ),
    )
    .returning({ id: patientAnalysisState.id });
  if (promoted) return "promoted";

  // Recheck and mark only the still-selected old work. A concurrent successor
  // may already own this slot; never overwrite it or advance its revision.
  const [staled] = await db
    .update(patientAnalysisState)
    .set({
      currentness: "stale",
      reasonCode: sql`CASE WHEN NOT ${permittedRelease}
      THEN 'release_contract_changed' ELSE 'patient_snapshot_changed' END`,
      revision: sql`${patientAnalysisState.revision}+1`,
      updatedAt: input.occurredAt,
    })
    .where(
      and(
        eq(patientAnalysisState.patientId, input.refresh.patientId),
        eq(patientAnalysisState.reportFamily, workType),
        eq(patientAnalysisState.refreshItemId, input.item.id),
        inArray(patientAnalysisState.currentness, [
          "current",
          "stale",
          "refreshing",
        ]),
        sql`(NOT ${selectedHead} OR NOT ${permittedRelease})`,
      ),
    )
    .returning({ id: patientAnalysisState.id });
  if (staled) return "superseded";
  const selected = await db.query.patientAnalysisState.findFirst({
    where: and(
      eq(patientAnalysisState.patientId, input.refresh.patientId),
      eq(patientAnalysisState.reportFamily, workType),
      eq(patientAnalysisState.refreshItemId, input.item.id),
      inArray(patientAnalysisState.currentness, [
        "current",
        "stale",
        "refreshing",
      ]),
    ),
  });
  if (!selected) return "no_longer_selected";
  if (
    selected.currentness === "current" &&
    selected.artifactProvenanceId === provenance.id
  )
    return "promoted";
  throw new Error("case_refresh_projection_retry");
}
