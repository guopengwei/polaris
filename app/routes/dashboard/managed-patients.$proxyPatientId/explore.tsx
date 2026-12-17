import { getRuntimeEnv } from "@workers/shared/bindings";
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
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import { listDeepSearchReports } from "~/lib/services/deep-search-worker.server";
import { listMolecularTumorBoardTasks } from "~/lib/services/molecular-tumor-board.server";
import { getPatientGuidelineStatus } from "~/lib/services/patient-dashboard.server";
import {
  requirePatientWorkspaceCapability,
  resolvePatientWorkspaceAccess,
} from "~/lib/services/patient-workspace-access-request.server";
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
import {
  getLatestRunAllPollingSnapshot,
  recoverRunAllDispatches,
  startProxyPatientRunAll,
} from "~/lib/services/run-all-orchestrator.server";
import { getLatestTrialMatchingJob } from "~/lib/services/trial-matching.worker.server";
import { readTaskOperationId } from "~/lib/task-state";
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

const logger = /* @__PURE__ */ createLogger(
  "dashboard.managed-patients.$proxyPatientId.explore",
);

type RouteLoaderContext = {
  cloudflare?: {
    env: Env;
    ctx: ExecutionContext;
  };
};

type ProxyExploreActionData =
  | RunAllActionData
  | {
      success: true;
      intent:
        | typeof SCHEDULE_HIS_EXPORT_INTENT
        | typeof SCHEDULE_PATIENT_EDUCATION_INTENT;
      jobId: string;
      operationId?: string | null;
    }
  | {
      success: false;
      intent?:
        | typeof RUN_ALL_INTENT
        | typeof SCHEDULE_HIS_EXPORT_INTENT
        | typeof SCHEDULE_PATIENT_EDUCATION_INTENT;
      error: string;
      operationId?: string | null;
      creditBalance?: number;
      freeTrialRemaining?: number;
      failedTools?: RunAllToolId[];
    };

const RUN_ALL_INTENT = "run-all";
const RESOLVE_PRIMARY_CONDITION_INTENT = "resolve-primary-condition";
const SCHEDULE_HIS_EXPORT_INTENT = "scheduleHisExport";
const SCHEDULE_PATIENT_EDUCATION_INTENT = "schedulePatientEducation";

function resolveErrorIntent(normalizedIntent: string | undefined) {
  return normalizedIntent === SCHEDULE_HIS_EXPORT_INTENT ||
    normalizedIntent === SCHEDULE_PATIENT_EDUCATION_INTENT
    ? normalizedIntent
    : RUN_ALL_INTENT;
}

