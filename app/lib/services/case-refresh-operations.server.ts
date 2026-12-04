import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { isAdminRole } from "~/lib/constants/roles";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  analysisAdmissionReservations,
  caseRefreshEvents,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
  llmJobs,
  releaseActivations,
  releaseSetMembers,
  releaseSets,
  user,
} from "~/lib/database/schema";

export async function operateCaseRefresh(input: {
  refreshId: string;
  actorId: string;
  action: "pause" | "resume" | "cancel" | "exclude";
  expectedRevision: number;
  reason: string;
}) {
  if (!input.reason.trim()) throw new Error("case_refresh_reason_required");
  const [actor, refresh] = await Promise.all([
    db.query.user.findFirst({
      columns: { role: true },
      where: eq(user.id, input.actorId),
    }),
    db.query.caseRefreshes.findFirst({
      where: eq(caseRefreshes.id, input.refreshId),
    }),
  ]);
  if (!actor || !isAdminRole(actor.role))
    throw new Response(null, { status: 403 });
  if (!refresh) throw new Response(null, { status: 404 });
  const now = new Date();
  const targetStatus =
    input.action === "cancel"
      ? "canceled"
      : input.action === "exclude"
        ? "excluded"
        : refresh.status;
  const reasonCode =
    input.action === "pause"
      ? "operator_paused"
      : input.action === "resume"
        ? null
        : `operator_${input.action}`;
  const fingerprint = await sha256Hex(
    `${refresh.id}:${input.action}:${input.reason}`,
  );
  const [updated] = await db
    .update(caseRefreshes)
    .set({
      status: targetStatus,
      reasonCode,
      blockerFingerprint: input.action === "pause" ? fingerprint : null,
      exclusionFingerprint: input.action === "exclude" ? fingerprint : null,
      revision: sql`${caseRefreshes.revision} + 1`,
      completedAt:
        input.action === "cancel" || input.action === "exclude" ? now : null,
      updatedAt: now,
    })
    .where(
      and(
        eq(caseRefreshes.id, refresh.id),
        eq(caseRefreshes.revision, input.expectedRevision),
      ),
    )
    .returning();
  if (!updated) throw new Response("stale_revision", { status: 409 });

  if (input.action === "cancel" || input.action === "exclude") {
    const itemStatus = input.action === "cancel" ? "canceled" : "excluded";
    await db
      .update(caseRefreshItems)
      .set({
        status: itemStatus,
        terminalReason: reasonCode,
        completedAt: now,
        revision: sql`${caseRefreshItems.revision} + 1`,
        updatedAt: now,
      })
      .where(
        and(
          eq(caseRefreshItems.refreshId, refresh.id),
          inArray(caseRefreshItems.status, [
            "planned",
            "blocked",
            "admitted",
            "queued",
            "running",
            "retrying",
            "review_required",
          ]),
        ),
      );
    await db
      .update(analysisAdmissionReservations)
      .set({ state: "released", releasedAt: now, updatedAt: now })
      .where(
        and(
          eq(analysisAdmissionReservations.state, "active"),
          sql`${analysisAdmissionReservations.refreshItemId} IN (
            SELECT id FROM case_refresh_items WHERE refresh_id = ${refresh.id}
          )`,
        ),
      );
    await db
      .update(llmJobs)
      .set({
        status: "canceled",
        failureCategory: "orchestration",
        failureCode: reasonCode,
        failurePhase: "operator_action",
        failureRetryable: false,
        completedAt: now,
        leaseExpiresAt: null,
        updatedAt: now,
      })
      .where(
        and(
          inArray(llmJobs.status, ["queued", "processing"]),
          sql`${llmJobs.refreshItemId} IN (
            SELECT id FROM case_refresh_items WHERE refresh_id = ${refresh.id}
          )`,
        ),
      );
  }
  await db.insert(caseRefreshEvents).values({
    eventId: crypto.randomUUID(),
    refreshId: refresh.id,
    actorId: input.actorId,
    eventType: `operator_${input.action}`,
    fromState: refresh.status,
    toState: targetStatus,
    revision: updated.revision,
    reasonCode,
    occurredAt: now,
    acceptedAt: now,
  });
  if (input.action === "resume") {
    await getRuntimeEnv().CASE_REFRESH_QUEUE?.send({
      version: 1,
      type: "refresh_requested",
      eventId: crypto.randomUUID(),
      refreshId: refresh.id,
      occurredAt: now.getTime(),
    });
  }
  return {
    refreshId: refresh.id,
    status: targetStatus,
    revision: updated.revision,
  };
}

