import { eq } from "drizzle-orm";
import type {
  ClinicalReviewReceipt,
  ResolveClinicalReviewCommand,
} from "~/lib/case-refresh/types";
import { db } from "~/lib/database/db.server";
import { clinicalReviewTasks } from "~/lib/database/schema";
import {
  getPatientActionDetails,
  resolvePatientAction,
} from "./patient-actions.server";
export async function resolveLegacyGuidedReview(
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
