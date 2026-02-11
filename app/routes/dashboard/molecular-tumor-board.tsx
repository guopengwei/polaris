import { getRuntimeEnv } from "@workers/shared/bindings";
import { AlertCircleIcon, MicroscopeIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Components } from "react-markdown";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
  ShouldRevalidateFunctionArgs,
} from "react-router";
import {
  data,
  href,
  redirect,
  useFetcher,
  useLoaderData,
  useRevalidator,
  useSearchParams,
} from "react-router";
import { toast } from "sonner";

import { DashboardFeatureHero } from "~/components/layout/dashboard-feature-hero";
import { MtbGenerationCard } from "~/components/patient/molecular-tumor-board/MtbGenerationCard";
import { MtbRawMarkdownFallback } from "~/components/patient/molecular-tumor-board/MtbRawMarkdownFallback";
import { MtbReportContent } from "~/components/patient/molecular-tumor-board/MtbReportContent";
import { MtbReportHeader } from "~/components/patient/molecular-tumor-board/MtbReportHeader";
import { MtbRunHistoryList } from "~/components/patient/molecular-tumor-board/MtbRunHistoryList";
import { PageFeedback } from "~/components/patient/page-feedback";
import type { ReportViewMode } from "~/components/patient/report-view-mode-toggle";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
import { Card } from "~/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { MOLECULAR_TUMOR_BOARD_CREDITS } from "~/lib/constants/credits";
import { isPatientRole } from "~/lib/constants/roles";
import { useAdaptivePolling } from "~/lib/hooks/use-adaptive-polling";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { formatTranslation } from "~/lib/i18n/format";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { TranslationDictionary } from "~/lib/i18n/types";
import {
  getTumorBoardSources,
  listMolecularTumorBoardTasks,
  refreshMolecularTumorBoardTask,
  startMolecularTumorBoardTask,
} from "~/lib/services/molecular-tumor-board.server";
import {
  buildMolecularTumorBoardReportTabs,
  type MolecularTumorBoardReportTabWithShortLabel,
  resolveMolecularTumorBoardInitialSection,
} from "~/lib/services/molecular-tumor-board-report-sections";
import {
  resolveMolecularTumorBoardInitialViewMode,
  resolveMolecularTumorBoardSectionParamUpdate,
  resolveMolecularTumorBoardSelectedTaskId,
} from "~/lib/services/molecular-tumor-board-view-state";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { cn, formatDate } from "~/lib/utils";
import { trackUxEvent } from "~/lib/ux-analytics/client";
import { requireUser } from "~/middlewares/auth-guard";

const MOLECULAR_TUMOR_BOARD_ROUTE = "/dashboard/molecular-tumor-board" as const;

const reportMarkdownClassName = "[&>*]:overflow-wrap-anywhere text-sm";

const reportMarkdownComponents = {
  table: ({ className, ...props }) => (
    <Table className={cn("my-4 border border-border", className)} {...props} />
  ),
  thead: TableHeader,
  tbody: TableBody,
  tr: TableRow,
  th: ({ className, ...props }) => (
    <TableHead
      className={cn(
        "!whitespace-normal break-words px-4 py-2 align-top",
        className,
      )}
      {...props}
    />
  ),
  td: ({ className, ...props }) => (
    <TableCell
      className={cn(
        "!whitespace-normal break-words px-4 py-2 align-top",
        className,
      )}
      {...props}
    />
  ),
} satisfies Components;

type RouteContext = {
  cloudflare: { env: Env };
};

type LoaderData = {
  sources: Awaited<ReturnType<typeof getTumorBoardSources>>;
  tasks: Awaited<ReturnType<typeof listMolecularTumorBoardTasks>>;
  patientName: string | null;
  viewerV2Enabled: boolean;
};

