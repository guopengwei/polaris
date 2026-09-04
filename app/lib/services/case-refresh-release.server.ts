import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, eq, sql } from "drizzle-orm";
import { REQUIRED_RELEASE_WORKERS } from "~/lib/case-refresh/release";
import { CASE_REFRESH_WORK_TYPES } from "~/lib/case-refresh/types";
import { isAdminRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  patientAnalysisState,
  releaseActivations,
  releaseContracts,
  releaseSetEvents,
  releaseSetMembers,
  releaseSets,
  user,
} from "~/lib/database/schema";

export type ActivateReleaseSetCommand = {
  actorId: string;
  releaseSetId: string;
  expectedActiveReleaseSetId: string | null;
  expectedRevision: number;
  reason: string;
};

export async function activateReleaseSet(command: ActivateReleaseSetCommand) {
  if (!command.reason.trim())
    throw new Error("release_activation_reason_required");
  const [actor, target, members, contracts, activation, legacyActive] =
    await Promise.all([
      db.query.user.findFirst({
        columns: { role: true },
        where: eq(user.id, command.actorId),
      }),
      db.query.releaseSets.findFirst({
        where: eq(releaseSets.id, command.releaseSetId),
      }),
      db
        .select({
          workerName: releaseSetMembers.workerName,
          status: releaseSetMembers.status,
        })
        .from(releaseSetMembers)
        .where(eq(releaseSetMembers.releaseSetId, command.releaseSetId)),
      db
        .select({ family: releaseContracts.reportFamily })
        .from(releaseContracts)
        .where(eq(releaseContracts.releaseSetId, command.releaseSetId)),
      db.query.releaseActivations.findFirst({
        where: eq(releaseActivations.id, "global"),
      }),
      db.query.releaseSets.findFirst({
        where: eq(releaseSets.status, "active"),
      }),
    ]);
  if (!actor || !isAdminRole(actor.role))
    throw new Response(null, { status: 403 });
  const isRollbackTarget = target?.id === activation?.previousReleaseSetId;
  if (
    !target ||
    (target.status === "retired" && !isRollbackTarget) ||
    !target.manifestSignature
  ) {
    throw new Error("release_activation_target_unavailable");
  }
  const verifiedWorkers = new Set(
    members
      .filter(({ status }) => status === "verified")
      .map(({ workerName }) => workerName),
  );
  if (
    members.some(({ status }) => status !== "verified") ||
    REQUIRED_RELEASE_WORKERS.some((worker) => !verifiedWorkers.has(worker))
  ) {
    throw new Error("release_activation_workers_unverified");
  }
  const contractFamilies = new Set(contracts.map(({ family }) => family));
  if (
    target.runtimeMode === "case_refresh" &&
    CASE_REFRESH_WORK_TYPES.some((family) => !contractFamilies.has(family))
  ) {
    throw new Error("release_activation_contracts_incomplete");
  }
  if (
    (activation?.activeReleaseSetId ?? null) !==
      command.expectedActiveReleaseSetId ||
    (activation?.revision ?? 0) !== command.expectedRevision
  ) {
    throw new Response("stale_revision", { status: 409 });
  }

  const now = new Date();
  const previousReleaseSetId =
    activation?.activeReleaseSetId ?? legacyActive?.id ?? null;
  let revision: number;
  if (!activation) {
    const [inserted] = await db
      .insert(releaseActivations)
      .values({
        id: "global",
        activeReleaseSetId: target.id,
        previousReleaseSetId,
        revision: 1,
        activatedBy: command.actorId,
        activatedAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing()
      .returning();
    if (!inserted) throw new Response("stale_revision", { status: 409 });
    revision = inserted.revision;
  } else {
    const [updated] = await db
      .update(releaseActivations)
      .set({
        activeReleaseSetId: target.id,
        previousReleaseSetId: activation.activeReleaseSetId,
        revision: sql`${releaseActivations.revision} + 1`,
        activatedBy: command.actorId,
        activatedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(releaseActivations.id, activation.id),
          eq(releaseActivations.revision, command.expectedRevision),
          eq(
            releaseActivations.activeReleaseSetId,
            command.expectedActiveReleaseSetId ?? "",
          ),
        ),
      )
      .returning();
    if (!updated) throw new Response("stale_revision", { status: 409 });
    revision = updated.revision;
  }

  if (previousReleaseSetId && previousReleaseSetId !== target.id) {
    await db
      .update(releaseSets)
      .set({ status: "retired", updatedAt: now })
      .where(eq(releaseSets.id, previousReleaseSetId));
  }
  await db
    .update(releaseSets)
    .set({
      status: "active",
      activatedBy: command.actorId,
      activatedAt: now,
      updatedAt: now,
    })
    .where(eq(releaseSets.id, target.id));
  await db.insert(releaseSetEvents).values({
    eventId: crypto.randomUUID(),
    releaseSetId: target.id,
    previousReleaseSetId,
    actorId: command.actorId,
    eventType:
      target.id === activation?.previousReleaseSetId
        ? "rolled_back"
        : "activated",
    revision,
    reason: command.reason,
    occurredAt: now,
  });
  if (target.runtimeMode === "case_refresh") {
    await db
      .update(patientAnalysisState)
      .set({
        currentness: "stale",
        reasonCode: "release_contract_changed",
        refreshId: null,
        refreshItemId: null,
        revision: sql`${patientAnalysisState.revision} + 1`,
        updatedAt: now,
      })
      .where(sql`${patientAnalysisState.artifactId} IS NOT NULL`);
    const queue = getRuntimeEnv().CASE_REFRESH_QUEUE;
    if (queue) {
      await queue.send({
        version: 1,
        type: "release_activated",
        eventId: crypto.randomUUID(),
        releaseSetId: target.id,
        previousReleaseSetId,
        occurredAt: now.getTime(),
      });
    }
  }
  return {
    releaseSetId: target.id,
    previousReleaseSetId,
    revision,
    activatedAt: now.toISOString(),
  };
}
