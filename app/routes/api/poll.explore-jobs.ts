import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { listDeepSearchReports } from "~/lib/services/deep-search-worker.server";
import { resolveUpdatedAt } from "~/lib/services/explore-status";
import {
  getGuidelinePollingStatus,
  getLatestMolecularTumorBoardPollingTask,
  getLatestTrialMatchingPollingJob,
  getSecondOpinionPollingSnapshot,
  isPendingPollingStatus,
} from "~/lib/services/llm-jobs.server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import {
  getHisExportStatus,
  getPatientEducationStatus,
} from "~/lib/services/pro-reports.server";
import { getLatestRunAllPollingStatus } from "~/lib/services/run-all-orchestrator.server";
import { getUserLanguage } from "~/lib/services/user-language.server";
import { isUserProfessional, requireUser } from "~/middlewares/auth-guard";

const ACTIVE_RUN_ALL_POLLING_STATUSES = new Set([
  "planning",
  "waiting_for_recommendation",
  "dispatching",
  "processing",
]);

export async function loader({ request, context }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const isProfessional = isUserProfessional(user);
  const url = new URL(request.url);
  const patientIdParam = url.searchParams.get("patientId");
  const audienceParam = url.searchParams.get("audience");

  if (patientIdParam !== null && !patientIdParam.trim()) {
    return data(
      {
        error: "patient_id_required",
        errorCode: "patient_id_required",
      },
      { status: 400 },
    );
  }

  const patientId = patientIdParam?.trim() ?? user.id;
  await assertPatientCapability(user.id, patientId, "clinical-report.read");
  const guidelineAudience =
    audienceParam === "all"
      ? "all"
      : audienceParam === "caregiver"
        ? ("caregiver" as const)
        : "patient";
  const language =
    patientId === user.id || guidelineAudience !== "patient"
      ? (
          await resolveEffectiveAiLanguageResolution({
            request,
            user,
          })
        ).language
      : await getUserLanguage(patientId);

  const [
    guidelineStatus,
    deepSearchReports,
    trialJob,
    latestMolecularTask,
    secondOpinion,
    hisExportJob,
    patientEducationJob,
    latestRunAll,
  ] = await Promise.all([
    getGuidelinePollingStatus(patientId, language, guidelineAudience),
    listDeepSearchReports(patientId, { limit: 1 }),
    getLatestTrialMatchingPollingJob(patientId),
    getLatestMolecularTumorBoardPollingTask(patientId),
    getSecondOpinionPollingSnapshot(patientId, language),
    isProfessional ? getHisExportStatus(patientId) : Promise.resolve(null),
    isProfessional
      ? getPatientEducationStatus(patientId)
      : Promise.resolve(null),
    context?.cloudflare?.env
      ? getLatestRunAllPollingStatus(patientId, context.cloudflare.env)
      : getLatestRunAllPollingStatus(patientId),
  ]);

  const latestDeepSearch = deepSearchReports[0] ?? null;
  const trialUpdatedAt = trialJob
    ? resolveUpdatedAt(
        trialJob.completedAt,
        trialJob.updatedAt,
        trialJob.startedAt,
        trialJob.queuedAt,
        trialJob.createdAt,
      )
    : null;
  const molecularUpdatedAt = resolveUpdatedAt(
    latestMolecularTask?.completedAt,
    latestMolecularTask?.startedAt,
    latestMolecularTask?.queuedAt,
    latestMolecularTask?.updatedAt,
  );

  const signature = [
    [
      "guideline",
      guidelineStatus.state,
      guidelineStatus.guidelineId ?? "",
      guidelineStatus.updatedAt ?? "",
    ].join("|"),
    [
      "secondOpinion",
      secondOpinion.state,
      secondOpinion.updatedAt ?? "",
      secondOpinion.jobId ?? "",
      secondOpinion.reportId ?? "",
    ].join("|"),
    [
      "deepSearch",
      latestDeepSearch?.id ?? "",
      latestDeepSearch?.status ?? "",
      latestDeepSearch?.updatedAt ?? "",
    ].join("|"),
    [
      "trials",
      trialJob?.id ?? "",
      trialJob?.status ?? "",
      trialUpdatedAt ?? "",
      trialJob?.matchCount ?? "",
      trialJob?.liveMatchCount ?? "",
    ].join("|"),
    [
      "molecularTumorBoard",
      latestMolecularTask?.taskId ?? "",
      latestMolecularTask?.status ?? "",
      molecularUpdatedAt ?? "",
    ].join("|"),
    [
      "hisExport",
      hisExportJob?.id ?? "",
      hisExportJob?.status ?? "",
      hisExportJob?.updatedAt?.toString() ?? "",
    ].join("|"),
    [
      "patientEducation",
      patientEducationJob?.id ?? "",
      patientEducationJob?.status ?? "",
      patientEducationJob?.updatedAt?.toString() ?? "",
    ].join("|"),
    [
      "runAll",
      latestRunAll?.id ?? "",
      latestRunAll?.status ?? "",
      formatPollTimestamp(latestRunAll?.updatedAt),
      latestRunAll?.recommendedGuidelineId ?? "",
      latestRunAll?.childSignature ?? "",
    ].join("|"),
  ].join("~");

  const hasPendingJobs =
    isPendingPollingStatus(guidelineStatus.state) ||
    isPendingPollingStatus(secondOpinion.state) ||
    isPendingPollingStatus(latestDeepSearch?.status) ||
    isPendingPollingStatus(trialJob?.status) ||
    isPendingPollingStatus(latestMolecularTask?.status) ||
    isPendingPollingStatus(hisExportJob?.status) ||
    isPendingPollingStatus(patientEducationJob?.status) ||
    isRunAllPending(latestRunAll?.status);

  return data({
    signature,
    hasPendingJobs,
  });
}

function isRunAllPending(status: string | null | undefined) {
  return status ? ACTIVE_RUN_ALL_POLLING_STATUSES.has(status) : false;
}

function formatPollTimestamp(value: Date | string | number | null | undefined) {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? value : new Date(parsed).toISOString();
}
