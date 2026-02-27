import { and, eq, sql } from "drizzle-orm";
import { data, redirect } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  deepSearchReports,
  guidelineJobs,
  secondOpinionReports,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { listDeepSearchReports } from "~/lib/services/deep-search-worker.server";
import { listMolecularTumorBoardTasks } from "~/lib/services/molecular-tumor-board.server";
import { getPatientGuidelineStatus } from "~/lib/services/patient-dashboard.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { getLatestTrialMatchingJob } from "~/lib/services/trial-matching.worker.server";
import { requireUser } from "~/middlewares/auth-guard";
import ExploreRoute, {
  meta,
  resolveSecondOpinionStatus,
  resolveUpdatedAt,
} from "~/routes/dashboard/explore";
import type { Route } from "./+types/explore";

export { meta };

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw redirect("/dashboard/caregiver/overview");
  }

  const proxyPatientId = params.proxyPatientId;
  if (!proxyPatientId) {
    throw new Response("Proxy patient id is required", { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);

  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  const aiLanguage = languageResolution.language;

  const [
    guidelineStatus,
    deepSearchReportRows,
    deepSearchTotals,
    trialJob,
    molecularTasks,
    latestSecondOpinionJob,
    latestSecondOpinionReport,
  ] = await Promise.all([
    getPatientGuidelineStatus(proxyPatient.id, aiLanguage),
    listDeepSearchReports(proxyPatient.id, { limit: 1 }),
    db
      .select({ total: sql<number>`count(*)` })
      .from(deepSearchReports)
      .where(eq(deepSearchReports.patientId, proxyPatient.id)),
    getLatestTrialMatchingJob(proxyPatient.id),
    listMolecularTumorBoardTasks(proxyPatient.id, { limit: 1 }),
    db.query.guidelineJobs.findFirst({
      where: and(
        eq(guidelineJobs.patientId, proxyPatient.id),
        eq(guidelineJobs.type, "second-opinion"),
        eq(
          sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
          aiLanguage,
        ),
      ),
      orderBy: (job, { desc: orderDesc }) => [orderDesc(job.queuedAt)],
    }),
    db.query.secondOpinionReports.findFirst({
      where: and(
        eq(secondOpinionReports.patientId, proxyPatient.id),
        eq(
          sql<string>`coalesce(${secondOpinionReports.language}, ${DEFAULT_LANGUAGE})`,
          aiLanguage,
        ),
      ),
      orderBy: (report, { desc: orderDesc }) => [orderDesc(report.generatedAt)],
    }),
  ]);

  const deepSearchReportCount = deepSearchTotals.at(0)?.total ?? 0;
  const latestDeepSearch = deepSearchReportRows[0] ?? null;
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

  return data({
    guidelineStatus,
    deepSearch: {
      latestReport: latestDeepSearch,
      reportCount: deepSearchReportCount,
    },
    trials: {
      job: trialJob,
      updatedAt: trialUpdatedAt,
    },
    molecularTumorBoard: {
      latestTask: latestMolecularTask,
    },
    secondOpinion,
  });
}

export default ExploreRoute;

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
