import { and, eq, sql } from "drizzle-orm";
import {
  BookOpenCheckIcon,
  CircleAlertIcon,
  FlaskConicalIcon,
  MessageSquareIcon,
  MicroscopeIcon,
  SearchIcon,
  StethoscopeIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import {
  data,
  Form,
  href,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  useParams,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";

import { HisExportCard } from "~/components/explore/his-export-card";
import { PatientEducationCard } from "~/components/explore/patient-education-card";
import {
  RunAllFailureNotice,
  type RunAllNotice,
} from "~/components/explore/run-all-failure-notice";
import { PageHeader } from "~/components/layout/page-header";
import { PageFeedback } from "~/components/patient/page-feedback";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  StatusBadge,
  type StatusBadgeProps,
} from "~/components/ui/status-badge";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  deepSearchReports,
  guidelineJobs,
  secondOpinionReports,
} from "~/lib/database/schema";
import { usePollingSignatureRevalidation } from "~/lib/hooks/use-polling-signature-revalidation";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { useTranslations } from "~/lib/i18n/context";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { listDeepSearchReports } from "~/lib/services/deep-search-worker.server";
import type { AnalysisStatus } from "~/lib/services/explore-status";
import {
  buildRunAllServiceFailureMessage,
  resolveRunAllActionFailureFeedback,
  resolveRunAllTerminalFailureMessage,
  resolveRunAllTerminalPresentation,
  resolveSecondOpinionFailureMessageFromState,
  resolveSecondOpinionStatus,
  resolveUpdatedAt,
  toIsoString,
} from "~/lib/services/explore-status";
import { listMolecularTumorBoardTasks } from "~/lib/services/molecular-tumor-board.server";
import { getPatientGuidelineStatus } from "~/lib/services/patient-dashboard.server";
import type { getLatestRunAllPollingSnapshot } from "~/lib/services/run-all-orchestrator.server";
import { classifyRunAllChildState } from "~/lib/services/run-all-outcome";
import { getLatestTrialMatchingJob } from "~/lib/services/trial-matching.worker.server";
import { cn } from "~/lib/utils";
import { trackUxEvent } from "~/lib/ux-analytics/client";
import { requireUser } from "~/middlewares/auth-guard";

export { resolveSecondOpinionStatus, resolveUpdatedAt, toIsoString };

const EXPLORE_ROUTE = "/dashboard/explore" as const;
const EXPLORE_POLL_ROUTE = "/api/poll/explore-jobs" as const;

const IN_PROGRESS_STATUSES = new Set(["queued", "processing", "pending"]);
const ACTIVE_RUN_ALL_STATUSES = new Set([
  "planning",
  "waiting_for_recommendation",
  "dispatching",
  "processing",
]);
type ToolStatus = {
  label: string;
  status: StatusBadgeProps["status"];
  updatedAt: string | null;
  pulse?: boolean;
  message?: string;
};

type ToolStat = {
  label: string;
  value: string;
};

type ToolCard = {
  id: string;
  title: string;
  description: string;
  to: string;
  icon: typeof BookOpenCheckIcon;
  status?: ToolStatus;
  stats?: ToolStat[];
  actionLabel?: string;
};

type ProReportJob = {
  id: string;
  status: string;
  resultRef: string | null;
  pdfKey: string | null;
  lastError: string | null;
  queuedAt: string | Date | null;
  claimedAt: string | Date | null;
  completedAt: string | Date | null;
  createdAt: string | Date;
  updatedAt: string | Date;
};

type LatestGuidelineSummary = {
  id: string;
  guidelineId: string | null;
  language: string | null;
  completedAt: string | Date | null;
  createdAt: string | Date;
  updatedAt: string | Date;
};

import type { HisExportResult } from "~/lib/services/pro-reports.server";