export { meta };

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw redirect("/dashboard/support");
  }

  const proxyPatientId = params.proxyPatientId;
  if (!proxyPatientId) {
    throw new Response("proxy_patient_id_required", { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);
  const workspaceAccess = await resolvePatientWorkspaceAccess(
    request,
    proxyPatient.id,
  );

  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  const aiLanguage = languageResolution.language;
  const isProfessional =
    workspaceAccess.capabilities["professional-report.run"];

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
    latestRunAll,
  ] = await Promise.all([
    getPatientGuidelineStatus(proxyPatient.id, aiLanguage, "all"),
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
      ? getLatestCompletedGuideline(proxyPatient.id, "caregiver")
      : Promise.resolve(null),
    isProfessional
      ? getHisExportStatus(proxyPatient.id)
      : Promise.resolve(null),
    isProfessional
      ? getPatientEducationStatus(proxyPatient.id)
      : Promise.resolve(null),
    getLatestRunAllPollingSnapshot(proxyPatient.id),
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
    latestRunAll,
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
  const operationId = readTaskOperationId(formData);
  const normalizedIntent = typeof intent === "string" ? intent : undefined;

  try {
    const { user } = await requireUser(request);
    if (!isCaregiverRole(user.role)) {
      throw new Response("forbidden", { status: 403 });
    }

    const { proxyPatient, billingUserId } = await resolveProxyContext(
      user.id,
      proxyPatientId,
    );
    if (
      normalizedIntent === SCHEDULE_HIS_EXPORT_INTENT ||
      normalizedIntent === SCHEDULE_PATIENT_EDUCATION_INTENT
    ) {
      await requirePatientWorkspaceCapability(
        request,
        proxyPatient.id,
        "professional-report.run",
      );
    }

    let env = context.cloudflare?.env as Env | undefined;
    if (!env) {
      try {
        env = getRuntimeEnv();
      } catch (runtimeError) {
        logger.error(
          "Proxy explore action missing env context",
          {
            hasContext: !!context,
            hasCloudflare: !!context?.cloudflare,
            method: request.method,
          },
          runtimeError,
        );
        return data<ProxyExploreActionData>(
          {
            success: false,
            intent: resolveErrorIntent(normalizedIntent),
            operationId,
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
            operationId,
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
        audience: "caregiver",
      });

      return data<ProxyExploreActionData>({
        success: true,
        intent: SCHEDULE_HIS_EXPORT_INTENT,
        operationId,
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
        operationId,
        jobId,
      });
    }

    if (
      normalizedIntent !== RUN_ALL_INTENT &&
      normalizedIntent !== RESOLVE_PRIMARY_CONDITION_INTENT
    ) {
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

    for (const feature of [
      "guidelines.recommendation",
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

    let primaryConditionSelection:
      | { patientSnapshotId: string; label: string }
      | undefined;
    if (normalizedIntent === RESOLVE_PRIMARY_CONDITION_INTENT) {
      const patientSnapshotId = formData.get("patientSnapshotId");
      const label = formData.get("primaryConditionLabel");
      if (
        typeof patientSnapshotId !== "string" ||
        !patientSnapshotId.trim() ||
        typeof label !== "string" ||
        !label.trim()
      ) {
        return data<RunAllActionData>(
          {
            success: false,
            intent: RUN_ALL_INTENT,
            error: uiCopy.common.messages.invalidRequest,
          },
          { status: 400 },
        );
      }
      primaryConditionSelection = {
        patientSnapshotId: patientSnapshotId.trim(),
        label: label.trim(),
      };
    }
    const runAll = await startProxyPatientRunAll(env, {
      patientId: proxyPatient.id,
      requestedBy: user.id,
      billingUserId,
      userRole: user.role,
      language,
      ...(primaryConditionSelection
        ? {
            primaryConditionSelection,
          }
        : {}),
    });

    if (!runAll.success) {
      if (runAll.error === "payment_required") {
        return data<RunAllActionData>(
          {
            success: false,
            intent: RUN_ALL_INTENT,
            error: "payment_required",
            creditBalance: runAll.creditBalance,
            freeTrialRemaining: runAll.freeTrialRemaining,
          },
          { status: 402 },
        );
      }

      if (runAll.error === "primary_condition_ambiguous") {
        return data<RunAllActionData>(
          {
            success: false,
            intent: RUN_ALL_INTENT,
            error: runAll.error,
            patientSnapshotId: runAll.patientSnapshotId,
            conditionCandidates: runAll.conditionCandidates,
          },
          { status: 409 },
        );
      }

      return data<RunAllActionData>(
        {
          success: false,
          intent: RUN_ALL_INTENT,
          error: runAll.error,
        },
        { status: runAll.error === "active_run_exists" ? 409 : 500 },
      );
    }

    context.cloudflare?.ctx.waitUntil(
      recoverRunAllDispatches(env).catch((recoveryError) => {
        logger.error(
          "Proxy run-all recovery failed",
          { runAllRunId: runAll.runId },
          recoveryError,
        );
      }),
    );

    return data<RunAllActionData>({
      success: true,
      intent: RUN_ALL_INTENT,
      runAllRunId: runAll.runId,
      guidelineId: null,
      recommendationJobId: null,
      failedTools: [],
      startedTools: runAll.startedTools,
      skippedTools: runAll.skippedTools,
      waitingTools: runAll.waitingTools,
      reservedTools: runAll.reservedTools,
    });
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    if (error instanceof PaymentRequiredError) {
      return data<ProxyExploreActionData>(
        {
          success: false,
          intent: resolveErrorIntent(normalizedIntent),
          operationId,
          error: "payment_required",
          creditBalance: error.creditBalance,
          freeTrialRemaining: error.freeTrialRemaining,
        },
        { status: 402 },
      );
    }

    logger.error("Proxy explore action error", undefined, error);
    return data<ProxyExploreActionData>(
      {
        success: false,
        intent: resolveErrorIntent(normalizedIntent),
        operationId,
        error:
          error instanceof Error ? error.message : uiCopy.errors.unexpected,
      },
      { status: 500 },
    );
  }
}

export default ExploreRoute;

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
