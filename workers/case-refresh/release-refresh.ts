import { getWorkerDb } from "@workers/shared/database";
import { and, eq, inArray, isNotNull } from "drizzle-orm";
import { getActiveReleaseSet } from "~/lib/case-refresh/release";
import { CASE_REFRESH_WORK_TYPES } from "~/lib/case-refresh/types";
import { patientAnalysisState } from "~/lib/database/schema";
import { requestCaseRefresh } from "~/lib/services/case-refresh.server";

export async function planReleaseRefreshes(
  env: Env,
  expectedReleaseSetId?: string,
  limit = 50,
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
  const patients = await db
    .select({ patientId: patientAnalysisState.patientId })
    .from(patientAnalysisState)
    .where(
      and(
        eq(patientAnalysisState.currentness, "stale"),
        eq(patientAnalysisState.reasonCode, "release_contract_changed"),
        inArray(patientAnalysisState.reportFamily, CASE_REFRESH_WORK_TYPES),
        isNotNull(patientAnalysisState.artifactId),
      ),
    )
    .groupBy(patientAnalysisState.patientId)
    .limit(limit);
  for (const { patientId } of patients) {
    await requestCaseRefresh({
      patientId,
      trigger: "release_change",
      actorId: null,
      billingOwnerId: patientId,
      releaseSetId,
      idempotencyKey: `release-change:${releaseSetId}:${patientId}`,
      reasonCode: "release_contract_changed",
    });
  }
  return patients.length;
}
