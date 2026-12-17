import { getWorkerDb } from "@workers/shared/database";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { withStagingMaintenance } from "@workers/shared/staging-maintenance";
import {
  and,
  asc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  notInArray,
  or,
  sql,
} from "drizzle-orm";
import { z } from "zod/v3";
import { stoppedCaseWork } from "~/lib/case-refresh/execution";
import { getActiveReleaseSet } from "~/lib/case-refresh/release";

import {
  analysisAdmissionReservations,
  caseRefreshes,
  caseRefreshItems,
  caseRefreshMigrationCohorts,
  llmJobs,
  patientAnalysisState,
  patientSnapshotHeads,
} from "~/lib/database/schema";
import { runCaseRefreshHistoryBackfillBatch } from "~/lib/services/case-refresh-backfill.server";
import { pendingPatientResolutionIds } from "~/lib/services/patient-action-resolution.server";

import { processCaseRefreshMessage } from "./orchestrator";
import {
  reconcileMissingMtbReviews,
  reconcileTerminalProjections,
} from "./recovery";
import {
  caseRepairSchema,
  driftPatients,
  enqueueRepairs,
  processCaseRepair,
} from "./repair-queue";

const queueMessageSchema = z.discriminatedUnion("type", [
  caseRepairSchema,
  z.object({
    version: z.literal(1),
    type: z.literal("history_backfill"),
    eventId: z.string().min(8),
    cohortId: z.string().min(8),
    occurredAt: z.number().int().nonnegative(),
  }),
  z.object({
    version: z.literal(1),
    type: z.literal("release_activated"),
    eventId: z.string().min(8),
    releaseSetId: z.string().min(8),
    previousReleaseSetId: z.string().min(8).nullable(),
    occurredAt: z.number().int().nonnegative(),
  }),
  z.object({
    version: z.literal(1),
    type: z.literal("refresh_requested"),
    eventId: z.string().min(8),
    refreshId: z.string().min(8),
    occurredAt: z.number().int().nonnegative(),
  }),
  z.object({
    version: z.literal(1),
    type: z.literal("snapshot_changed"),
    eventId: z.string().min(8),
    patientId: z.string().min(8),
    previousSnapshotId: z.string().min(8).nullable(),
    currentSnapshotId: z.string().min(8),
    changedInsightIds: z.array(z.string().min(8)),
    occurredAt: z.number().int().nonnegative(),
  }),
  z.object({
    version: z.literal(2),
    type: z.literal("canonical_job_transition"),
    eventId: z.string().min(8),
    refreshItemId: z.string().min(8),
    canonicalJobId: z.string().min(8),
    state: z.enum([
      "queued",
      "running",
      "retrying",
      "completed",
      "failed",
      "canceled",
    ]),
    resultArtifactId: z.string().min(1).optional(),
    failureCode: z.string().min(1).max(80).optional(),
    occurredAt: z.number().int().nonnegative(),
  }),
]);

