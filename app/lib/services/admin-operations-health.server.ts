import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, count, eq, gt, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  analysisAdmissionReservations,
  campaignExportJobs,
  caseRefreshes,
  clinicalReviewTasks,
  emailNotifications,
  integrationDeadLetters,
  llmJobs,
  patientAnalysisState,
  releaseActivations,
  releaseSets,
  runAllRuns,
} from "~/lib/database/schema";

export async function getAdminOperationsHealth() {
  const dispatchStaleBefore = new Date(Date.now() - 30_000);
  const results = await Promise.allSettled([
    db
      .select({ value: count() })
      .from(llmJobs)
      .where(inArray(llmJobs.status, ["queued", "processing"])),
    db
      .select({ value: count() })
      .from(llmJobs)
      .where(eq(llmJobs.status, "failed")),
    db
      .select({ value: count() })
      .from(llmJobs)
      .where(
        and(
          eq(llmJobs.status, "queued"),
          isNull(llmJobs.queueEnqueuedAt),
          or(
            lt(llmJobs.dispatchPendingAt, dispatchStaleBefore),
            and(
              isNull(llmJobs.dispatchPendingAt),
              lt(llmJobs.queuedAt, dispatchStaleBefore),
            ),
          ),
        ),
      ),
    db
      .select({ value: count() })
      .from(campaignExportJobs)
      .where(
        and(
          eq(campaignExportJobs.status, "queued"),
          isNull(campaignExportJobs.queueEnqueuedAt),
          lt(campaignExportJobs.createdAt, dispatchStaleBefore),
        ),
      ),
    db
      .select({ value: count() })
      .from(emailNotifications)
      .where(eq(emailNotifications.status, "pending")),
    db
      .select({ value: count() })
      .from(integrationDeadLetters)
      .where(eq(integrationDeadLetters.status, "pending")),
    db
      .select({ value: count() })
      .from(runAllRuns)
      .where(
        inArray(runAllRuns.status, [
          "planning",
          "waiting_for_recommendation",
          "dispatching",
          "processing",
        ]),
      ),
    db
      .select({ value: count() })
      .from(caseRefreshes)
      .where(
        inArray(caseRefreshes.status, [
          "planned",
          "waiting_for_review",
          "queued",
          "running",
          "partial",
        ]),
      ),
    db
      .select({ value: count() })
      .from(clinicalReviewTasks)
      .where(inArray(clinicalReviewTasks.status, ["open", "claimed"])),
    db
      .select({
        value: sql<number>`coalesce(sum(${analysisAdmissionReservations.weight}), 0)`,
      })
      .from(analysisAdmissionReservations)
      .where(
        and(
          eq(analysisAdmissionReservations.state, "active"),
          gt(analysisAdmissionReservations.leaseExpiresAt, new Date()),
        ),
      ),
  ]);
  const values = results.map((result) =>
    result.status === "fulfilled" ? Number(result.value[0]?.value ?? 0) : null,
  );
  const activeJobs = values[0] ?? null;
  const failedJobs = values[1] ?? null;
  const pendingLlmDispatches = values[2] ?? null;
  const pendingCampaignDispatches = values[3] ?? null;
  const pendingDispatches =
    pendingLlmDispatches === null || pendingCampaignDispatches === null
      ? null
      : pendingLlmDispatches + pendingCampaignDispatches;
  const pendingEmails = values[4] ?? null;
  const deadLetters = values[5] ?? null;
  const activeRuns = values[6] ?? null;
  const activeRefreshes = values[7] ?? null;
  const openClinicalReviews = values[8] ?? null;
  const admissionWeight = values[9] ?? null;
  const [activation, preparedReleases] = await Promise.all([
    db.query.releaseActivations.findFirst({
      where: eq(releaseActivations.id, "global"),
    }),
    db
      .select({ id: releaseSets.id })
      .from(releaseSets)
      .where(eq(releaseSets.status, "prepared")),
  ]);
  const criticalResults = await Promise.allSettled([
    activation
      ? db
          .select({ value: count() })
          .from(llmJobs)
          .where(
            and(
              eq(llmJobs.releaseSetId, activation.activeReleaseSetId),
              eq(llmJobs.status, "failed"),
            ),
          )
      : Promise.resolve([{ value: 0 }]),
    db.all<{ value: number; awaitingPdf: number; failedPdf: number }>(sql`
      WITH terminal_items AS (
        SELECT jobs.id, items.work_type,
          CASE WHEN jobs.status = 'completed' AND items.status = 'retrying'
            AND items.failure_code = 'pdf_pending' AND items.canonical_job_id = jobs.id
            AND EXISTS (
              SELECT 1 FROM case_refreshes refresh JOIN release_contracts contract
                ON contract.release_set_id = refresh.release_set_id AND contract.report_family = items.work_type
              WHERE refresh.id = items.refresh_id AND refresh.release_set_id = jobs.release_set_id
                AND contract.requires_pdf = 1 AND contract.prompt_version = jobs.prompt_version
                AND contract.schema_version = jobs.schema_version AND contract.policy_version = jobs.policy_version
            ) THEN 1 ELSE 0 END AS awaits_pdf
        FROM llm_jobs jobs
        INNER JOIN case_refresh_items items
          ON items.id = jobs.refresh_item_id
        WHERE jobs.status IN ('completed', 'failed', 'canceled')
          AND items.status NOT IN (
            'completed', 'failed', 'canceled', 'excluded', 'not_applicable'
          )
      ), pdf_status AS (
        SELECT awaits_pdf, CASE WHEN awaits_pdf = 1 THEN CASE work_type
          WHEN 'trial_candidate_assessment' THEN (SELECT pdf_key FROM trial_search_pdfs p WHERE p.id = terminal_items.id)
          WHEN 'guideline_analysis' THEN (SELECT r.pdf_key FROM guideline_jobs j JOIN guideline_analysis_runs r ON r.id = j.result_id WHERE j.id = terminal_items.id)
          WHEN 'second_opinion' THEN (SELECT r.pdf_key FROM guideline_jobs j JOIN second_opinion_reports r ON r.id = j.result_id WHERE j.id = terminal_items.id)
          WHEN 'molecular_tumor_board' THEN (SELECT pdf_key FROM molecular_tumor_board_reports r WHERE r.id = terminal_items.id)
        END END AS pdf_key FROM terminal_items
      )
      SELECT count(*) FILTER (WHERE awaits_pdf = 0) AS value,
        count(*) FILTER (WHERE awaits_pdf = 1 AND pdf_key IS NOT 'failed') AS awaitingPdf,
        count(*) FILTER (WHERE awaits_pdf = 1 AND pdf_key = 'failed') AS failedPdf
      FROM pdf_status
      `),
    db
      .select({ value: count() })
      .from(patientAnalysisState)
      .where(
        and(
          eq(patientAnalysisState.currentness, "current"),
          isNull(patientAnalysisState.artifactProvenanceId),
        ),
      ),
  ]);
  const env = getRuntimeEnv();
  // Historical failures and normal in-flight work are context, not incidents.
  const criticalCounts = criticalResults.map((result) =>
    result.status === "fulfilled" ? Number(result.value[0]?.value ?? 0) : null,
  );
  const [
    currentReleaseFailures,
    canonicalDivergence,
    missingCurrentProvenance,
  ] = criticalCounts;
  const pdfCounts = criticalResults[1];
  const awaitingReportPdfs =
    pdfCounts.status === "fulfilled"
      ? Number(pdfCounts.value[0]?.awaitingPdf ?? 0)
      : null;
  const failedReportPdfs =
    pdfCounts.status === "fulfilled"
      ? Number(pdfCounts.value[0]?.failedPdf ?? 0)
      : null;
  const status =
    criticalCounts.some((value) => value !== null && value > 0) ||
    (failedReportPdfs ?? 0) > 0
      ? "critical"
      : [...values, ...criticalCounts].some((value) => value === null)
        ? "unavailable"
        : [
              pendingDispatches,
              pendingEmails,
              deadLetters,
              openClinicalReviews,
              awaitingReportPdfs,
            ].some((value) => value !== null && value > 0)
          ? "warning"
          : "healthy";
  return {
    activeJobs: activeJobs ?? null,
    failedJobs: failedJobs ?? null,
    pendingDispatches,
    pendingEmails: pendingEmails ?? null,
    deadLetters: deadLetters ?? null,
    activeRuns: activeRuns ?? null,
    activeRefreshes,
    openClinicalReviews,
    awaitingReportPdfs,
    failedReportPdfs,
    admissionWeight,
    currentReleaseFailures: currentReleaseFailures ?? null,
    invariants: {
      canonicalDivergence: canonicalDivergence ?? null,
      missingCurrentProvenance: missingCurrentProvenance ?? null,
    },
    status,
    refreshedAt: new Date().toISOString(),
    releases: {
      activeReleaseSetId: activation?.activeReleaseSetId ?? null,
      previousReleaseSetId: activation?.previousReleaseSetId ?? null,
      activationRevision: activation?.revision ?? 0,
      preparedReleaseSetIds: preparedReleases.map(({ id }) => id),
      caregiverManage: env.CAREGIVER_MANAGE_CAPABILITIES_V1 === "true",
      professionalWorkflows:
        env.PROFESSIONAL_GRANTED_PATIENT_WORKFLOWS === "true",
    },
  };
}
