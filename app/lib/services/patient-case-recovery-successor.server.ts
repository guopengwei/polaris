import { and, eq, inArray } from "drizzle-orm";
import type { CaseRefreshWorkType } from "~/lib/case-refresh/types";
import { db } from "~/lib/database/db.server";
import {
  caseRefreshDependencies,
  caseRefreshItems,
} from "~/lib/database/schema";
import { requestCaseRefresh } from "./case-refresh.server";
import {
  appendResolutionPhase,
  type ResolutionCommand,
} from "./patient-action-commands.server";

export async function resumeCaseRecoverySuccessor(
  command: ResolutionCommand,
  source: typeof caseRefreshItems.$inferSelect,
  billingOwnerId: string,
  snapshotId: string,
) {
  const edges = await db
    .select()
    .from(caseRefreshDependencies)
    .where(eq(caseRefreshDependencies.refreshId, source.refreshId));
  const descendants = new Set([source.id]);
  for (let pass = 0; pass < edges.length; pass++)
    for (const edge of edges)
      if (descendants.has(edge.prerequisiteItemId))
        descendants.add(edge.itemId);
  const dependents = await db
    .select()
    .from(caseRefreshItems)
    .where(
      and(
        inArray(caseRefreshItems.id, [...descendants]),
        inArray(caseRefreshItems.status, ["blocked", "failed"]),
      ),
    )
    .then((rows) =>
      rows.filter(
        (item) =>
          item.id === source.id ||
          item.status === "blocked" ||
          item.terminalReason === "prerequisite_failed",
      ),
    );
  const families = [
    ...new Set([source.workType, ...dependents.map((item) => item.workType)]),
  ] as CaseRefreshWorkType[];
  const receipt = await requestCaseRefresh({
    patientId: command.patientId,
    actorId: null,
    billingOwnerId,
    trigger: "document_change",
    requestedFamilies: families,
    snapshotId,
    idempotencyKey: `patient-recovery:${command.id}`,
    reasonCode: "patient_recovery",
  });
  await appendResolutionPhase(command.id, "work_resumed", {
    snapshotId,
    refreshId: receipt.refreshId,
  });
  await appendResolutionPhase(command.id, "complete", {
    snapshotId,
    refreshId: receipt.refreshId,
  });
  return {
    refreshId: receipt.refreshId,
    itemId: source.id,
    retryId: command.id,
  };
}
