import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, eq, inArray, sql } from "drizzle-orm";
import type {
  ClinicalReviewReceipt,
  ResolveClinicalReviewCommand,
} from "~/lib/case-refresh/types";
import { db } from "~/lib/database/db.server";
import {
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewEvents,
  clinicalReviewTasks,
  patientAnalysisState,
} from "~/lib/database/schema";
import { getPatientActionDetails } from "./patient-action-queries.server";
import { resolvePatientAction } from "./patient-action-resolution.server";
import { resolvePatientWorkspaceAccessForActor } from "./patient-workspace-access.server";

async function resolveLegacyGuidedReview(
  task: typeof clinicalReviewTasks.$inferSelect,
  command: ResolveClinicalReviewCommand,
): Promise<ClinicalReviewReceipt> {
  const details = await getPatientActionDetails(
    task.patientId,
    command.actorId,
    `review:${task.id}`,
  );
  await resolvePatientAction({
    patientId: task.patientId,
    actorId: command.actorId,
    issueId: details.issue.id,
    expectedRevision: command.expectedRevision,
    sourceFingerprint: details.issue.fingerprint,
    idempotencyKey: `legacy-review:${task.id}:${command.expectedRevision}`,
    decision: JSON.parse(command.resolution ?? "{}"),
  });
  const applied = await db.query.clinicalReviewTasks.findFirst({
    where: eq(clinicalReviewTasks.id, task.id),
  });
  return {
    taskId: task.id,
    status: applied?.status === "resolved" ? "resolved" : "open",
    revision: applied?.revision ?? task.revision,
    refreshId: task.refreshId,
    refreshItemId: task.refreshItemId,
  };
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
  const reviewerAccess = await resolvePatientWorkspaceAccessForActor(
    command.actorId,
    task.patientId,
  );
  if (!reviewerAccess.capabilities["review.resolve"])
    throw new Response(null, {
      status: reviewerAccess.effectiveAccess === "none" ? 404 : 403,
    });

  if (command.action === "resolve") {
    if (!command.resolution)
      throw new Response("guided_decision_required", { status: 422 });
    return resolveLegacyGuidedReview(task, command);
  }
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
      command.action === "exclude" ? "excluded" : "review_required";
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
          command.action === "exclude" ? "excluded" : "review_required",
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
