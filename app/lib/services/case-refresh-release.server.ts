import { getRuntimeEnv } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { REQUIRED_RELEASE_WORKERS } from "~/lib/case-refresh/release";
import { GUARDED_RELEASE_ACTIVATION } from "~/lib/case-refresh/release-attestation";
import { CASE_REFRESH_WORK_TYPES } from "~/lib/case-refresh/types";
import { isAdminRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  releaseActivations,
  releaseContracts,
  releaseSetEvents,
  releaseSetMembers,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";

const log = createLogger("release-activation");

export type ActivateReleaseSetCommand = {
  actorId: string;
  releaseSetId: string;
  expectedActiveReleaseSetId: string | null;
  expectedRevision: number;
  reason: string;
  activationScope?: NonNullable<
    typeof releaseSetEvents.$inferInsert.activationScope
  >;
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
  const activationScope = command.activationScope ?? "refresh_existing";
  const isRollbackTarget = target?.id === activation?.previousReleaseSetId;
  if (
    !target ||
    (target.status === "retired" && !isRollbackTarget) ||
    !target.manifestSignature
  ) {
    throw new Error("release_activation_target_unavailable");
  }
  // A rollback selects prior clinical contracts; it never installs old writers.
  // Forward activation must match the exact graph qualified by staging.
  if (
    !isRollbackTarget &&
    getRuntimeEnv().ENVIRONMENT !== "development" &&
    (target.status !== "prepared" ||
      !/^[a-f0-9]{40}$/u.test(target.gitSha) ||
      target.gitSha !== import.meta.env.POLARIS_BUILD_SHA)
  ) {
    throw new Response("release_revision_mismatch", { status: 409 });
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
  const revision = command.expectedRevision + 1;
  const eventId = crypto.randomUUID();
  const eventType = isRollbackTarget ? "rolled_back" : "activated";
  const env = getRuntimeEnv();
  const event =
    env.ENVIRONMENT === "development"
      ? (
          await db
            .insert(releaseSetEvents)
            .values({
              eventId,
              releaseSetId: target.id,
              previousReleaseSetId,
              actorId: command.actorId,
              eventType,
              activationScope,
              revision,
              reason: command.reason,
              occurredAt: now,
            })
            .returning({ eventId: releaseSetEvents.eventId })
        )[0]
      : await env.DB.prepare(GUARDED_RELEASE_ACTIVATION)
          .bind(
            eventId,
            target.id,
            previousReleaseSetId,
            command.actorId,
            eventType,
            activationScope,
            revision,
            command.reason,
            Math.floor(now.getTime() / 1000),
            isRollbackTarget ? 1 : 0,
            target.id,
            target.id,
            target.manifestDigest,
          )
          .first<{ eventId: string }>();
  if (!event)
    throw new Response("stale_revision_or_graph_attestation", { status: 409 });
  // The persisted activation event owns the decision. The Case Refresh cron
  // reconciles this exact revision even if the best-effort wake fails.
  if (
    activationScope === "refresh_existing" &&
    target.runtimeMode === "case_refresh"
  ) {
    try {
      await getRuntimeEnv().CASE_REFRESH_QUEUE?.send({
        version: 1,
        type: "release_activated",
        eventId: event.eventId,
        releaseSetId: target.id,
        previousReleaseSetId,
        occurredAt: now.getTime(),
      });
    } catch {
      log.warn("release_activation_wake_pending", { revision });
    }
  }
  return {
    releaseSetId: target.id,
    previousReleaseSetId,
    revision,
    activationScope,
    activatedAt: now.toISOString(),
  };
}