type ExploreLoaderData = {
  guidelineStatus: Awaited<ReturnType<typeof getPatientGuidelineStatus>>;
  deepSearch: {
    latestReport:
      | Awaited<ReturnType<typeof listDeepSearchReports>>[number]
      | null;
    reportCount: number;
  };
  trials: {
    job: Awaited<ReturnType<typeof getLatestTrialMatchingJob>>;
    updatedAt: string | null;
  };
  molecularTumorBoard: {
    latestTask:
      | Awaited<ReturnType<typeof listMolecularTumorBoardTasks>>[number]
      | null;
  };
  secondOpinion: ReturnType<typeof resolveSecondOpinionStatus>;
  language: string;
  isProfessional: boolean;
  latestGuideline: LatestGuidelineSummary | null;
  hisExportJob: ProReportJob | null;
  hisExportResult: HisExportResult | null;
  patientEducationJob: ProReportJob | null;
  patientEducationResult: string | null;
  latestRunAll: Awaited<ReturnType<typeof getLatestRunAllPollingSnapshot>>;
};

export type RunAllToolId =
  | "guidelineRecommendation"
  | "guidelineAnalysis"
  | "secondOpinion"
  | "trials"
  | "molecularTumorBoard";

export type RunAllActionData =
  | {
      success: true;
      intent: "run-all";
      runAllRunId: string;
      guidelineId: string | null;
      recommendationJobId: string | null;
      failedTools: RunAllToolId[];
      startedTools: RunAllToolId[];
    }
  | {
      success: false;
      intent?: "run-all";
      error: string;
      creditBalance?: number;
      freeTrialRemaining?: number;
      failedTools?: RunAllToolId[];
      patientSnapshotId?: string;
      conditionCandidates?: Array<{ label: string }>;
    };

type ExploreActionData =
  | RunAllActionData
  | {
      success: true;
      intent: "scheduleHisExport" | "schedulePatientEducation";
      jobId: string;
    }
  | {
      success: false;
      intent?: "run-all" | "scheduleHisExport" | "schedulePatientEducation";
      error: string;
      creditBalance?: number;
      freeTrialRemaining?: number;
      patientSnapshotId?: string;
      conditionCandidates?: Array<{ label: string }>;
      failedTools?: RunAllToolId[];
    };

export const meta: MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).dashboard.explore.breadcrumb },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.explore.breadcrumb"),
    to: EXPLORE_ROUTE,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const isDirectPatientExploreRequest =
    new URL(request.url).pathname.replace(/\/$/, "") === EXPLORE_ROUTE;
  if (isPatientRole(user.role) && isDirectPatientExploreRequest) {
    throw redirect("/dashboard/guidelines");
  }
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }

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
    getPatientGuidelineStatus(user.id, aiLanguage),
    listDeepSearchReports(user.id, { limit: 1 }),
    db
      .select({ total: sql<number>`count(*)` })
      .from(deepSearchReports)
      .where(eq(deepSearchReports.patientId, user.id)),
    getLatestTrialMatchingJob(user.id),
    listMolecularTumorBoardTasks(user.id, { limit: 1 }),
    db.query.guidelineJobs.findFirst({
      where: and(
        eq(guidelineJobs.patientId, user.id),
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
        eq(secondOpinionReports.patientId, user.id),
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
    language: aiLanguage,
    // Pro tools are only available on proxy patient routes (caregiver context).
    // Self-serve patients never see professional features.
    isProfessional: false,
    latestGuideline: null,
    hisExportJob: null,
    hisExportResult: null,
    patientEducationJob: null,
    patientEducationResult: null,
    latestRunAll: null,
  });
}

