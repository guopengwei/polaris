import { and, eq } from "drizzle-orm";
import { mtbReviewFingerprint } from "~/lib/case-refresh/execution";
import { db } from "~/lib/database/db.server";
import {
  caseRefreshEvents,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
} from "~/lib/database/schema";
import type { ResolutionCommand } from "./patient-action-commands.server";

/** No owner registered for an unreadable input. Keep the original reservation
 * and advance only its execution identity. The event and claim commit together
 * in migration 0106, including across concurrent clicks and lost receipts. */
export async function claimMtbRegeneration(
  command: ResolutionCommand,
  itemId: string,
  snapshotId: string,
) {
  const eventId = `regenerate:${command.id}`;
  const [target] = await db
    .select({ item: caseRefreshItems, refresh: caseRefreshes })
    .from(caseRefreshItems)
    .innerJoin(caseRefreshes, eq(caseRefreshes.id, caseRefreshItems.refreshId))
    .where(
      and(
        eq(caseRefreshes.patientId, command.patientId),
        eq(caseRefreshes.snapshotId, snapshotId),
        eq(caseRefreshItems.id, itemId),
        eq(caseRefreshItems.workType, "molecular_tumor_board"),
      ),
    );
  // Changed input belongs to a new parent rather than another generation.
  if (!target) return false;
  const now = new Date();
  await db
    .insert(caseRefreshEvents)
    .values({
      eventId,
      refreshId: target.refresh.id,
      refreshItemId: itemId,
      actorId: command.actorId,
      eventType: "mtb_regeneration_requested",
      fromState: "review_required",
      toState: "retrying",
      revision: target.item.revision,
      occurredAt: command.createdAt,
      acceptedAt: now,
    })
    .onConflictDoNothing();
  return true;
}

export async function waitingForMtbRegistration(
  commandId: string,
  itemId: string,
  taskId: string,
) {
  const receipt = await db.query.caseRefreshEvents.findFirst({
    where: eq(caseRefreshEvents.eventId, `regenerate:${commandId}`),
  });
  if (!receipt) return false;
  const item = await db.query.caseRefreshItems.findFirst({
    where: eq(caseRefreshItems.id, itemId),
  });
  if (!item || item.canonicalJobId) return false;
  // A newly opened issue or a terminal outcome must remain visible, rather
  // than treating a delivery receipt alone as successful recovery.
  if (item.status === "review_required") {
    const review = await db.query.clinicalReviewTasks.findFirst({
      where: and(
        eq(clinicalReviewTasks.refreshItemId, itemId),
        eq(clinicalReviewTasks.status, "open"),
        eq(
          clinicalReviewTasks.inputFingerprint,
          mtbReviewFingerprint(item.id, item.retryGeneration),
        ),
      ),
    });
    return !review || review.id === taskId;
  }
  return [
    "planned",
    "queued",
    "running",
    "admitted",
    "retrying",
    "blocked",
  ].includes(item.status);
}
