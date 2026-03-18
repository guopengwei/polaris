import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, eq, sql } from "drizzle-orm";
import { data, redirect } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  deepSearchReports,
  guidelineJobs,
  secondOpinionReports,
  userGuidelineSelections,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { listDeepSearchReports } from "~/lib/services/deep-search-worker.server";
import {
  requestGuidelineRecommendations,
  scheduleGuidelineAnalysisJob,
  scheduleGuidelineRecommendationJob,
} from "~/lib/services/guideline-worker.server";
import {
  getTumorBoardSources,
  listMolecularTumorBoardTasks,
  startMolecularTumorBoardTask,
} from "~/lib/services/molecular-tumor-board.server";
import { getPatientGuidelineStatus } from "~/lib/services/patient-dashboard.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import {
  getHisExportResult,
  getHisExportStatus,
  getLatestCompletedGuideline,
  getPatientEducationResult,
  getPatientEducationStatus,
  scheduleHisExportJob,
  schedulePatientEducationJob,
} from "~/lib/services/pro-reports.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { scheduleSecondOpinionJob } from "~/lib/services/second-opinion-worker.server";
import { DEFAULT_TRIAL_ASSESSMENT_LIMIT } from "~/lib/services/trial-matching/constants";
import {
  getLatestTrialMatchingJob,
  triggerTrialMatchingJob,
} from "~/lib/services/trial-matching.worker.server";
import { requireUser } from "~/middlewares/auth-guard";
import type {
  RunAllActionData,
  RunAllToolId,
} from "~/routes/dashboard/explore";
import ExploreRoute, {
  meta,
  resolveSecondOpinionStatus,
  resolveUpdatedAt,
} from "~/routes/dashboard/explore";
import type { Route } from "./+types/explore";

type RouteLoaderContext = {
  cloudflare: {
    env: Env;
  };
};

type GuidelineRecommendation = {
  guidelineId: string;
  rationale: string;
  confidence: number;
};

type ProxyExploreActionData =
  | RunAllActionData
  | {
      success: true;
      intent:
        | typeof SCHEDULE_HIS_EXPORT_INTENT
        | typeof SCHEDULE_PATIENT_EDUCATION_INTENT;
      jobId: string;
    }
  | {
      success: false;
      intent?:
        | typeof RUN_ALL_INTENT
        | typeof SCHEDULE_HIS_EXPORT_INTENT
        | typeof SCHEDULE_PATIENT_EDUCATION_INTENT;
      error: string;
      creditBalance?: number;
      freeTrialRemaining?: number;
      failedTools?: RunAllToolId[];
    };

const RUN_ALL_INTENT = "run-all";
const SCHEDULE_HIS_EXPORT_INTENT = "scheduleHisExport";
const SCHEDULE_PATIENT_EDUCATION_INTENT = "schedulePatientEducation";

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
  const isProfessional =
    "isProfessional" in user &&
    Boolean((user as { isProfessional?: boolean }).isProfessional);

  const [
    guidelineStatus,
    deepSearchReportRows,
    deepSearchTotals,
    trialJob,
    molecularTasks,
    latestSecondOpinionJob,
    latestSecondOpinionReport,
    latestGuideline,
    hisExportJob,
    patientEducationJob,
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
    isProfessional
      ? getLatestCompletedGuideline(proxyPatient.id)
      : Promise.resolve(null),
    isProfessional
      ? getHisExportStatus(proxyPatient.id)
      : Promise.resolve(null),
    isProfessional
      ? getPatientEducationStatus(proxyPatient.id)
      : Promise.resolve(null),
  ]);

  const [hisExportResult, patientEducationResult] = await Promise.all([
    isProfessional
      ? getHisExportResult(hisExportJob?.resultRef)
      : Promise.resolve(null),
    isProfessional
      ? getPatientEducationResult(patientEducationJob?.resultRef)
      : Promise.resolve(null),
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
    language: aiLanguage,
    isProfessional,
    latestGuideline,
    hisExportJob,
    hisExportResult,
    patientEducationJob,
    patientEducationResult,
  });
}