export default function ExploreRoute() {
  const { proxyPatientId } = useParams();
  const explorePollUrl = proxyPatientId
    ? `${EXPLORE_POLL_ROUTE}?patientId=${encodeURIComponent(
        proxyPatientId,
      )}&audience=caregiver`
    : EXPLORE_POLL_ROUTE;
  const {
    guidelineStatus,
    deepSearch,
    trials,
    molecularTumorBoard,
    secondOpinion,
    isProfessional,
    latestGuideline,
    hisExportJob,
    hisExportResult,
    patientEducationJob,
    patientEducationResult,
    latestRunAll,
  } = useLoaderData<typeof loader>() as ExploreLoaderData;
  const actionData = useActionData<ExploreActionData>();
  const primaryConditionTie =
    actionData?.success === false &&
    actionData.error === "primary_condition_ambiguous" &&
    actionData.patientSnapshotId &&
    actionData.conditionCandidates &&
    actionData.conditionCandidates.length > 1
      ? {
          patientSnapshotId: actionData.patientSnapshotId,
          candidates: actionData.conditionCandidates,
        }
      : null;
  const translations = useTranslations();
  const t = translations.dashboard.explore;
  const runAllToasts = t.runAll.toasts;
  const sidebar = translations.dashboard.sidebar.items;
  const formatRelativeTime = useRelativeTimeFormatter();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const hasPendingRunAllToast = useRef(false);
  const handlePollingSignature = usePollingSignatureRevalidation({
    isActive: true,
    revalidate: revalidator.revalidate,
  });
  const latestRunAllRun = latestRunAll?.run ?? null;
  const isRunAllV2 = latestRunAllRun?.orchestrationVersion === 2;
  const runAllSnapshotDescription = isRunAllV2
    ? [
        latestRunAllRun.conditionLabel,
        toIsoString(latestRunAllRun.createdAt)?.slice(0, 10),
      ]
        .filter(Boolean)
        .join(" · ")
    : t.runAll.description;
  const isRunAllActive = Boolean(
    proxyPatientId &&
      latestRunAllRun?.status &&
      ACTIVE_RUN_ALL_STATUSES.has(latestRunAllRun.status),
  );
  const isSubmittedRunAllSnapshot = Boolean(
    proxyPatientId &&
      actionData?.intent === "run-all" &&
      actionData.success &&
      latestRunAllRun?.id === actionData.runAllRunId,
  );
  const runAllChildrenByTool = useMemo(() => {
    return new Map(
      (latestRunAll?.children ?? []).map((child) => [child.tool, child]),
    );
  }, [latestRunAll?.children]);
  const isRunAllSubmitting =
    Boolean(proxyPatientId) &&
    navigation.state === "submitting" &&
    ["run-all", "resolve-primary-condition"].includes(
      String(navigation.formData?.get("intent") ?? ""),
    );
  // Deep search is excluded — "Run All" does not start deep search jobs.
  const hasRunAllProcessingJobs =
    IN_PROGRESS_STATUSES.has(guidelineStatus.state) ||
    IN_PROGRESS_STATUSES.has(secondOpinion.state) ||
    Boolean(trials.job && IN_PROGRESS_STATUSES.has(trials.job.status)) ||
    Boolean(
      molecularTumorBoard.latestTask &&
        IN_PROGRESS_STATUSES.has(molecularTumorBoard.latestTask.status),
    );
  const isRunAllDisabled =
    isRunAllSubmitting || isRunAllActive || hasRunAllProcessingJobs;
  const runAllServiceFailureMessage = buildRunAllServiceFailureMessage(
    runAllToasts.failed,
    translations.common.messages.pleaseTryAgain,
  );
  const runAllFailureMessage = resolveRunAllTerminalFailureMessage({
    status: latestRunAllRun?.status,
    lastError: latestRunAllRun?.lastError,
    noRecommendations: runAllToasts.noRecommendations,
    serviceFailureMessage: runAllServiceFailureMessage,
  });
  const recommendationOutcome = (() => {
    const child = runAllChildrenByTool.get("guidelineRecommendation");
    return child ? classifyRunAllChildState(child) : null;
  })();
  const noGuidelineApplies = Boolean(
    latestRunAllRun?.lastError === "no_recommendations" ||
      (isRunAllV2 &&
        recommendationOutcome?.phase === "terminal" &&
        recommendationOutcome.outcome === "not_applicable"),
  );
  const runAllNotice: RunAllNotice | null = noGuidelineApplies
    ? { level: "info", message: t.runAll.noGuidelineNotice }
    : runAllFailureMessage
      ? { level: "error", message: runAllFailureMessage }
      : null;
  const pendingPollItems = useMemo(() => {
    const items: Array<{ queuedAt: string | null }> = [];
    if (isRunAllActive && latestRunAllRun) {
      items.push({
        queuedAt: toIsoString(latestRunAllRun.createdAt) ?? null,
      });
    }
    if (IN_PROGRESS_STATUSES.has(guidelineStatus.state)) {
      items.push({ queuedAt: guidelineStatus.updatedAt });
    }
    if (
      deepSearch.latestReport &&
      IN_PROGRESS_STATUSES.has(deepSearch.latestReport.status)
    ) {
      items.push({ queuedAt: deepSearch.latestReport.updatedAt });
    }
    if (trials.job && IN_PROGRESS_STATUSES.has(trials.job.status)) {
      items.push({ queuedAt: trials.updatedAt });
    }
    if (
      molecularTumorBoard.latestTask &&
      IN_PROGRESS_STATUSES.has(molecularTumorBoard.latestTask.status)
    ) {
      items.push({ queuedAt: molecularTumorBoard.latestTask.updatedAt });
    }
    if (IN_PROGRESS_STATUSES.has(secondOpinion.state)) {
      items.push({ queuedAt: secondOpinion.updatedAt });
    }
    if (hisExportJob && IN_PROGRESS_STATUSES.has(hisExportJob.status)) {
      items.push({
        queuedAt: resolveUpdatedAt(
          hisExportJob.queuedAt,
          hisExportJob.claimedAt,
          hisExportJob.updatedAt,
          hisExportJob.createdAt,
        ),
      });
    }
    if (
      patientEducationJob &&
      IN_PROGRESS_STATUSES.has(patientEducationJob.status)
    ) {
      items.push({
        queuedAt: resolveUpdatedAt(
          patientEducationJob.queuedAt,
          patientEducationJob.claimedAt,
          patientEducationJob.updatedAt,
          patientEducationJob.createdAt,
        ),
      });
    }
    return items;
  }, [
    deepSearch.latestReport,
    guidelineStatus.state,
    guidelineStatus.updatedAt,
    hisExportJob,
    isRunAllActive,
    latestRunAllRun,
    molecularTumorBoard.latestTask,
    patientEducationJob,
    secondOpinion.state,
    secondOpinion.updatedAt,
    trials.job,
    trials.updatedAt,
  ]);
  const runAllToolLabelMap: Record<RunAllToolId, string> = useMemo(
    () => ({
      guidelineRecommendation: sidebar.guidelines,
      guidelineAnalysis: sidebar.guidelines,
      secondOpinion: translations.dashboard.getSecondOpinion,
      trials: sidebar.trials,
      molecularTumorBoard: sidebar.molecularTumorBoard,
    }),
    [
      sidebar.guidelines,
      sidebar.molecularTumorBoard,
      sidebar.trials,
      translations.dashboard.getSecondOpinion,
    ],
  );

  useEffect(() => {
    void trackUxEvent("explore_opened");
  }, []);

  useTargetedPolling<
    { signature: string; hasPendingJobs?: boolean },
    (typeof pendingPollItems)[number]
  >({
    url: explorePollUrl,
    pendingItems: pendingPollItems,
    onData: (payload) => {
      handlePollingSignature(payload?.signature, {
        revalidateOnFirstSignature: Boolean(payload?.hasPendingJobs),
      });
    },
  });

  useEffect(() => {
    if (!proxyPatientId) {
      hasPendingRunAllToast.current = false;
      return;
    }

    if (
      navigation.state === "submitting" &&
      ["run-all", "resolve-primary-condition"].includes(
        String(navigation.formData?.get("intent") ?? ""),
      )
    ) {
      hasPendingRunAllToast.current = true;
      return;
    }

    if (navigation.state !== "idle" || !hasPendingRunAllToast.current) {
      return;
    }
    hasPendingRunAllToast.current = false;

    if (actionData?.intent !== "run-all") {
      return;
    }

    if (!actionData.success) {
      if (actionData.error === "primary_condition_ambiguous") {
        return;
      }
      if (actionData.error === "no_recommendations") {
        toast.info(t.runAll.noGuidelineNotice);
        return;
      }
      const failedToolLabels = (actionData.failedTools ?? [])
        .map((tool) => runAllToolLabelMap[tool])
        .join(", ");
      const feedback = resolveRunAllActionFailureFeedback({
        error: actionData.error,
        copy: runAllToasts,
        serviceFailureMessage: runAllServiceFailureMessage,
        allFailedMessage: failedToolLabels
          ? formatTranslation(runAllToasts.allFailedTemplate, {
              tools: failedToolLabels,
            })
          : undefined,
      });
      toast[feedback.level](feedback.message);
      return;
    }

    if (actionData.failedTools.length > 0) {
      toast.warning(
        formatTranslation(runAllToasts.partialFailureTemplate, {
          tools: actionData.failedTools
            .map((tool) => runAllToolLabelMap[tool])
            .join(", "),
        }),
      );
      return;
    }

    toast.success(runAllToasts.started);
  }, [
    actionData,
    navigation.formData,
    navigation.state,
    proxyPatientId,
    runAllServiceFailureMessage,
    runAllToasts,
    runAllToolLabelMap,
    t.runAll.noGuidelineNotice,
  ]);

  const analysisStages = translations.dashboard.guidelines.progress.stages;
  const deepSearchStatusLabels =
    translations.dashboard.deepSearch.reportCard.status;
  const trialStatusLabels = translations.dashboard.trials.matching.statusLabels;
  const tumorBoardStatusLabels =
    translations.dashboard.molecularTumorBoard.status;

  const analysisStatusMap: Record<
    AnalysisStatus,
    { label: string; status: StatusBadgeProps["status"] }
  > = {
    queued: {
      label: analysisStages.queued.title,
      status: "queued",
    },
    processing: {
      label: analysisStages.analyzing.title,
      status: "processing",
    },
    pending: {
      label: analysisStages.preparing.title,
      status: "pending",
    },
    completed: {
      label: analysisStages.completed.title,
      status: "completed",
    },
    failed: {
      label: analysisStages.failed.title,
      status: "failed",
    },
    not_started: {
      label: translations.common.status.pending,
      status: "pending",
    },
  };

  const buildAnalysisStatus = (
    state: AnalysisStatus,
    updatedAt: string | null,
  ): ToolStatus => {
    const entry = analysisStatusMap[state] ?? analysisStatusMap.not_started;
    return {
      label: entry.label,
      status: entry.status,
      updatedAt,
      pulse: IN_PROGRESS_STATUSES.has(state),
    };
  };

  const applyRunAllChildStatus = (
    tool: RunAllToolId,
    fallback: ToolStatus,
  ): ToolStatus => {
    if (!isRunAllActive && !isSubmittedRunAllSnapshot && !isRunAllV2) {
      return fallback;
    }

    const child = runAllChildrenByTool.get(tool);
    if (!child) {
      return fallback;
    }

    const state = classifyRunAllChildState(child);
    if (state.phase === "terminal") {
      const presentation = resolveRunAllTerminalPresentation({
        state,
        tool,
        completed: analysisStages.completed.title,
        failed: analysisStages.failed.title,
        notApplicable: t.runAll.statuses.notApplicable,
        guidelineUnavailable: t.runAll.statuses.guidelineUnavailable,
      });
      return {
        ...presentation,
        updatedAt:
          toIsoString(child.completedAt) ??
          toIsoString(child.updatedAt) ??
          fallback.updatedAt,
        pulse: false,
      };
    }

    const status = ["dispatching", "running", "retrying"].includes(state.status)
      ? "processing"
      : "queued";
    return {
      label:
        status === "processing"
          ? analysisStages.preparing.title
          : analysisStages.queued.title,
      status,
      updatedAt: toIsoString(child.updatedAt) ?? fallback.updatedAt,
      pulse: true,
    };
  };

  const guidelineStatusInfo = applyRunAllChildStatus(
    "guidelineAnalysis",
    buildAnalysisStatus(guidelineStatus.state, guidelineStatus.updatedAt),
  );
  const secondOpinionStatusInfo = applyRunAllChildStatus(
    "secondOpinion",
    buildAnalysisStatus(secondOpinion.state, secondOpinion.updatedAt),
  );
  const secondOpinionChild = runAllChildrenByTool.get("secondOpinion");
  const secondOpinionChildState = secondOpinionChild
    ? classifyRunAllChildState(secondOpinionChild)
    : null;
  const secondOpinionFailureMessage =
    resolveSecondOpinionFailureMessageFromState(
      secondOpinionChildState,
      t.runAll.secondOpinionErrors,
    );

  const deepSearchStatusKey = deepSearch.latestReport?.status ?? "pending";
  const deepSearchStatusInfo: ToolStatus = {
    label: deepSearch.latestReport
      ? (deepSearchStatusLabels[
          deepSearchStatusKey as keyof typeof deepSearchStatusLabels
        ] ?? deepSearchStatusKey)
      : translations.common.status.pending,
    status: deepSearch.latestReport
      ? (deepSearchStatusKey as StatusBadgeProps["status"])
      : "pending",
    updatedAt: deepSearch.latestReport?.updatedAt ?? null,
    pulse: deepSearch.latestReport
      ? IN_PROGRESS_STATUSES.has(deepSearchStatusKey)
      : false,
  };

  const trialStatusKey = trials.job?.status ?? "idle";
  const trialStatusInfo: ToolStatus = {
    label:
      trialStatusKey === "idle"
        ? trialStatusLabels.idle
        : (trialStatusLabels[
            trialStatusKey as keyof typeof trialStatusLabels
          ] ?? trialStatusKey),
    status:
      trialStatusKey === "idle"
        ? "pending"
        : (trialStatusKey as StatusBadgeProps["status"]),
    updatedAt: trials.updatedAt,
    pulse: IN_PROGRESS_STATUSES.has(trialStatusKey),
  };

  const tumorBoardStatusKey =
    molecularTumorBoard.latestTask?.status ?? "pending";
  const tumorBoardStatusInfo: ToolStatus = {
    label: molecularTumorBoard.latestTask
      ? (tumorBoardStatusLabels[
          tumorBoardStatusKey as keyof typeof tumorBoardStatusLabels
        ] ?? tumorBoardStatusKey)
      : translations.common.status.pending,
    status: molecularTumorBoard.latestTask
      ? (tumorBoardStatusKey as StatusBadgeProps["status"])
      : "pending",
    updatedAt: resolveUpdatedAt(
      molecularTumorBoard.latestTask?.completedAt,
      molecularTumorBoard.latestTask?.startedAt,
      molecularTumorBoard.latestTask?.queuedAt,
      molecularTumorBoard.latestTask?.updatedAt,
    ),
    pulse: molecularTumorBoard.latestTask
      ? IN_PROGRESS_STATUSES.has(tumorBoardStatusKey)
      : false,
  };
  const runAllAwareTrialStatusInfo = applyRunAllChildStatus(
    "trials",
    trialStatusInfo,
  );
  const runAllAwareTumorBoardStatusInfo = applyRunAllChildStatus(
    "molecularTumorBoard",
    tumorBoardStatusInfo,
  );

  const tools: ToolCard[] = [
    {
      id: "guidelines",
      title: sidebar.guidelines,
      description: t.tools.guidelines.description,
      to: proxyPatientId
        ? href("/dashboard/managed-patients/:proxyPatientId/guidelines", {
            proxyPatientId,
          })
        : href("/dashboard/guidelines"),
      icon: BookOpenCheckIcon,
      status: guidelineStatusInfo,
    },
    {
      id: "secondOpinion",
      title: translations.dashboard.getSecondOpinion,
      description: t.tools.secondOpinion.description,
      to: proxyPatientId
        ? href("/dashboard/managed-patients/:proxyPatientId/second-opinion", {
            proxyPatientId,
          })
        : href("/dashboard/second-opinion"),
      icon: StethoscopeIcon,
      status: {
        ...secondOpinionStatusInfo,
        message: secondOpinionFailureMessage,
      },
      actionLabel: secondOpinionFailureMessage
        ? t.runAll.secondOpinionErrors.retry
        : undefined,
    },
    {
      id: "deepSearch",
      title: sidebar.deepSearch,
      description: t.tools.deepSearch.description,
      to: proxyPatientId
        ? href("/dashboard/managed-patients/:proxyPatientId/deep-search", {
            proxyPatientId,
          })
        : href("/dashboard/deep-search"),
      icon: SearchIcon,
      status: deepSearchStatusInfo,
      stats: [
        {
          label: translations.dashboard.deepSearch.previousSearches.title,
          value: String(deepSearch.reportCount),
        },
      ],
    },
    {
      id: "trials",
      title: sidebar.trials,
      description: t.tools.trials.description,
      to: proxyPatientId
        ? href("/dashboard/managed-patients/:proxyPatientId/trials", {
            proxyPatientId,
          })
        : href("/dashboard/trials"),
      icon: FlaskConicalIcon,
      status: runAllAwareTrialStatusInfo,
      stats: [
        {
          label: translations.common.reports.fields.trials,
          value: String(trials.job?.matchCount ?? 0),
        },
      ],
    },
    {
      id: "molecularTumorBoard",
      title: sidebar.molecularTumorBoard,
      description: t.tools.molecularTumorBoard.description,
      to: proxyPatientId
        ? href(
            "/dashboard/managed-patients/:proxyPatientId/molecular-tumor-board",
            {
              proxyPatientId,
            },
          )
        : href("/dashboard/molecular-tumor-board"),
      icon: MicroscopeIcon,
      status: runAllAwareTumorBoardStatusInfo,
    },
    {
      id: "messages",
      title: translations.dashboard.messages.breadcrumb,
      description: t.tools.messages.description,
      to: href("/dashboard/messages"), // proxy patients don't have direct messaging yet
      icon: MessageSquareIcon,
    },
    {
      id: "marketplace",
      title: sidebar.marketplace,
      description: t.tools.marketplace.description,
      to: href("/dashboard/research-contribution"), // proxy patients don't have direct rnd yet
      icon: MicroscopeIcon,
    },
  ];

  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader
        size="lg"
        title={t.pageTitle}
        description={t.pageDescription}
      />

      {proxyPatientId ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t.runAll.title}</CardTitle>
            <CardDescription>{runAllSnapshotDescription}</CardDescription>
          </CardHeader>
          {!isRunAllV2 ? (
            <CardContent className="pb-3">
              <div className="flex items-start gap-3 border-border/70 border-t pt-3">
                <CircleAlertIcon
                  className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300"
                  aria-hidden
                />
                <div className="space-y-1">
                  <p className="font-medium text-sm">
                    {t.runAll.verificationReminder.title}
                  </p>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {t.runAll.verificationReminder.description}
                  </p>
                </div>
              </div>
            </CardContent>
          ) : latestRunAll?.basedOnEarlierSnapshot ? (
            <CardContent className="pb-3">
              <div className="flex items-start gap-3 border-border/70 border-t pt-3">
                <CircleAlertIcon
                  className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300"
                  aria-hidden
                />
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {t.runAll.earlierSnapshot}
                </p>
              </div>
            </CardContent>
          ) : null}
          <RunAllFailureNotice notice={runAllNotice} />
          {primaryConditionTie ? (
            <CardContent className="pb-4">
              <div className="rounded-lg border border-amber-600/40 bg-amber-50/70 p-4 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">
                <div className="flex items-start gap-3">
                  <CircleAlertIcon
                    className="mt-0.5 size-5 shrink-0"
                    aria-hidden
                  />
                  <div>
                    <p
                      id="primary-condition-tie-description"
                      className="text-sm leading-relaxed"
                    >
                      {t.runAll.conditionTieDescription}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          ) : null}
          <CardFooter className="w-full items-stretch pt-0">
            {primaryConditionTie ? (
              <Form method="post" className="w-full space-y-4">
                <input
                  type="hidden"
                  name="intent"
                  value="resolve-primary-condition"
                />
                <input
                  type="hidden"
                  name="patientSnapshotId"
                  value={primaryConditionTie.patientSnapshotId}
                />
                <fieldset
                  className="space-y-3"
                  aria-describedby="primary-condition-tie-description"
                >
                  <legend className="font-medium text-sm">
                    {
                      translations.dashboard.caregiver.proxy
                        .primaryDiagnosisLabel
                    }
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {primaryConditionTie.candidates.map((candidate, index) => {
                      const inputId = `primary-condition-${index}`;
                      return (
                        <label
                          key={candidate.label}
                          htmlFor={inputId}
                          className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border bg-background px-3 py-2 text-sm transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 hover:border-primary/50 hover:bg-accent/40 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                        >
                          <input
                            id={inputId}
                            type="radio"
                            name="primaryConditionLabel"
                            value={candidate.label}
                            required
                            className="size-4 shrink-0 accent-primary"
                          />
                          <span className="leading-relaxed">
                            {candidate.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <Button type="submit" size="sm" disabled={isRunAllDisabled}>
                  {isRunAllDisabled ? t.runAll.running : t.runAll.button}
                </Button>
              </Form>
            ) : (
              <Form method="post">
                <input type="hidden" name="intent" value="run-all" />
                <Button type="submit" size="sm" disabled={isRunAllDisabled}>
                  {isRunAllDisabled ? t.runAll.running : t.runAll.button}
                </Button>
              </Form>
            )}
          </CardFooter>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {tools.map((tool) => (
          <Card
            key={tool.id}
            className={cn(
              "group flex h-full flex-col border-border/60",
              "bg-card/80 shadow-sm transition",
              "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
            )}
          >
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      "mt-0.5 flex size-10 shrink-0 items-center",
                      "justify-center rounded-lg bg-primary/10 text-primary",
                    )}
                  >
                    <tool.icon className="size-5" aria-hidden />
                  </div>
                  <div className="space-y-1">
                    <CardTitle className="text-base leading-tight">
                      {tool.title}
                    </CardTitle>
                    <CardDescription className="text-sm leading-relaxed">
                      {tool.description}
                    </CardDescription>
                  </div>
                </div>
                {tool.status ? (
                  <div className="flex flex-col items-end gap-1 text-right">
                    <StatusBadge
                      status={tool.status.status}
                      pulse={tool.status.pulse}
                    >
                      {tool.status.label}
                    </StatusBadge>
                    {tool.status.updatedAt ? (
                      <span className="text-muted-foreground text-xs">
                        {formatRelativeTime(tool.status.updatedAt)}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              {tool.stats?.length ? (
                <div className="flex flex-wrap gap-2">
                  {tool.stats.map((stat) => (
                    <div key={stat.label} className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {stat.value}
                      </Badge>
                      <span className="text-muted-foreground text-xs">
                        {stat.label}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
              {tool.status?.message ? (
                <p className="text-destructive text-sm leading-relaxed">
                  {tool.status.message}
                </p>
              ) : null}
            </CardContent>
            <CardFooter className="mt-auto">
              <Button variant="outline" size="sm" asChild>
                <Link to={tool.to} prefetch="intent">
                  {tool.actionLabel ?? t.openTool}
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {proxyPatientId && isProfessional ? (
        <div className="grid gap-4 xl:grid-cols-2">
          <HisExportCard
            latestGuideline={latestGuideline}
            job={hisExportJob}
            result={hisExportResult}
          />
          <PatientEducationCard
            job={patientEducationJob}
            result={patientEducationResult}
          />
        </div>
      ) : null}

      <PageFeedback page="dashboard_explore" />
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