export async function runCaseRefreshReconciler(
  env: Env,
  now = new Date(),
): Promise<{
  expiredAdmissions: number;
  terminalJobs: number;
  refreshes: number;
  historyCohorts: number;
}> {
  const db = getWorkerDb(env);
  const metrics = createMetricsDispatcher({
    dataset: env.METRICS,
    scope: "case-refresh",
  });
  // Keep ordering, but never let a single failed scan suppress later repairs.
  const failed: string[] = [];
  async function lane(name: string, work: () => Promise<unknown>) {
    try {
      const count = await work();
      return typeof count === "number" ? count : 0;
    } catch {
      failed.push(name);
      metrics.record("case_refresh.recovery_lane", {
        dims: { lane: name, status: "failed" },
        values: { count: 1 },
      });
      return 0;
    }
  }
  const expiredAdmissions = await lane("admissions", async () => {
    const expired = await db
      .update(analysisAdmissionReservations)
      .set({ state: "expired", updatedAt: now })
      .where(
        and(
          eq(analysisAdmissionReservations.state, "active"),
          lte(analysisAdmissionReservations.leaseExpiresAt, now),
          sql`NOT EXISTS (SELECT 1 FROM case_live_admissions live WHERE live.item_id=${analysisAdmissionReservations.refreshItemId})`,
        ),
      )
      .run();
    return expired.meta.changes;
  });
  const nextCheck = new Date(now.getTime() + 60_000);
  const terminalJobs = await lane("jobs", async () => {
    const terminalJobs = await db
      .select({
        id: llmJobs.id,
        refreshItemId: llmJobs.refreshItemId,
      })
      .from(llmJobs)
      .innerJoin(
        caseRefreshItems,
        and(
          eq(caseRefreshItems.id, llmJobs.refreshItemId),
          eq(caseRefreshItems.canonicalJobId, llmJobs.id),
        ),
      )
      .where(
        and(
          isNotNull(llmJobs.refreshItemId),
          isNotNull(caseRefreshItems.canonicalJobId),
          or(
            isNull(caseRefreshItems.nextReconcileAt),
            lte(caseRefreshItems.nextReconcileAt, now),
          ),
          inArray(llmJobs.status, [
            "queued",
            "processing",
            "completed",
            "failed",
            "canceled",
          ]),
          sql`${caseRefreshItems.status} <> CASE WHEN ${llmJobs.status} = 'processing' THEN 'running' WHEN ${llmJobs.status} = 'queued' AND ${llmJobs.attempt} > 0 THEN 'retrying' ELSE ${llmJobs.status} END`,
          notInArray(caseRefreshItems.status, [
            "completed",
            "not_applicable",
            "review_required",
            "failed",
            "excluded",
            "canceled",
          ]),
        ),
      )
      .orderBy(asc(caseRefreshItems.nextReconcileAt), asc(caseRefreshItems.id))
      .limit(100);
    // Rotate in bounded chunks before processing; a still-pending PDF or a
    // failing owner cannot monopolize the oldest page. Never age the domain row.
    const ids = terminalJobs.flatMap(({ refreshItemId }) =>
      refreshItemId ? [refreshItemId] : [],
    );
    for (let offset = 0; offset < ids.length; offset += 50) {
      await db
        .update(caseRefreshItems)
        .set({ nextReconcileAt: nextCheck })
        .where(inArray(caseRefreshItems.id, ids.slice(offset, offset + 50)));
    }
    return enqueueRepairs(
      env,
      "terminal",
      terminalJobs.map((job) => job.id),
    );
  });
  await lane("stopped", async () => {
    const items = await stoppedCaseWork(db, { due: now });
    const ids = items.map((row) => row.itemId);
    if (ids.length)
      await db
        .update(caseRefreshItems)
        .set({ nextReconcileAt: nextCheck })
        .where(inArray(caseRefreshItems.id, ids));
    return enqueueRepairs(env, "stopped", ids);
  });
  await lane("resolutions", async () =>
    enqueueRepairs(env, "resolution", await pendingPatientResolutionIds(25)),
  );
  const refreshes = await lane("active", async () => {
    const activeRefreshes = await db
      .select({ id: caseRefreshes.id })
      .from(caseRefreshes)
      .where(
        and(
          inArray(caseRefreshes.status, [
            "planned",
            "waiting_for_review",
            "queued",
            "running",
            "partial",
          ]),
          or(
            isNull(caseRefreshes.nextReconcileAt),
            lte(caseRefreshes.nextReconcileAt, now),
          ),
          sql`COALESCE(${caseRefreshes.reasonCode}, '') <> 'operator_paused'`,
          // Settled partials and purely manual review waits resume through explicit
          // actions. A guideline selection review can still be resolved by a model.
          sql`(
        ${caseRefreshes.status} NOT IN ('partial','waiting_for_review')
        OR ${caseRefreshes.initializedRevision} <> ${caseRefreshes.planningRevision}
        OR EXISTS (SELECT 1 FROM case_refresh_items i WHERE i.refresh_id = ${caseRefreshes.id} AND (
          i.status IN ('planned','admitted','queued','running','retrying')
          OR (i.status = 'review_required' AND i.work_type = 'guideline_analysis')
        ))
      )`,
        ),
      )
      .orderBy(asc(caseRefreshes.nextReconcileAt), asc(caseRefreshes.id))
      .limit(50);
    if (activeRefreshes.length) {
      await db
        .update(caseRefreshes)
        .set({ nextReconcileAt: nextCheck })
        .where(
          inArray(
            caseRefreshes.id,
            activeRefreshes.map((row) => row.id),
          ),
        );
    }
    return enqueueRepairs(
      env,
      "active",
      activeRefreshes.map((row) => row.id),
    );
  });
  const historyCohorts = await lane("history", async () => {
    const staleCohort = await db.query.caseRefreshMigrationCohorts.findFirst({
      where: and(
        inArray(caseRefreshMigrationCohorts.status, ["pending", "processing"]),
        lt(
          caseRefreshMigrationCohorts.updatedAt,
          new Date(now.getTime() - 60_000),
        ),
      ),
      orderBy: [asc(caseRefreshMigrationCohorts.updatedAt)],
    });
    if (!staleCohort) return 0;
    return enqueueRepairs(env, "history", [staleCohort.id]);
  });
  await lane("release", async () => {
    const stale = await db.query.patientAnalysisState.findFirst({
      columns: { id: true },
      where: and(
        eq(patientAnalysisState.currentness, "stale"),
        eq(patientAnalysisState.reasonCode, "release_contract_changed"),
      ),
    });
    if (!stale) return 0;
    const active = await getActiveReleaseSet(db);
    return active && active.scope === "refresh_existing"
      ? enqueueRepairs(env, "release", [active.release.id])
      : 0;
  });
  // The only inline row loop is capped at 20 projection CAS updates.
  await lane("mtb_reviews", () => reconcileMissingMtbReviews(db, now));
  await lane("projections", () => reconcileTerminalProjections(db));
  await lane("dirty", async () => {
    const rows = await db.query.patientSnapshotHeads.findMany({
      columns: { patientId: true },
      where: eq(patientSnapshotHeads.dirty, true),
      orderBy: [
        asc(patientSnapshotHeads.refreshAttemptedAt),
        asc(patientSnapshotHeads.patientId),
      ],
      limit: 50,
    });
    const ids = rows.map((row) => row.patientId);
    if (ids.length)
      await db
        .update(patientSnapshotHeads)
        .set({ refreshAttemptedAt: now })
        .where(
          and(
            eq(patientSnapshotHeads.dirty, true),
            inArray(patientSnapshotHeads.patientId, ids),
          ),
        );
    return enqueueRepairs(env, "dirty", ids);
  });
  await lane("drift", async () =>
    enqueueRepairs(env, "drift", await driftPatients(env)),
  );
  if (failed.length)
    throw new Error(`case_refresh_recovery_failed:${failed.join(",")}`);
  return { expiredAdmissions, terminalJobs, refreshes, historyCohorts };
}