export async function getCaseRefreshOperations(limit = 25) {
  const releaseSelection = {
    id: releaseSets.id,
    gitSha: releaseSets.gitSha,
    runtimeMode: releaseSets.runtimeMode,
    status: releaseSets.status,
    createdAt: releaseSets.createdAt,
    memberCount: sql<number>`count(${releaseSetMembers.id})`,
    verifiedCount: sql<number>`sum(case when ${releaseSetMembers.status} = 'verified' then 1 else 0 end)`,
  };
  const [refreshes, reviews, recentReleases, activation] = await Promise.all([
    db
      .select({
        id: caseRefreshes.id,
        patientId: caseRefreshes.patientId,
        trigger: caseRefreshes.trigger,
        status: caseRefreshes.status,
        revision: caseRefreshes.revision,
        releaseSetId: caseRefreshes.releaseSetId,
        snapshotId: caseRefreshes.snapshotId,
        updatedAt: caseRefreshes.updatedAt,
        itemCount: sql<number>`count(${caseRefreshItems.id})`,
      })
      .from(caseRefreshes)
      .leftJoin(
        caseRefreshItems,
        eq(caseRefreshItems.refreshId, caseRefreshes.id),
      )
      .groupBy(caseRefreshes.id)
      .orderBy(desc(caseRefreshes.updatedAt))
      .limit(limit),
    db
      .select({
        id: clinicalReviewTasks.id,
        patientId: clinicalReviewTasks.patientId,
        patientName: user.name,
        kind: clinicalReviewTasks.kind,
        status: clinicalReviewTasks.status,
        assignedTo: clinicalReviewTasks.assignedTo,
        revision: clinicalReviewTasks.revision,
        createdAt: clinicalReviewTasks.createdAt,
      })
      .from(clinicalReviewTasks)
      .innerJoin(user, eq(user.id, clinicalReviewTasks.patientId))
      .where(inArray(clinicalReviewTasks.status, ["open", "claimed"]))
      .orderBy(asc(clinicalReviewTasks.createdAt))
      .limit(limit),
    db
      .select(releaseSelection)
      .from(releaseSets)
      .leftJoin(
        releaseSetMembers,
        eq(releaseSetMembers.releaseSetId, releaseSets.id),
      )
      .groupBy(releaseSets.id)
      .orderBy(desc(releaseSets.createdAt))
      .limit(10),
    db.query.releaseActivations.findFirst({
      columns: { activeReleaseSetId: true, previousReleaseSetId: true },
      where: eq(releaseActivations.id, "global"),
    }),
  ]);
  const recentReleaseIds = new Set(recentReleases.map(({ id }) => id));
  const missingPinnedReleaseIds = [
    activation?.activeReleaseSetId,
    activation?.previousReleaseSetId,
  ].filter((id): id is string => Boolean(id && !recentReleaseIds.has(id)));
  const pinnedReleases = missingPinnedReleaseIds.length
    ? await db
        .select(releaseSelection)
        .from(releaseSets)
        .leftJoin(
          releaseSetMembers,
          eq(releaseSetMembers.releaseSetId, releaseSets.id),
        )
        .where(inArray(releaseSets.id, missingPinnedReleaseIds))
        .groupBy(releaseSets.id)
    : [];
  const releases = [...recentReleases, ...pinnedReleases];
  return {
    refreshes: refreshes.map((refresh) => ({
      ...refresh,
      itemCount: Number(refresh.itemCount),
      updatedAt: refresh.updatedAt.toISOString(),
    })),
    reviews: reviews.map((review) => ({
      ...review,
      createdAt: review.createdAt.toISOString(),
    })),
    releases: releases.map((release) => ({
      ...release,
      memberCount: Number(release.memberCount),
      verifiedCount: Number(release.verifiedCount ?? 0),
      createdAt: release.createdAt.toISOString(),
    })),
  };
}
