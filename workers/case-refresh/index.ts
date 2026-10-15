import { getWorkerDb } from "@workers/shared/database";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import {
  and,
  asc,
  eq,
  inArray,
  isNotNull,
  lt,
  notInArray,
  sql,
} from "drizzle-orm";
import { z } from "zod/v3";
import { getActiveReleaseSet } from "~/lib/case-refresh/release";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  analysisAdmissionReservations,
  caseRefreshes,
  caseRefreshItems,
  caseRefreshMigrationCohorts,
  llmJobs,
} from "~/lib/database/schema";
import { runCaseRefreshHistoryBackfillBatch } from "~/lib/services/case-refresh-backfill.server";
import { resumePatientResolutionCommands } from "~/lib/services/patient-action-resolution.server";
import { reconcileDirtyPatientSnapshots } from "~/lib/services/patient-snapshot-read.server";
import {
  admitReadyCaseRefreshItems,
  planReleaseRefreshes,
  processCaseRefreshMessage,
  reconcileSnapshotDrift,
} from "./orchestrator";
import { reconcileTerminalProjections } from "./recovery";

const queueMessageSchema = z.discriminatedUnion("type", [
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
  const expired = await db
    .update(analysisAdmissionReservations)
    .set({ state: "expired", updatedAt: now })
    .where(
      and(
        eq(analysisAdmissionReservations.state, "active"),
        lt(analysisAdmissionReservations.leaseExpiresAt, now),
      ),
    )
    .returning({ id: analysisAdmissionReservations.id });

  const terminalJobs = await db
    .select({
      id: llmJobs.id,
      refreshItemId: llmJobs.refreshItemId,
      itemRevision: caseRefreshItems.revision,
      status: llmJobs.status,
      attempt: llmJobs.attempt,
      resultRef: llmJobs.resultRef,
      lastError: llmJobs.lastError,
      failureCode: llmJobs.failureCode,
      updatedAt: llmJobs.updatedAt,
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
    .orderBy(asc(llmJobs.updatedAt))
    .limit(100);
  let terminalCount = 0;
  for (const job of terminalJobs) {
    if (!job.refreshItemId) continue;
    const eventId = await sha256Hex(
      `case-refresh-terminal:${job.id}:${job.status}:${job.updatedAt.getTime()}:${job.itemRevision}`,
    );
    await processCaseRefreshMessage(env, {
      version: 2,
      type: "canonical_job_transition",
      eventId,
      refreshItemId: job.refreshItemId,
      canonicalJobId: job.id,
      state:
        job.status === "processing"
          ? "running"
          : job.status === "queued" && job.attempt > 0
            ? "retrying"
            : job.status,
      resultArtifactId: job.resultRef ?? undefined,
      failureCode:
        job.status === "failed"
          ? (job.failureCode ?? "orchestration_failure")
          : undefined,
      occurredAt: job.updatedAt.getTime(),
    });
    terminalCount += 1;
  }

  await resumePatientResolutionCommands();

  const activeRefreshes = await db
    .select({ id: caseRefreshes.id, revision: caseRefreshes.revision })
    .from(caseRefreshes)
    .where(
      inArray(caseRefreshes.status, [
        "planned",
        "waiting_for_review",
        "queued",
        "running",
        "partial",
      ]),
    )
    .orderBy(asc(caseRefreshes.updatedAt))
    .limit(50);
  for (const refresh of activeRefreshes) {
    try {
      await admitReadyCaseRefreshItems(env, refresh.id);
    } catch {
      // One interrupted or invalid command must not strand unrelated patients.
      await db
        .update(caseRefreshes)
        .set({ lastDispatchError: "planning_resume_failed" })
        .where(eq(caseRefreshes.id, refresh.id));
    }
    await db
      .update(caseRefreshes)
      .set({ updatedAt: now })
      .where(
        and(
          eq(caseRefreshes.id, refresh.id),
          eq(caseRefreshes.revision, refresh.revision),
          inArray(caseRefreshes.status, [
            "planned",
            "waiting_for_review",
            "queued",
            "running",
            "partial",
          ]),
        ),
      );
  }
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
  let historyCohorts = 0;
  if (staleCohort) {
    const result = await runCaseRefreshHistoryBackfillBatch({
      env,
      cohortId: staleCohort.id,
      now,
    });
    if (result) {
      historyCohorts = 1;
      if (!result.completed) {
        if (!env.CASE_REFRESH_QUEUE) {
          throw new Error("case_refresh_queue_missing");
        }
        await env.CASE_REFRESH_QUEUE.send({
          version: 1,
          type: "history_backfill",
          eventId: crypto.randomUUID(),
          cohortId: staleCohort.id,
          occurredAt: now.getTime(),
        });
      }
    }
  }
  const activeRelease = await getActiveReleaseSet(db);
  if (activeRelease) {
    await planReleaseRefreshes(env, activeRelease.release.id);
  }
  await reconcileTerminalProjections(db);
  await reconcileDirtyPatientSnapshots(db);
  await reconcileSnapshotDrift(env);
  return {
    expiredAdmissions: expired.length,
    terminalJobs: terminalCount,
    refreshes: activeRefreshes.length,
    historyCohorts,
  };
}

export default {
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
        if (parsed.data.type === "history_backfill") {
          const result = await runCaseRefreshHistoryBackfillBatch({
            env,
            cohortId: parsed.data.cohortId,
          });
          if (result && !result.completed) {
            if (!env.CASE_REFRESH_QUEUE) {
              throw new Error("case_refresh_queue_missing");
            }
            await env.CASE_REFRESH_QUEUE.send({
              version: 1,
              type: "history_backfill",
              eventId: crypto.randomUUID(),
              cohortId: parsed.data.cohortId,
              occurredAt: Date.now(),
            });
          }
        } else {
          await processCaseRefreshMessage(env, parsed.data);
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