type ActionResult =
  | {
      success: true;
      taskId: string;
      status: LoaderData["tasks"][number]["status"];
      cached?: boolean;
    }
  | {
      success: true;
      refreshed: true;
      taskId: string;
      status: LoaderData["tasks"][number]["status"];
      reportMarkdown?: string | null;
      lastError?: string | null;
    }
  | {
      success: false;
      error: "payment_required";
      creditBalance: number;
      freeTrialRemaining: number;
    }
  | { success: false; error: string };

export const meta: MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).dashboard.molecularTumorBoard.pageTitle },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => [
    { label: t("dashboard.explore.breadcrumb"), to: "/dashboard/explore" },
    {
      label: t("dashboard.molecularTumorBoard.breadcrumb"),
      to: MOLECULAR_TUMOR_BOARD_ROUTE,
    },
  ],
};

export function shouldRevalidate({
  formData,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  const intent = formData?.get("intent");
  if (intent === "refresh") {
    return false;
  }
  return defaultShouldRevalidate;
}

function isFeatureFlagEnabled(value: string | undefined, defaultValue = true) {
  if (!value) return defaultValue;

  const normalized = value.trim().toLowerCase();
  if (["0", "false", "off", "no", "disabled"].includes(normalized)) {
    return false;
  }
  if (["1", "true", "on", "yes", "enabled"].includes(normalized)) {
    return true;
  }

  return defaultValue;
}

function readFeatureFlag(
  env: Env | undefined,
  flagName: string,
): string | undefined {
  if (!env) return undefined;

  const value = (env as unknown as Record<string, unknown>)[flagName];
  return typeof value === "string" ? value : undefined;
}

export async function loader({
  request,
  context,
}: LoaderFunctionArgs & { context: RouteContext }) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver/overview");
  }

  let env = context.cloudflare?.env as Env | undefined;
  if (!env) {
    try {
      env = getRuntimeEnv();
    } catch {
      env = undefined;
    }
  }

  const viewerV2Enabled = isFeatureFlagEnabled(
    readFeatureFlag(env, "MTB_VIEWER_V2"),
    true,
  );

  const [sources, tasks] = await Promise.all([
    getTumorBoardSources(user.id),
    listMolecularTumorBoardTasks(user.id),
  ]);

  return data({ sources, tasks, patientName: user.name, viewerV2Enabled });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & { context: RouteContext }) {
  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);

  try {
    const { user } = await requireUser(request);
    if (!isPatientRole(user.role)) {
      throw redirect("/dashboard/caregiver/overview");
    }

    let env = context.cloudflare?.env as Env | undefined;
    if (!env) {
      try {
        env = getRuntimeEnv();
      } catch (runtimeError) {
        console.error("Molecular Tumor Board action missing env context", {
          hasContext: !!context,
          hasCloudflare: !!context?.cloudflare,
          url: request.url,
          method: request.method,
          error: runtimeError instanceof Error ? runtimeError.message : null,
        });
        return data<ActionResult>(
          { success: false, error: uiCopy.errors.serverConfiguration },
          { status: 500 },
        );
      }
    }

    const formData = await request.formData();
    const intent = formData.get("intent");

    const languageResolution = await resolveEffectiveAiLanguageResolution({
      request,
      user,
    });
    recordAiLanguageResolution({
      env,
      feature: "molecular-tumor-board",
      userRole: user.role,
      resolution: languageResolution,
    });

    if (intent === "start") {
      const sources = await getTumorBoardSources(user.id);
      if (!sources.pathologyReport || !sources.genomicsReport) {
        return data<ActionResult>(
          { success: false, error: "missing_sources" },
          { status: 400 },
        );
      }
      try {
        const result = await startMolecularTumorBoardTask(env, {
          patientId: user.id,
          userRole: user.role,
          sources,
          language: languageResolution.language,
        });
        return data<ActionResult>({
          success: true,
          taskId: result.taskId,
          status: result.status,
          cached: result.cached ?? false,
        });
      } catch (error) {
        if (error instanceof PaymentRequiredError) {
          return data<ActionResult>(
            {
              success: false,
              error: "payment_required",
              creditBalance: error.creditBalance,
              freeTrialRemaining: error.freeTrialRemaining,
            },
            { status: 402 },
          );
        }
        throw error;
      }
    }

    if (intent === "refresh") {
      const taskId = formData.get("taskId");
      if (typeof taskId !== "string" || taskId.trim().length === 0) {
        return data<ActionResult>(
          { success: false, error: "task_id_required" },
          { status: 400 },
        );
      }
      const refreshResult = await refreshMolecularTumorBoardTask(env, {
        patientId: user.id,
        taskId: taskId.trim(),
      });
      return data<ActionResult>({
        success: true,
        refreshed: true,
        taskId: taskId.trim(),
        status: refreshResult.status,
        reportMarkdown: refreshResult.reportMarkdown,
        lastError: refreshResult.lastError,
      });
    }

    return data<ActionResult>(
      { success: false, error: "unknown_intent" },
      { status: 400 },
    );
  } catch (error) {
    // Re-throw redirect responses
    if (error instanceof Response) {
      throw error;
    }
    console.error("Molecular Tumor Board Action Error:", error);
    return data<ActionResult>(
      {
        success: false,
        error:
          error instanceof Error ? error.message : uiCopy.errors.unexpected,
      },
      { status: 500 },
    );
  }
}

