import type { Env } from "@workers/shared/bindings";
import { ParallelTrialAssessmentStore } from "@workers/trial-matcher/parallel-assessment";
import { createLogger } from "~/lib/observability/logger";
import type { TrialMatchingJobSummary } from "./trial-matching.worker.server";

const logger = /* @__PURE__ */ createLogger("trial-assessment-preview");

export type TrialAssessmentPreview = {
  assessed: number;
  total: number;
  candidates: Awaited<ReturnType<ParallelTrialAssessmentStore["preview"]>>;
};

/** Call only after patient-workspace authorization, with that patient's job. */
export async function loadTrialAssessmentPreview(
  env: Env | undefined,
  job: TrialMatchingJobSummary | null,
): Promise<TrialAssessmentPreview | null> {
  if (!env || !job || !["processing", "queued"].includes(job.status))
    return null;
  try {
    const store = new ParallelTrialAssessmentStore({ db: env.DB, r2: env.R2 });
    if (!(await store.isParallel(job.id))) return null;
    const rows =
      await env.DB.prepare(`SELECT COALESCE(SUM(result_count), 0) AS assessed
    FROM trial_match_assessment_batches WHERE job_id = ? AND status = 'completed'`)
        .bind(job.id)
        .first<{ assessed: number }>();
    return {
      assessed: rows?.assessed ?? 0,
      total: (await store.search(job.id)).pendingAssessments.length,
      candidates: await store.preview(job.id),
    };
  } catch {
    // A preview is optional; final reports and the page remain available while
    // a batch object is temporarily unavailable or finalization removes it.
    logger.warn("trial_preview_unavailable", { jobId: job.id });
    return null;
  }
}
