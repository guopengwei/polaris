import { getWorkerDb } from "@workers/shared/database";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import {
  and,
  asc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  or,
  sql,
} from "drizzle-orm";
import { getActiveReleaseSet } from "~/lib/case-refresh/release";
import { CASE_REFRESH_WORK_TYPES } from "~/lib/case-refresh/types";
import {
  releaseRefreshRepairs as repair,
  patientAnalysisState as state,
} from "~/lib/database/schema";
import { requestCaseRefresh } from "~/lib/services/case-refresh.server";

export async function planReleaseRefreshes(
  env: Env,
  expectedReleaseSetId?: string,
  limit = 5,
  now = new Date(),
): Promise<number> {
  const db = getWorkerDb(env);
  const active = await getActiveReleaseSet(db);
  if (
    !active ||
    active.scope === "future_runs_only" ||
    (expectedReleaseSetId && expectedReleaseSetId !== active.release.id)
  )
    return 0;
  const releaseSetId = active.release.id;
  const activationRevision = active.activation?.revision ?? 0;
  const metrics = createMetricsDispatcher({
    dataset: env.METRICS,
    scope: "case-refresh",
  });
  // A durable due-time cursor puts unattempted patients first, then retries
  // in time and patient order. A new activation immediately resets eligibility.
  const patients = await db
    .select({ patientId: state.patientId, attempts: repair.attempts })
    .from(state)
    .leftJoin(
      repair,
      and(
        eq(repair.patientId, state.patientId),
        eq(repair.activationRevision, activationRevision),
      ),
    )
    .where(
      and(
        eq(state.currentness, "stale"),
        eq(state.reasonCode, "release_contract_changed"),
        inArray(state.reportFamily, CASE_REFRESH_WORK_TYPES),
        isNotNull(state.artifactId),
        sql`(${state.reportFamily} <> 'guideline_analysis' OR NOT EXISTS (
          SELECT 1 FROM patient_analysis_state p WHERE p.patient_id = ${state.patientId}
          AND p.report_family = 'guideline_recommendation' AND p.currentness = 'excluded'
        ))`,
        or(isNull(repair.retryAt), lte(repair.retryAt, now)),
      ),
    )
    .groupBy(state.patientId)
    .orderBy(asc(repair.retryAt), asc(state.patientId))
    .limit(Math.max(1, Math.min(limit, 10)));
  let planned = 0;
  for (const { patientId, attempts } of patients) {
    try {
      // Claim before launching so a crash or overlap cannot pin a whole page.
      const next = {
        activationRevision,
        attempts: (attempts ?? 0) + 1,
        retryAt: new Date(
          now.getTime() + 60_000 * 2 ** Math.min(6, attempts ?? 0),
        ),
      };
      const [claimed] = await db
        .insert(repair)
        .values({ patientId, ...next })
        .onConflictDoUpdate({
          target: repair.patientId,
          set: next,
          setWhere: or(
            lt(repair.activationRevision, activationRevision),
            and(
              eq(repair.activationRevision, activationRevision),
              lte(repair.retryAt, now),
            ),
          ),
        })
        .returning({ patientId: repair.patientId });
      if (!claimed) continue;
      await requestCaseRefresh({
        patientId,
        trigger: "release_change",
        actorId: null,
        billingOwnerId: patientId,
        releaseSetId,
        activationRevision,
        idempotencyKey: `release-change:${releaseSetId}:${activationRevision}:${patientId}`,
        reasonCode: "release_contract_changed",
      });
      planned++;
    } catch {
      metrics.record("case_refresh.release_repair", {
        dims: { status: (attempts ?? 0) >= 2 ? "quarantined" : "deferred" },
        values: { count: 1 },
      });
    }
  }
  return planned;
}

/** Planning and queue delivery can straddle an exclusion or a new activation.
 * Check the selected item and every pinned prerequisite inside the claim. */
export function releaseItemSelected(
  patientId: string,
  itemId: string,
  family: string,
) {
  return sql`EXISTS (
    SELECT 1 FROM patient_analysis_state p WHERE p.patient_id = ${patientId}
      AND p.report_family = ${family} AND p.refresh_item_id = ${itemId}
      AND p.currentness IN ('refreshing','review_required')
      AND NOT EXISTS (
        SELECT 1 FROM case_refresh_dependencies d
        JOIN case_refresh_items parent ON parent.id = d.prerequisite_item_id
        LEFT JOIN patient_analysis_state a ON a.patient_id = p.patient_id AND a.report_family = parent.work_type
        WHERE d.item_id = p.refresh_item_id AND (a.currentness = 'excluded'
          OR a.refresh_item_id IS NOT parent.id OR parent.status IN ('excluded','canceled'))
      )
  )`;
}
