import { getWorkerDb } from "@workers/shared/database";
import { and, eq } from "drizzle-orm";
import { z } from "zod/v3";
import { settleStoppedCaseWork } from "~/lib/case-refresh/execution";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  caseRefreshes,
  caseRefreshItems,
  llmJobs,
} from "~/lib/database/schema";
import { resumePatientResolutionById } from "~/lib/services/patient-action-resolution.server";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";
import {
  admitReadyCaseRefreshItems,
  processCaseRefreshMessage,
} from "./orchestrator";
import { planReleaseRefreshes } from "./release-refresh";

// The consumer is configured with max_batch_size=1. A lost send/ack leaves the
// underlying due row discoverable. Never ship snapshots, diagnostics, payment
// details or stale job states in a repair message.
export const caseRepairSchema = z
  .object({
    version: z.literal(1),
    type: z.literal("case_repair"),
    lane: z.enum([
      "terminal",
      "active",
      "history",
      "stopped",
      "dirty",
      "drift",
      "resolution",
      "release",
    ]),
    id: z.string().min(1),
  })
  .strict();
type Repair = z.infer<typeof caseRepairSchema>;
export async function enqueueRepairs(
  env: Env,
  lane: Repair["lane"],
  ids: string[],
) {
  if (!ids.length) return 0;
  if (!env.CASE_REFRESH_QUEUE) throw new Error("case_refresh_queue_missing");
  for (let offset = 0; offset < ids.length; offset += 100) {
    await env.CASE_REFRESH_QUEUE.sendBatch(
      ids.slice(offset, offset + 100).map((id) => ({
        body: { version: 1, type: "case_repair", lane, id } satisfies Repair,
      })),
    );
  }
  return ids.length;
}

export async function driftPatients(env: Env) {
  const key = "case-refresh-drift-cursor";
  const after = await env.APP_KV.get(key);
  const load = (cursor: string | null) =>
    env.DB.prepare(`
    SELECT state.patient_id AS id
    FROM patient_analysis_state state
    JOIN patient_snapshot_selection latest ON latest.patient_id=state.patient_id AND latest.dirty=0
    WHERE latest.snapshot_id IS NOT NULL AND state.snapshot_id IS NOT latest.snapshot_id
      AND (state.artifact_id IS NOT NULL OR state.currentness = 'refreshing' OR state.reason_code IN ('patient_snapshot_changed','validated','validated_historical'))
      AND state.currentness IN ('current', 'stale', 'refreshing')
      AND state.report_family IN ('guideline_recommendation', 'guideline_analysis', 'second_opinion', 'trial_candidate_assessment', 'molecular_tumor_board')
      AND state.patient_id > ?
    GROUP BY state.patient_id ORDER BY state.patient_id LIMIT 50`)
      .bind(cursor ?? "")
      .all<{ id: string }>();
  let page = await load(after);
  if (!page.results.length && after) page = await load(null);
  const last = page.results.at(-1);
  if (last) await env.APP_KV.put(key, last.id);
  return page.results.map((row) => row.id);
}

export async function processCaseRepair(env: Env, { lane, id }: Repair) {
  const db = getWorkerDb(env);
  switch (lane) {
    case "history":
      return; // shared history continuation in the queue handler
    case "release":
      return planReleaseRefreshes(env, id, 3);
    case "stopped":
      return settleStoppedCaseWork(db, undefined, id);
    case "resolution":
      return resumePatientResolutionById(id);
    case "dirty":
      return getLatestPatientSnapshot(db, id);
    case "drift": {
      const latest = await getLatestPatientSnapshot(db, id);
      if (!latest) return;
      await processCaseRefreshMessage(env, {
        version: 1,
        type: "snapshot_changed",
        eventId: await sha256Hex(`snapshot-drift:${id}:${latest.id}`),
        patientId: id,
        previousSnapshotId: null,
        currentSnapshotId: latest.id,
        changedInsightIds: [],
        occurredAt: Date.now(),
      });
      return;
    }
    case "active": {
      const refresh = await db.query.caseRefreshes.findFirst({
        columns: { revision: true },
        where: eq(caseRefreshes.id, id),
      });
      if (!refresh) return;
      try {
        await admitReadyCaseRefreshItems(env, id);
      } catch (error) {
        await db
          .update(caseRefreshes)
          .set({ lastDispatchError: "planning_resume_failed" })
          .where(
            and(
              eq(caseRefreshes.id, id),
              eq(caseRefreshes.revision, refresh.revision),
            ),
          );
        throw error;
      }
      return;
    }
    case "terminal": {
      const [job] = await db
        .select({
          refreshItemId: caseRefreshItems.id,
          itemRevision: caseRefreshItems.revision,
          attempt: llmJobs.attempt,
          status: llmJobs.status,
          updatedAt: llmJobs.updatedAt,
          resultRef: llmJobs.resultRef,
          failureCode: llmJobs.failureCode,
        })
        .from(llmJobs)
        .innerJoin(
          caseRefreshItems,
          and(
            eq(caseRefreshItems.id, llmJobs.refreshItemId),
            eq(caseRefreshItems.canonicalJobId, llmJobs.id),
          ),
        )
        .where(eq(llmJobs.id, id));
      if (!job) return;
      return processCaseRefreshMessage(env, {
        version: 2,
        type: "canonical_job_transition",
        eventId: await sha256Hex(
          `case-refresh-terminal:${id}:${job.status}:${job.updatedAt.getTime()}:${job.itemRevision}`,
        ),
        refreshItemId: job.refreshItemId,
        canonicalJobId: id,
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
    }
  }
}
