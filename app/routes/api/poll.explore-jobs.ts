import { and, eq, sql } from "drizzle-orm";
import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { db } from "~/lib/database/db.server";
import { guidelineJobs, secondOpinionReports } from "~/lib/database/schema";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { listDeepSearchReports } from "~/lib/services/deep-search-worker.server";
import {
  resolveSecondOpinionStatus,
  resolveUpdatedAt,
} from "~/lib/services/explore-status.server";
import { listMolecularTumorBoardTasks } from "~/lib/services/molecular-tumor-board.server";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import { getPatientGuidelineStatus } from "~/lib/services/patient-dashboard.server";
import { getLatestTrialMatchingJob } from "~/lib/services/trial-matching.worker.server";
import { getUserLanguage } from "~/lib/services/user-language.server";
import { requireUser } from "~/middlewares/auth-guard";

const PENDING_STATUSES = new Set(["queued", "processing", "pending"]);

function isPendingStatus(status: string | null | undefined) {
  if (!status) return false;
  return PENDING_STATUSES.has(status);
}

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
    molecularTasks,
    latestSecondOpinionJob,
    latestSecondOpinionReport,
  ] = await Promise.all([
    getPatientGuidelineStatus(patientId, language),
    listDeepSearchReports(patientId, { limit: 1 }),
    getLatestTrialMatchingJob(patientId),
    listMolecularTumorBoardTasks(patientId, { limit: 1 }),
    db.query.guidelineJobs.findFirst({
      where: and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.type, "second-opinion"),
        eq(
          sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      ),
      orderBy: (job, { desc: orderDesc }) => [orderDesc(job.queuedAt)],
    }),
    db.query.secondOpinionReports.findFirst({
      where: and(
        eq(secondOpinionReports.patientId, patientId),
        eq(
          sql<string>`coalesce(${secondOpinionReports.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      ),
      orderBy: (report, { desc: orderDesc }) => [orderDesc(report.generatedAt)],
    }),
  ]);

  const latestDeepSearch = deepSearchReports[0] ?? null;
  const latestMolecularTask = molecularTasks[0] ?? null;
  const secondOpinion = resolveSecondOpinionStatus(
    latestSecondOpinionJob ?? null,
    latestSecondOpinionReport ?? null,
  );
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
      latestSecondOpinionJob?.id ?? "",
      latestSecondOpinionReport?.id ?? "",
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
    isPendingStatus(guidelineStatus.state) ||
    isPendingStatus(secondOpinion.state) ||
    isPendingStatus(latestDeepSearch?.status) ||
    isPendingStatus(trialJob?.status) ||
    isPendingStatus(latestMolecularTask?.status);

  return data({
    signature,
    hasPendingJobs,
  });
}