export default function MolecularTumorBoardRoute() {
  const {
    sources,
    tasks: loaderTasks,
    patientName,
    viewerV2Enabled,
  } = useLoaderData<typeof loader>();
  const startFetcher = useFetcher<ActionResult>();
  const refreshFetcher = useFetcher<ActionResult>();
  const previousStartFetcherState = useRef(startFetcher.state);
  const previousRefreshFetcherState = useRef(refreshFetcher.state);
  const revalidator = useRevalidator();
  const [searchParams, setSearchParams] = useSearchParams();
  const t = useTranslations();
  const boardT = t.dashboard.molecularTumorBoard;
  const reportCopy = t.common.reports;
  const lastHandledError = useRef<string | null>(null);
  const lastHandledInfo = useRef<string | null>(null);
  const lastRefreshSource = useRef<"auto" | "manual" | null>(null);
  const previousViewModeRef = useRef<ReportViewMode | null>(null);
  const [taskOverridesById, setTaskOverridesById] = useState<
    Record<string, Partial<LoaderData["tasks"][number]>>
  >({});
  const initialRunParam = searchParams.get("run");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    typeof initialRunParam === "string" && initialRunParam.trim().length > 0
      ? initialRunParam.trim()
      : null,
  );
  const [activeReportTab, setActiveReportTab] = useState("patient-bottom-line");
  const [viewMode, setViewMode] = useState<ReportViewMode>("simple");

  const tasks = useMemo(() => {
    const nextTasks = loaderTasks.map((task) => {
      const override = taskOverridesById[task.taskId];
      return override ? { ...task, ...override } : task;
    });

    if (startFetcher.data?.success !== true) return nextTasks;
    if ("refreshed" in startFetcher.data) return nextTasks;

    const taskId = startFetcher.data.taskId;
    if (nextTasks.some((task) => task.taskId === taskId)) return nextTasks;

    const nowIso = new Date().toISOString();
    nextTasks.unshift({
      taskId,
      status: startFetcher.data.status,
      agent: null,
      interactionId: null,
      pathologyDocumentId: sources.pathologyReport?.documentId ?? null,
      genomicsDocumentId: sources.genomicsReport?.documentId ?? null,
      lastError: null,
      queuedAt: nowIso,
      startedAt: null,
      completedAt: null,
      updatedAt: nowIso,
      reportMarkdown: null,
    });

    return nextTasks;
  }, [loaderTasks, sources, startFetcher.data, taskOverridesById]);

  const runParam = searchParams.get("run");
  const sectionParam = searchParams.get("section");

  useEffect(() => {
    const nextSelectedTaskId = resolveMolecularTumorBoardSelectedTaskId({
      tasks,
      runParam,
      currentSelectedTaskId: selectedTaskId,
    });

    if (nextSelectedTaskId === selectedTaskId) return;
    setSelectedTaskId(nextSelectedTaskId);
  }, [runParam, selectedTaskId, tasks]);

  const selectedTask =
    tasks.find((task) => task.taskId === selectedTaskId) ?? tasks[0] ?? null;

  useEffect(() => {
    const currentRun = searchParams.get("run");

    if (!selectedTask?.taskId) {
      if (!currentRun) return;
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("run");
      setSearchParams(nextParams, { replace: true });
      return;
    }

    if (currentRun === selectedTask.taskId) return;

    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("run", selectedTask.taskId);
    setSearchParams(nextParams, { replace: true });
  }, [searchParams, selectedTask?.taskId, setSearchParams]);
  const tumorBoardDocumentCount = selectedTask
    ? [
        selectedTask.pathologyDocumentId,
        selectedTask.genomicsDocumentId,
      ].filter(Boolean).length
    : null;
  const hasNewerSourceDocuments = Boolean(
    selectedTask?.reportMarkdown &&
      ((sources.pathologyReport?.documentId &&
        selectedTask?.pathologyDocumentId &&
        sources.pathologyReport.documentId !==
          selectedTask.pathologyDocumentId) ||
        (sources.genomicsReport?.documentId &&
          selectedTask?.genomicsDocumentId &&
          sources.genomicsReport.documentId !==
            selectedTask.genomicsDocumentId)),
  );
  const printDateLabel = selectedTask
    ? formatDate(
        selectedTask.completedAt ?? selectedTask.queuedAt,
        "yyyy-MM-dd",
      )
    : "";
  const displayLastError =
    selectedTask?.status === "failed" && selectedTask.lastError
      ? resolveMolecularTumorBoardLastError(selectedTask.lastError, boardT)
      : null;
  const reportTabs = useMemo<MolecularTumorBoardReportTabWithShortLabel[]>(
    () =>
      selectedTask?.reportMarkdown
        ? buildMolecularTumorBoardReportTabs({
            reportMarkdown: selectedTask.reportMarkdown,
            sections: boardT.sections,
            sectionsShort: boardT.sectionsShort,
          })
        : [],
    [selectedTask?.reportMarkdown, boardT.sections, boardT.sectionsShort],
  );

  useEffect(() => {
    if (startFetcher.state === "submitting") {
      lastHandledInfo.current = null;
    }
  }, [startFetcher.state]);

  useEffect(() => {
    if (refreshFetcher.state === "idle" || !refreshFetcher.formData) return;
    const intent = refreshFetcher.formData.get("intent");
    if (intent === "refresh") {
      const source = refreshFetcher.formData.get("source");
      lastRefreshSource.current =
        source === "manual"
          ? "manual"
          : source === "auto"
            ? "auto"
            : lastRefreshSource.current;
    } else {
      lastRefreshSource.current = null;
    }
  }, [refreshFetcher.formData, refreshFetcher.state]);

  useEffect(() => {
    const previousState = previousStartFetcherState.current;

    if (startFetcher.state !== "idle") {
      previousStartFetcherState.current = startFetcher.state;
      return;
    }

    if (!startFetcher.data) return;
    if (previousState === "idle") return;
    previousStartFetcherState.current = startFetcher.state;

    const result = startFetcher.data;

    if (result.success === false) {
      if (result.error === "payment_required") {
        const message = formatTranslation(boardT.toasts.paymentRequired, {
          credits: MOLECULAR_TUMOR_BOARD_CREDITS,
        });
        if (message !== lastHandledError.current) {
          toast.error(message);
          lastHandledError.current = message;
        }
        return;
      }

      const message =
        result.error in boardT.errors
          ? boardT.errors[result.error as keyof typeof boardT.errors]
          : result.error || boardT.errors.unknown_error || boardT.toasts.failed;
      if (message !== lastHandledError.current) {
        toast.error(message);
        lastHandledError.current = message;
      }
      return;
    }

    if ("refreshed" in result) return;

    {
      setTaskOverridesById((previous) => ({
        ...previous,
        [result.taskId]: {
          ...(previous[result.taskId] ?? {}),
          status: result.status,
        },
      }));
      setSelectedTaskId(result.taskId);

      const wasCached = Boolean(result.cached);
      if (wasCached || result.status === "completed") {
        const alreadyLatestMessage = boardT.toasts.alreadyLatest;
        if (alreadyLatestMessage !== lastHandledInfo.current) {
          toast.info(alreadyLatestMessage);
          lastHandledInfo.current = alreadyLatestMessage;
        }
        lastHandledError.current = null;
        return;
      }
      toast.success(boardT.toasts.started);
      lastHandledError.current = null;
      lastHandledInfo.current = null;
      return;
    }
  }, [boardT, startFetcher.data, startFetcher.state]);

  useEffect(() => {
    const previousState = previousRefreshFetcherState.current;

    if (refreshFetcher.state !== "idle") {
      previousRefreshFetcherState.current = refreshFetcher.state;
      return;
    }

    if (!refreshFetcher.data) return;
    if (previousState === "idle") return;
    previousRefreshFetcherState.current = refreshFetcher.state;

    const result = refreshFetcher.data;

    if (result.success === false) {
      const message =
        result.error in boardT.errors
          ? boardT.errors[result.error as keyof typeof boardT.errors]
          : result.error || boardT.errors.unknown_error || boardT.toasts.failed;
      if (message !== lastHandledError.current) {
        toast.error(message);
        lastHandledError.current = message;
      }
      return;
    }

    if (!("refreshed" in result)) return;

    setTaskOverridesById((previous) => ({
      ...previous,
      [result.taskId]: {
        ...(previous[result.taskId] ?? {}),
        status: result.status,
        reportMarkdown: result.reportMarkdown ?? null,
        lastError: result.lastError ?? null,
      },
    }));

    if (lastRefreshSource.current === "manual") {
      toast.success(boardT.toasts.refreshed);
    }
    lastHandledError.current = null;
    lastHandledInfo.current = null;
    lastRefreshSource.current = null;
  }, [boardT, refreshFetcher.data, refreshFetcher.state]);

  useEffect(() => {
    if (!selectedTask?.taskId) return;

    const nextTab = resolveMolecularTumorBoardInitialSection({
      reportTabs,
      sectionParam,
      defaultSection: "patient-bottom-line",
    });

    setActiveReportTab(nextTab);
    setViewMode(
      resolveMolecularTumorBoardInitialViewMode({
        sectionParam,
        reportTabs,
      }),
    );
  }, [reportTabs, sectionParam, selectedTask?.taskId]);

  const handleCopyReport = async () => {
    if (!selectedTask?.reportMarkdown) return;
    const formatted = formatMolecularTumorBoardMarkdown({
      reportMarkdown: selectedTask.reportMarkdown,
      taskId: selectedTask.taskId,
      patientName,
      generatedAt: printDateLabel,
      status: selectedTask.status,
      agentLabel: selectedTask.agent || boardT.viewer.deepResearchAgent,
      reportTitle: boardT.printHeader.title,
      reportCopy,
    });
    try {
      await navigator.clipboard.writeText(formatted);
      toast.success(boardT.toasts.copied);
    } catch (_err) {
      toast.error(t.errors.unexpected);
    }
  };

  const handlePrintReport = () => {
    if (typeof window === "undefined") return;
    void trackUxEvent("molecular_tumor_board_print_clicked");
    const cleanup = () => document.body.classList.remove("is-print-report");
    document.body.classList.add("is-print-report");
    window.addEventListener("afterprint", cleanup, { once: true });
    window.print();
  };

  const resolvedActiveReportTab = reportTabs.some(
    (tab) => tab.value === activeReportTab,
  )
    ? activeReportTab
    : (reportTabs[0]?.value ?? activeReportTab);

  useEffect(() => {
    if (!sectionParam) return;
    if (!reportTabs.some((tab) => tab.value === sectionParam)) return;
    if (activeReportTab === sectionParam) return;
    setActiveReportTab(sectionParam);
  }, [activeReportTab, reportTabs, sectionParam]);

  useEffect(() => {
    const currentSection = searchParams.get("section");
    const nextSection = resolveMolecularTumorBoardSectionParamUpdate({
      viewMode,
      previousViewMode: previousViewModeRef.current,
      reportTabs,
      activeTab: resolvedActiveReportTab,
      hasSelectedTask: Boolean(selectedTask?.taskId),
    });

    if (nextSection === undefined) return;
    if (nextSection === currentSection) return;

    const nextParams = new URLSearchParams(searchParams);
    if (!nextSection) {
      nextParams.delete("section");
    } else {
      nextParams.set("section", nextSection);
    }
    setSearchParams(nextParams, { replace: true });
  }, [
    reportTabs,
    resolvedActiveReportTab,
    searchParams,
    selectedTask?.taskId,
    setSearchParams,
    viewMode,
  ]);

  useEffect(() => {
    previousViewModeRef.current = viewMode;
  }, [viewMode]);

  const isRevalidating = revalidator.state !== "idle";
  const activeTasks = tasks.filter(
    (task) => task.status === "queued" || task.status === "processing",
  );
  const pollingTasks = tasks.filter(
    (task) =>
      task.status === "queued" ||
      task.status === "processing" ||
      (task.status === "completed" && !task.reportMarkdown),
  );
  const hasActiveTask = activeTasks.length > 0;
  const paymentRequired =
    startFetcher.data?.success === false &&
    startFetcher.data.error === "payment_required";
  const paymentData =
    paymentRequired && startFetcher.data && "creditBalance" in startFetcher.data
      ? {
          creditBalance: startFetcher.data.creditBalance,
          freeTrialRemaining: startFetcher.data.freeTrialRemaining,
        }
      : null;
  const requirementsMet = Boolean(
    sources.pathologyReport && sources.genomicsReport,
  );
  const startDisabled =
    !requirementsMet ||
    startFetcher.state !== "idle" ||
    isRevalidating ||
    hasActiveTask;
  const activePendingTaskId = pollingTasks[0]?.taskId ?? null;

  const handleAutoPoll = useCallback(() => {
    if (!activePendingTaskId) return;
    if (refreshFetcher.state !== "idle") return;
    refreshFetcher.submit(
      { intent: "refresh", taskId: activePendingTaskId, source: "auto" },
      { method: "post" },
    );
  }, [activePendingTaskId, refreshFetcher]);

  const handleSelectTask = useCallback(
    (taskId: string) => {
      setSelectedTaskId(taskId);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("run", taskId);
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleStartReport = useCallback(() => {
    startFetcher.submit({ intent: "start" }, { method: "post" });
  }, [startFetcher]);

  const handleManualRefresh = useCallback(() => {
    if (!selectedTask?.taskId) return;
    refreshFetcher.submit(
      { intent: "refresh", taskId: selectedTask.taskId, source: "manual" },
      { method: "post" },
    );
  }, [refreshFetcher, selectedTask?.taskId]);

  const handleRecheckSources = useCallback(() => {
    revalidator.revalidate();
  }, [revalidator]);

  const creditCostLabel = formatTranslation(boardT.actions.creditCost, {
    credits: MOLECULAR_TUMOR_BOARD_CREDITS,
  });

  useAdaptivePolling({
    pendingItems: pollingTasks,
    poll: handleAutoPoll,
    isEnabled: Boolean(activePendingTaskId),
  });

  return (
    <div className="space-y-8 print:space-y-0">
      <div className="print:hidden">
        <DashboardFeatureHero
          badgeIcon={<MicroscopeIcon className="h-4 w-4" />}
          badgeLabel={boardT.breadcrumb}
          title={boardT.pageTitle}
          description={boardT.description}
          pageHeaderClassName="sm:flex-col lg:flex-row"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px,1fr]">
        <div className="space-y-6 print:hidden">
          <MtbGenerationCard
            title={boardT.actions.generate}
            description={boardT.description}
            pathologyTitle={boardT.requirements.pathology}
            pathologySource={sources.pathologyReport}
            missingPathologyLabel={boardT.requirements.missingPathology}
            genomicsTitle={boardT.requirements.genomics}
            genomicsSource={sources.genomicsReport}
            missingGenomicsLabel={boardT.requirements.missingGenomics}
            requirementsHint={boardT.requirements.hint}
            openDocumentsHref={href("/dashboard/documents")}
            openDocumentsLabel={boardT.actions.openDocuments}
            recheckSourcesLabel={boardT.actions.recheckSources}
            requirementsMet={requirementsMet}
            isRevalidating={isRevalidating}
            generateLabel={boardT.actions.generate}
            onStart={handleStartReport}
            isStarting={startFetcher.state !== "idle"}
            startDisabled={startDisabled}
            creditCostLabel={creditCostLabel}
            paymentData={paymentData}
            serviceName={boardT.title}
            creditsRequired={MOLECULAR_TUMOR_BOARD_CREDITS}
            onRecheckSources={handleRecheckSources}
          />

          <MtbRunHistoryList
            title={boardT.history.title}
            description={boardT.history.description}
            emptyLabel={boardT.history.empty}
            readyLabel={boardT.history.reportReadyLabel}
            tasks={tasks}
            selectedTaskId={selectedTask?.taskId ?? null}
            statusLabels={boardT.status}
            resolveRunLabel={(task) =>
              formatTranslation(boardT.history.runNumberTemplate, {
                id: task.taskId.slice(0, 8),
              })
            }
            onSelectTask={handleSelectTask}
          />
        </div>

        <div className="min-w-0 space-y-4 print:space-y-0">
          {!selectedTask ? (
            <div className="flex min-h-[min(60svh,25rem)] flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center print:hidden">
              <MicroscopeIcon className="mb-4 size-10 text-muted-foreground/40" />
              <h3 className="font-semibold text-lg">{boardT.history.empty}</h3>
              <p className="mt-1 max-w-sm text-muted-foreground text-sm">
                {boardT.viewer.description}
              </p>
            </div>
          ) : (
            <Card className="print-report-root flex min-h-0 flex-col lg:h-[80svh] print:h-auto print:min-h-0 print:border-none print:shadow-none">
              <div className="hidden print:block print:p-8 print:pb-0">
                <PrintReportHeader
                  title={boardT.printHeader.title}
                  subtitle={boardT.printHeader.subtitle}
                  tagline={reportCopy.tagline}
                  rows={[
                    {
                      label: reportCopy.fields.patient,
                      value: patientName ?? reportCopy.anonymousPatient,
                    },
                    {
                      label: reportCopy.fields.generated,
                      value: printDateLabel,
                    },
                  ]}
                />
              </div>

              <MtbReportHeader
                title={boardT.viewer.title}
                runCreatedLabel={boardT.viewer.runCreated}
                runCreatedAt={new Date(selectedTask.queuedAt).toLocaleString()}
                status={selectedTask.status}
                statusLabels={boardT.status}
                hasReport={Boolean(selectedTask.reportMarkdown)}
                copyLabel={boardT.actions.copy}
                printLabel={boardT.actions.print}
                refreshLabel={boardT.actions.refresh}
                onCopy={handleCopyReport}
                onPrint={handlePrintReport}
                onRefresh={handleManualRefresh}
                isRefreshing={refreshFetcher.state !== "idle"}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                showViewModeToggle={viewerV2Enabled}
              />

              {displayLastError && (
                <div className="flex items-start gap-2 border-destructive/20 border-b bg-destructive/10 p-4 text-destructive text-sm print:hidden">
                  <AlertCircleIcon className="size-5 shrink-0" />
                  <p>{displayLastError}</p>
                </div>
              )}

              {viewerV2Enabled ? (
                <MtbReportContent
                  reportMarkdown={selectedTask.reportMarkdown}
                  reportStatus={selectedTask.status}
                  reportCompletedAt={selectedTask.completedAt}
                  reportUpdatedAt={selectedTask.updatedAt}
                  tumorBoardDocumentCount={tumorBoardDocumentCount}
                  hasNewerSourceDocuments={hasNewerSourceDocuments}
                  reportTabs={reportTabs}
                  activeReportTab={resolvedActiveReportTab}
                  onSelectReportTab={setActiveReportTab}
                  viewMode={viewMode}
                  onChangeViewMode={setViewMode}
                  reportMarkdownClassName={reportMarkdownClassName}
                  reportMarkdownComponents={reportMarkdownComponents}
                  openReferencesLabel={boardT.patientOverview.openReferences}
                  openSourceLabel={boardT.viewer.references.openSource}
                  emptyReferencesLabel={boardT.viewer.references.empty}
                  backToOverviewLabel={boardT.patientOverview.backToOverview}
                  processingHint={boardT.viewer.processingHint}
                  queuedHint={boardT.viewer.queuedHint}
                  failedHint={boardT.viewer.failedHint}
                  emptyReportHint={boardT.viewer.emptyReportHint}
                  retryLabel={boardT.actions.retry}
                  isRetrying={startFetcher.state !== "idle"}
                  onRetry={handleStartReport}
                />
              ) : (
                <MtbRawMarkdownFallback
                  reportMarkdown={selectedTask.reportMarkdown}
                  reportStatus={selectedTask.status}
                  reportMarkdownClassName={reportMarkdownClassName}
                  reportMarkdownComponents={reportMarkdownComponents}
                  processingHint={boardT.viewer.processingHint}
                  queuedHint={boardT.viewer.queuedHint}
                  failedHint={boardT.viewer.failedHint}
                  emptyReportHint={boardT.viewer.emptyReportHint}
                  retryLabel={boardT.actions.retry}
                  isRetrying={startFetcher.state !== "idle"}
                  onRetry={handleStartReport}
                />
              )}
            </Card>
          )}
        </div>
      </div>

      <PageFeedback
        page="dashboard_molecular_tumor_board"
        className="print:hidden"
      />
    </div>
  );
}

