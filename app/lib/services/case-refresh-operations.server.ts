import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { settleStoppedCaseWork } from "~/lib/case-refresh/execution";
import { isAdminRole } from "~/lib/constants/roles";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  caseRefreshEvents,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
  releaseActivations,
  releaseSetMembers,
  releaseSets,
  user,
} from "~/lib/database/schema";

type RefreshAction = "pause" | "resume" | "cancel" | "exclude";

// One transition policy supplies both the admin controls and the write guard.
function allowedActions(
  row: Pick<
    typeof caseRefreshes.$inferSelect,
    "status" | "reasonCode" | "completedAt"
  >,
): RefreshAction[] {
  if (row.completedAt !== null) return [];
  switch (row.status) {
    case "planned":
    case "waiting_for_review":
    case "queued":
    case "running":
      return [
        row.reasonCode === "operator_paused" ? "resume" : "pause",
        "cancel",
        "exclude",
      ];
    default:
      return [];
  }
}

export async function operateCaseRefresh(input: {
  refreshId: string;
  actorId: string;
  action: RefreshAction;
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
  if (!allowedActions(refresh).includes(input.action))
    throw new Response("invalid_refresh_transition", { status: 409 });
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
      nextReconcileAt: null,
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
        eq(caseRefreshes.status, refresh.status),
        sql`${caseRefreshes.completedAt} IS NULL`,
        sql`${caseRefreshes.reasonCode} IS ${refresh.reasonCode}`,
      ),
    )
    .returning();
  if (!updated) throw new Response("stale_revision", { status: 409 });

  if (input.action === "cancel" || input.action === "exclude") {
    // Migration 0101 retires the items, jobs and leases in the parent CAS.
    // Cron repeats this step if the request stops before the ledger commits.
    await settleStoppedCaseWork(db, refresh.id);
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
        completedAt: caseRefreshes.completedAt,
        reasonCode: caseRefreshes.reasonCode,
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
      allowedActions: allowedActions(refresh),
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