export async function action({
  request,
  params,
  context,
}: Route.ActionArgs & { context: RouteLoaderContext }) {
  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);
  const proxyPatientId = params.proxyPatientId;

  if (!proxyPatientId) {
    return data<RunAllActionData>(
      {
        success: false,
        error: uiCopy.common.messages.invalidRequest,
      },
      { status: 400 },
    );
  }

  const formData = await request.formData();
  const intent = formData.get("intent");
  const normalizedIntent = typeof intent === "string" ? intent : undefined;

  try {
    const { user } = await requireUser(request);
    if (!isCaregiverRole(user.role)) {
      throw new Response("Forbidden", { status: 403 });
    }

    const { proxyPatient, billingUserId } = await resolveProxyContext(
      user.id,
      proxyPatientId,
    );

    let env = context.cloudflare?.env as Env | undefined;
    if (!env) {
      try {
        env = getRuntimeEnv();
      } catch (runtimeError) {
        console.error("Proxy explore action missing env context", {
          hasContext: !!context,
          hasCloudflare: !!context?.cloudflare,
          url: request.url,
          method: request.method,
          error: runtimeError instanceof Error ? runtimeError.message : null,
        });
        return data<ProxyExploreActionData>(
          {
            success: false,
            intent:
              normalizedIntent === SCHEDULE_HIS_EXPORT_INTENT ||
              normalizedIntent === SCHEDULE_PATIENT_EDUCATION_INTENT
                ? normalizedIntent
                : RUN_ALL_INTENT,
            error: uiCopy.errors.serverConfiguration,
          },
          { status: 500 },
        );
      }
    }

    const languageResolution = await resolveEffectiveAiLanguageResolution({
      request,
      user,
    });
    const language = languageResolution.language;

    if (normalizedIntent === SCHEDULE_HIS_EXPORT_INTENT) {
      const guidelineJobId = formData.get("guidelineJobId");
      if (typeof guidelineJobId !== "string" || !guidelineJobId.trim()) {
        return data<ProxyExploreActionData>(
          {
            success: false,
            intent: SCHEDULE_HIS_EXPORT_INTENT,
            error: uiCopy.common.messages.invalidRequest,
          },
          { status: 400 },
        );
      }

      const jobId = await scheduleHisExportJob(env, {
        patientId: proxyPatient.id,
        userId: billingUserId,
        userRole: user.role,
        language,
        guidelineJobId: guidelineJobId.trim(),
      });

      return data<ProxyExploreActionData>({
        success: true,
        intent: SCHEDULE_HIS_EXPORT_INTENT,
        jobId,
      });
    }

    if (normalizedIntent === SCHEDULE_PATIENT_EDUCATION_INTENT) {
      const jobId = await schedulePatientEducationJob(env, {
        patientId: proxyPatient.id,
        userId: billingUserId,
        userRole: user.role,
        language,
      });

      return data<ProxyExploreActionData>({
        success: true,
        intent: SCHEDULE_PATIENT_EDUCATION_INTENT,
        jobId,
      });
    }

    if (normalizedIntent !== RUN_ALL_INTENT) {
      return data<ProxyExploreActionData>(
        {
          success: false,
          intent:
            normalizedIntent === SCHEDULE_HIS_EXPORT_INTENT ||
            normalizedIntent === SCHEDULE_PATIENT_EDUCATION_INTENT
              ? normalizedIntent
              : undefined,
          error: "unknown_intent",
        },
        { status: 400 },
      );
    }

    recordAiLanguageResolution({
      env,
      feature: "guidelines.recommendation",
      userRole: user.role,
      resolution: languageResolution,
    });

    const recommendationJob = await scheduleGuidelineRecommendationJob(env, {
      patientId: proxyPatient.id,
      userId: billingUserId,
      userRole: user.role,
      limit: 1,
      language,
    });

    let recommendations = extractRecommendationResultsFromPayload(
      recommendationJob.result,
    );

    if (recommendations.length === 0) {
      const directRecommendations = await requestGuidelineRecommendations(
        env,
        proxyPatient.id,
        {
          language,
          limit: 1,
        },
      );
      recommendations = directRecommendations.recommendations;
    }

    const recommendedGuidelineId = recommendations[0]?.guidelineId ?? null;
    if (!recommendedGuidelineId) {
      return data<RunAllActionData>(
        {
          success: false,
          intent: RUN_ALL_INTENT,
          error: "no_recommendations",
        },
        { status: 422 },
      );
    }

    const now = new Date();
    await db
      .insert(userGuidelineSelections)
      .values({
        patientId: proxyPatient.id,
        selectedGuidelineId: recommendedGuidelineId,
        selectedAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [userGuidelineSelections.patientId],
        set: {
          selectedGuidelineId: recommendedGuidelineId,
          selectedAt: now,
          updatedAt: now,
        },
      });

    for (const feature of [
      "guidelines.analysis",
      "second-opinion",
      "trials",
      "molecular-tumor-board",
    ]) {
      recordAiLanguageResolution({
        env,
        feature,
        userRole: user.role,
        resolution: languageResolution,
      });
    }

    const sources = await getTumorBoardSources(proxyPatient.id);
    const runAllTasks: Array<{
      tool: RunAllToolId;
      promise: Promise<unknown>;
    }> = [
      {
        tool: "guidelineAnalysis",
        promise: scheduleGuidelineAnalysisJob(env, {
          patientId: proxyPatient.id,
          guidelineId: recommendedGuidelineId,
          userId: billingUserId,
          userRole: user.role,
          language,
        }),
      },
      {
        tool: "secondOpinion",
        promise: scheduleSecondOpinionJob(env, {
          patientId: proxyPatient.id,
          guidelineId: recommendedGuidelineId,
          userId: billingUserId,
          userRole: user.role,
          language,
        }),
      },
      {
        tool: "trials",
        promise: triggerTrialMatchingJob(env, {
          patientId: proxyPatient.id,
          requestedBy: billingUserId,
          userRole: user.role,
          language,
          assessmentLimit: DEFAULT_TRIAL_ASSESSMENT_LIMIT,
        }),
      },
      {
        tool: "molecularTumorBoard",
        promise:
          sources.pathologyReport && sources.genomicsReport
            ? startMolecularTumorBoardTask(env, {
                patientId: proxyPatient.id,
                billingUserId,
                userRole: user.role,
                sources,
                language,
              })
            : Promise.reject(new Error("missing_sources")),
      },
    ];

    const runAllResults = await Promise.all(
      runAllTasks.map(async ({ tool, promise }) => {
        try {
          await promise;
          return { tool, success: true as const };
        } catch (taskError) {
          return {
            tool,
            success: false as const,
            error:
              taskError instanceof Error ? taskError.message : "unknown_error",
          };
        }
      }),
    );
    const failedTools = runAllResults
      .filter((result) => !result.success)
      .map((result) => result.tool);
    const startedTools = runAllResults
      .filter((result) => result.success)
      .map((result) => result.tool);

    if (failedTools.length > 0) {
      console.error("Proxy run-all partial failures", {
        failedTools,
        errors: runAllResults
          .filter((result) => !result.success)
          .map((result) => result.error),
      });
    }

    if (startedTools.length === 0) {
      return data<RunAllActionData>(
        {
          success: false,
          intent: RUN_ALL_INTENT,
          error: "run_all_failed",
          failedTools,
        },
        { status: 500 },
      );
    }

    return data<RunAllActionData>({
      success: true,
      intent: RUN_ALL_INTENT,
      guidelineId: recommendedGuidelineId,
      recommendationJobId: recommendationJob.jobId ?? null,
      failedTools,
      startedTools,
    });
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    if (error instanceof PaymentRequiredError) {
      return data<ProxyExploreActionData>(
        {
          success: false,
          intent:
            normalizedIntent === SCHEDULE_HIS_EXPORT_INTENT ||
            normalizedIntent === SCHEDULE_PATIENT_EDUCATION_INTENT
              ? normalizedIntent
              : RUN_ALL_INTENT,
          error: "payment_required",
          creditBalance: error.creditBalance,
          freeTrialRemaining: error.freeTrialRemaining,
        },
        { status: 402 },
      );
    }

    console.error("Proxy explore action error", error);
    return data<ProxyExploreActionData>(
      {
        success: false,
        intent:
          normalizedIntent === SCHEDULE_HIS_EXPORT_INTENT ||
          normalizedIntent === SCHEDULE_PATIENT_EDUCATION_INTENT
            ? normalizedIntent
            : RUN_ALL_INTENT,
        error:
          error instanceof Error ? error.message : uiCopy.errors.unexpected,
      },
      { status: 500 },
    );
  }
}

function extractRecommendationResultsFromPayload(
  payload: unknown,
): GuidelineRecommendation[] {
  if (!payload || typeof payload !== "object") return [];
  const parsed = payload as Record<string, unknown>;
  if (!Array.isArray(parsed.recommendations)) return [];
  return parsed.recommendations as GuidelineRecommendation[];
}

export default ExploreRoute;

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