function resolveMolecularTumorBoardLastError(
  lastError: string,
  t: ReturnType<typeof useTranslations>["dashboard"]["molecularTumorBoard"],
) {
  const normalized = lastError.toLowerCase();
  if (
    normalized.includes("deep research fetch failed (499)") ||
    normalized.includes("gemini failed") ||
    normalized.includes("gemini did not return")
  ) {
    return t.viewer.failedHint;
  }
  return lastError;
}

function formatMolecularTumorBoardMarkdown(input: {
  reportMarkdown: string;
  taskId: string;
  patientName: string | null;
  generatedAt: string;
  status: string;
  agentLabel: string;
  reportTitle: string;
  reportCopy: TranslationDictionary["common"]["reports"];
}): string {
  const lines = [
    `# ${input.reportTitle}`,
    "",
    input.reportCopy.tagline,
    "",
    `- ${input.reportCopy.fields.patient}: ${input.patientName || input.reportCopy.anonymousPatient}`,
    `- ${input.reportCopy.fields.generated}: ${input.generatedAt}`,
    "",
    "## Report",
    input.reportMarkdown.trim(),
    "",
    "---",
    "",
    input.reportCopy.markdown.disclaimer,
    "",
    input.reportCopy.url,
  ];

  return lines.join("\n").trim();
}