const handlers = {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return Response.json({ status: "ok" });
    }
    return Response.json({ code: "not_found" }, { status: 404 });
  },

  async queue(batch: MessageBatch<unknown>, env: Env): Promise<void> {
    const metrics = createMetricsDispatcher({
      dataset: env.METRICS,
      scope: "case-refresh",
    });
    for (const message of batch.messages) {
      const parsed = queueMessageSchema.safeParse(message.body);
      if (!parsed.success) {
        message.ack();
        metrics.record("case_refresh.message", {
          dims: { status: "invalid", type: "unknown" },
          values: { count: 1 },
        });
        continue;
      }
      try {
        const data = parsed.data;
        if (
          data.type === "history_backfill" ||
          (data.type === "case_repair" && data.lane === "history")
        ) {
          const cohortId =
            data.type === "history_backfill" ? data.cohortId : data.id;
          const result = await runCaseRefreshHistoryBackfillBatch({
            env,
            cohortId,
            limit: 25,
          });
          if (result && !result.completed) {
            if (!env.CASE_REFRESH_QUEUE) {
              throw new Error("case_refresh_queue_missing");
            }
            await env.CASE_REFRESH_QUEUE.send({
              version: 1,
              type: "history_backfill",
              eventId: crypto.randomUUID(),
              cohortId,
              occurredAt: Date.now(),
            });
          }
        } else if (data.type === "case_repair") {
          await processCaseRepair(env, data);
        } else {
          await processCaseRefreshMessage(env, data);
        }
        message.ack();
        metrics.record("case_refresh.message", {
          dims: { status: "processed", type: parsed.data.type },
          values: { count: 1 },
        });
      } catch {
        message.retry({ delaySeconds: 30 });
        metrics.record("case_refresh.message", {
          dims: { status: "retrying", type: parsed.data.type },
          values: { count: 1 },
        });
      }
    }
  },

  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    await runCaseRefreshReconciler(env);
  },
} satisfies ExportedHandler<Env>;

export default withStagingMaintenance("case-refresh", handlers);
