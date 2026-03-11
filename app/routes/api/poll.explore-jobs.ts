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
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import { getUserLanguage } from "~/lib/services/user-language.server";
import { requireUser } from "~/middlewares/auth-guard";

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const url = new URL(request.url);
  const patientIdParam = url.searchParams.get("patientId");

  if (patientIdParam !== null && !patientIdParam.trim()) {
    return data({ error: "patientId is required" }, { status: 400 });
  }

  const patientId = patientIdParam?.trim() ?? user.id;
  await assertPatientAccess(user.id, user.role, patientId);
  const language =
    patientId === user.id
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
  ] = await Promise.all([
    getGuidelinePollingStatus(patientId, language),
    listDeepSearchReports(patientId, { limit: 1 }),
    getLatestTrialMatchingPollingJob(patientId),
    getLatestMolecularTumorBoardPollingTask(patientId),
    getSecondOpinionPollingSnapshot(patientId, language),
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
  ].join("~");

  const hasPendingJobs =
    isPendingPollingStatus(guidelineStatus.state) ||
    isPendingPollingStatus(secondOpinion.state) ||
    isPendingPollingStatus(latestDeepSearch?.status) ||
    isPendingPollingStatus(trialJob?.status) ||
    isPendingPollingStatus(latestMolecularTask?.status);

  return data({
    signature,
    hasPendingJobs,
  });
}
