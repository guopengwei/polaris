import { getRuntimeEnv } from "@workers/shared/bindings";
import {
  AlertCircleIcon,
  CopyIcon,
  MicroscopeIcon,
  PlusIcon,
  RefreshCwIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  useParams,
  useRevalidator,
  useSearchParams,
} from "react-router";
import { toast } from "sonner";
import { PageHeader } from "~/components/layout/page-header";
import { MtbGenerationCard } from "~/components/patient/molecular-tumor-board/MtbGenerationCard";
import { MtbRawMarkdownFallback } from "~/components/patient/molecular-tumor-board/MtbRawMarkdownFallback";
import { MtbReportContent } from "~/components/patient/molecular-tumor-board/MtbReportContent";
import { PageFeedback } from "~/components/patient/page-feedback";
import {
  type ReportViewMode,
  ReportViewModeToggle,
} from "~/components/patient/report-view-mode-toggle";
import { DeferredAnalysisReportWorkspace as VersionedAnalysisReportWorkspace } from "~/components/reports/deferred-analysis-report-workspace";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
import { ReportMedicalNotice } from "~/components/reports/ReportMedicalNotice";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import type { MarkdownComponents } from "~/components/ui/markdown-types";
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";
import { Separator } from "~/components/ui/separator";
import {
  StatusBadge,
  type StatusBadgeProps,
} from "~/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useAuthUser } from "~/hooks/use-auth-user";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import { redactAiModelNames } from "~/lib/ai/display";
import { buildAnalysisReportMarkdown } from "~/lib/analysis-report/distribution";
import { analysisReportManifestV2Schema } from "~/lib/analysis-report/manifest";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import { MOLECULAR_TUMOR_BOARD_CREDITS } from "~/lib/constants/credits";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { isPatientRole } from "~/lib/constants/roles";
import { useAdaptivePolling } from "~/lib/hooks/use-adaptive-polling";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { formatTranslation } from "~/lib/i18n/format";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { TranslationDictionary } from "~/lib/i18n/types";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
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
  countDistinctMolecularTumorBoardSourceDocuments,
  resolveMolecularTumorBoardInitialViewMode,
  resolveMolecularTumorBoardReportUrlUpdate,
} from "~/lib/services/molecular-tumor-board-view-state";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { cn, formatDate } from "~/lib/utils";
import { trackUxEvent } from "~/lib/ux-analytics/client";
import { requireUser } from "~/middlewares/auth-guard";

const MOLECULAR_TUMOR_BOARD_ROUTE = "/dashboard/molecular-tumor-board" as const;

const reportMarkdownClassName =
  "report-rich-text [&>*]:overflow-wrap-anywhere text-sm";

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
} satisfies MarkdownComponents;

type RouteContext = {
  cloudflare: { env: Env };
};

type LoaderData = {
  sources: Awaited<ReturnType<typeof getTumorBoardSources>>;
  tasks: Awaited<ReturnType<typeof listMolecularTumorBoardTasks>>;
  patientName: string | null;
  viewerV2Enabled: boolean;
  analysisReportV2Enabled: boolean;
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
    {
      label: t("dashboard.molecularTumorBoard.breadcrumb"),
      to: MOLECULAR_TUMOR_BOARD_ROUTE,
    },
  ],
};

export function shouldRevalidate({
  formData,
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  const intent = formData?.get("intent");
  if (intent === "refresh") {
    return false;
  }
  if (intent === "start") {
    return defaultShouldRevalidate;
  }

  if (currentUrl.pathname === nextUrl.pathname) {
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
    throw redirect("/dashboard/support");
  }
  await requirePatientWorkspaceCapability(
    request,
    user.id,
    "clinical-report.read",
  );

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

  return data({
    sources,
    tasks,
    patientName: user.name,
    viewerV2Enabled,
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      env ?? {},
      "molecular_tumor_board",
    ),
  });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & { context: RouteContext }) {
  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);

  try {
    const { user } = await requireUser(request);
    const isDirectPatientToolRequest =
      new URL(request.url).pathname.replace(/\/$/, "") ===
      MOLECULAR_TUMOR_BOARD_ROUTE;
    if (isPatientRole(user.role) && isDirectPatientToolRequest) {
      throw new Response("forbidden", { status: 403 });
    }
    if (!isPatientRole(user.role)) {
      throw redirect("/dashboard/support");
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
          billingUserId: user.id,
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
    analysisReportV2Enabled,
  } = useLoaderData<typeof loader>();
  const { proxyPatientId } = useParams();
  const openDocumentsHref = proxyPatientId
    ? href("/dashboard/managed-patients/:proxyPatientId/documents", {
        proxyPatientId,
      })
    : href("/dashboard/documents");
  const startFetcher = useFetcher<ActionResult>();
  const refreshFetcher = useFetcher<ActionResult>();
  const previousStartFetcherState = useRef(startFetcher.state);
  const previousRefreshFetcherState = useRef(refreshFetcher.state);
  const revalidator = useRevalidator();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthUser();
  const canRunAdvancedAnalysis = !isPatientRole(user.role);
  const t = useTranslations();
  const boardT = t.dashboard.molecularTumorBoard;
  const reportCopy = t.common.reports;
  const reportPdfActions = t.common.reportPdfActions;
  const lastHandledError = useRef<string | null>(null);
  const lastHandledInfo = useRef<string | null>(null);
  const lastRefreshSource = useRef<"auto" | "manual" | null>(null);
  const previousViewModeRef = useRef<ReportViewMode | null>(null);
  const lastSyncedSectionRef = useRef<string | null>(null);
  const lastSyncedViewRef = useRef<string | null>(null);
  const [taskOverridesById, setTaskOverridesById] = useState<
    Record<string, Partial<LoaderData["tasks"][number]>>
  >({});
  const [activeReportTab, setActiveReportTab] = useState("patient-bottom-line");
  const [viewMode, setViewMode] = useState<ReportViewMode>("simple");
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const generationPanelRef = useRef<HTMLDivElement | null>(null);

  const scrollToGenerationPanel = useCallback(() => {
    if (!generationPanelRef.current) return;
    generationPanelRef.current.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [prefersReducedMotion]);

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
    const optimisticTask = {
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
      pdfKey: null,
      reportMarkdown: null,
    };
    const override = taskOverridesById[taskId];
    nextTasks.unshift(
      override ? { ...optimisticTask, ...override } : optimisticTask,
    );

    return nextTasks;
  }, [loaderTasks, sources, startFetcher.data, taskOverridesById]);

  const sectionParam = searchParams.get("section");
  const viewParam = searchParams.get("view");

  const selectedTask = tasks[0] ?? null;
  const reportActionsAllowed = Boolean(
    selectedTask &&
      selectedTask.compatibility !== "unsupported" &&
      (!analysisReportV2Enabled ||
        (selectedTask.compatibility === "current" &&
          analysisReportManifestV2Schema.safeParse(selectedTask.reportManifest)
            .success)),
  );
  const pdfState = resolveReportPdfState({
    reportStatus: selectedTask?.status ?? null,
    pdfKey: selectedTask?.pdfKey ?? null,
  });
  const isPdfReady = pdfState === "ready";
  const isPdfFailed = pdfState === "failed";
  const isPdfGenerating = pdfState === "generating";
  const reportDownloadHref = selectedTask
    ? buildReportPdfDownloadPath("mtb", selectedTask.taskId)
    : null;
  const reportEmailEndpoint = selectedTask
    ? buildReportPdfEmailPath("mtb", selectedTask.taskId)
    : null;

  useReportPdfPolling({
    reportType: "mtb",
    reportId: selectedTask?.taskId ?? null,
    reportStatus: selectedTask?.status ?? null,
    pdfKey: selectedTask?.pdfKey ?? null,
  });

  useEffect(() => {
    const runParam = searchParams.get("run");
    if (runParam) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("run");
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const tumorBoardDocumentCount = selectedTask
    ? countDistinctMolecularTumorBoardSourceDocuments([
        selectedTask.pathologyDocumentId,
        selectedTask.genomicsDocumentId,
      ])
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

    if (
      sectionParam !== lastSyncedSectionRef.current ||
      viewParam !== lastSyncedViewRef.current
    ) {
      const nextTab = resolveMolecularTumorBoardInitialSection({
        reportTabs,
        sectionParam,
        defaultSection: "patient-bottom-line",
      });

      setActiveReportTab(nextTab);
      setViewMode(
        resolveMolecularTumorBoardInitialViewMode({
          viewParam,
          sectionParam,
          reportTabs,
        }),
      );
      lastSyncedSectionRef.current = sectionParam;
      lastSyncedViewRef.current = viewParam;
    }
  }, [reportTabs, sectionParam, selectedTask?.taskId, viewParam]);

  const handleCopyReport = async () => {
    if (!selectedTask?.reportMarkdown) return;
    const parsedManifest = analysisReportManifestV2Schema.safeParse(
      selectedTask.reportManifest,
    );
    const formatted =
      parsedManifest.success &&
      parsedManifest.data.engine === "molecular_tumor_board"
        ? buildAnalysisReportMarkdown({
            manifest: parsedManifest.data,
            labels: t.common.analysisReportWorkspace,
            clinicalDetail: selectedTask.reportMarkdown,
          })
        : formatMolecularTumorBoardMarkdown({
            reportMarkdown: selectedTask.reportMarkdown,
            taskId: selectedTask.taskId,
            patientName,
            generatedAt: printDateLabel,
            status: selectedTask.status,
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
    window.setTimeout(() => window.print(), 0);
  };

  const resolvedActiveReportTab = reportTabs.some(
    (tab) => tab.value === activeReportTab,
  )
    ? activeReportTab
    : (reportTabs[0]?.value ?? activeReportTab);

  useEffect(() => {
    if (!selectedTask?.taskId) return;

    const resolvedActiveReportTab = reportTabs.some(
      (tab) => tab.value === activeReportTab,
    )
      ? activeReportTab
      : (reportTabs[0]?.value ?? activeReportTab);

    const nextUrlState = resolveMolecularTumorBoardReportUrlUpdate({
      viewMode,
      previousViewMode: previousViewModeRef.current,
      reportTabs,
      activeTab: resolvedActiveReportTab,
      hasSelectedTask: Boolean(selectedTask?.taskId),
      currentView: viewParam,
      currentSection: sectionParam,
    });

    if (!nextUrlState) return;

    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("view", nextUrlState.view);
    if (nextUrlState.section === null) {
      nextParams.delete("section");
    } else {
      nextParams.set("section", nextUrlState.section);
    }

    lastSyncedSectionRef.current = nextParams.get("section");
    lastSyncedViewRef.current = nextUrlState.view;
    setSearchParams(nextParams, { replace: true, preventScrollReset: true });
  }, [
    reportTabs,
    activeReportTab,
    selectedTask?.taskId,
    setSearchParams,
    viewMode,
    searchParams,
    sectionParam,
    viewParam,
  ]);

  useEffect(() => {
    previousViewModeRef.current = viewMode;
  }, [viewMode]);

  const isRevalidating = revalidator.state !== "idle";
  const activeTasks = tasks.filter((task) =>
    isActiveOrPendingLlmJobStatus(task.status),
  );
  const pollingTasks = tasks.filter(
    (task) =>
      isActiveOrPendingLlmJobStatus(task.status) ||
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

  const reportStatusLabel = selectedTask?.status
    ? (boardT.status[selectedTask.status as keyof typeof boardT.status] ??
      selectedTask.status)
    : "";

  const reportBadgeStatus: StatusBadgeProps["status"] =
    selectedTask?.status &&
    ["queued", "processing", "completed", "failed"].includes(
      selectedTask.status,
    )
      ? (selectedTask.status as StatusBadgeProps["status"])
      : "pending";

  const reportPulse = isActiveOrPendingLlmJobStatus(selectedTask?.status);
  const tumorBoardReportViewer = selectedTask ? (
    viewerV2Enabled ? (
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
        sectionNavigationLabel={
          t.common.analysisReportWorkspace.sectionSelector
        }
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
        onRetry={canRunAdvancedAnalysis ? handleStartReport : undefined}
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
        onRetry={canRunAdvancedAnalysis ? handleStartReport : undefined}
      />
    )
  ) : null;

  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <div className="flex flex-col gap-4 md:gap-8">
        {canRunAdvancedAnalysis ? (
          <MobilePageSummary
            className="print:hidden"
            summary={boardT.mobileSummary.text}
            nextStepLabel={boardT.mobileSummary.nextStep}
            nextStepOnClick={() => scrollToGenerationPanel()}
          />
        ) : null}

        <PageHeader
          className="print:hidden"
          size="lg"
          title={boardT.pageTitle}
          description={boardT.description}
          actions={
            canRunAdvancedAnalysis ? (
              <Button size="sm" onClick={() => scrollToGenerationPanel()}>
                <PlusIcon className="me-2 h-4 w-4" />
                {boardT.actions.generate}
              </Button>
            ) : undefined
          }
        />

        <div className="space-y-6">
          {canRunAdvancedAnalysis ? (
            <div
              className="max-w-xl space-y-6 print:hidden"
              ref={generationPanelRef}
            >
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
                openDocumentsHref={openDocumentsHref}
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
            </div>
          ) : null}

          <div className="min-w-0 space-y-4">
            {!selectedTask ? (
              <Card className="flex min-h-[min(60svh,25rem)] flex-col items-center justify-center border-dashed bg-muted/20 p-12 text-center print:hidden">
                <MicroscopeIcon className="mb-4 size-10 text-muted-foreground/40" />
                <CardTitle className="text-lg">
                  {boardT.history.empty}
                </CardTitle>
                <CardDescription className="mt-1 max-w-sm text-sm">
                  {boardT.viewer.description}
                </CardDescription>
              </Card>
            ) : (
              <Card className="print-report-root report-surface flex flex-col print:h-auto print:min-h-0 print:border-none print:shadow-none">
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

                <CardHeader className="shrink-0 space-y-4 print:hidden">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                      <CardTitle className="break-words text-xl leading-snug md:text-2xl">
                        {boardT.viewer.title}
                      </CardTitle>

                      <CardDescription className="text-sm">
                        {boardT.viewer.runCreated}{" "}
                        {new Date(selectedTask.queuedAt).toLocaleString()}
                      </CardDescription>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={refreshFetcher.state !== "idle"}
                        onClick={handleManualRefresh}
                      >
                        <RefreshCwIcon
                          className={`me-2 size-3.5 ${refreshFetcher.state !== "idle" ? "animate-spin motion-reduce:animate-none" : ""}`}
                          aria-hidden
                        />

                        {boardT.actions.refresh}
                      </Button>

                      {selectedTask.reportMarkdown && reportActionsAllowed && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCopyReport}
                          >
                            <CopyIcon className="me-2 size-3.5" aria-hidden />

                            {boardT.actions.copy}
                          </Button>

                          <ReportActionMenu
                            downloadHref={reportDownloadHref}
                            onEmail={() => setIsEmailDialogOpen(true)}
                            onPrint={handlePrintReport}
                            isPdfReady={isPdfReady}
                            isPdfGenerating={isPdfGenerating}
                            isPdfFailed={isPdfFailed}
                            labels={{
                              downloadPdf: reportPdfActions.downloadPdf,
                              emailReport: reportPdfActions.emailReport,
                              printFallback: reportPdfActions.printFallback,
                              generatingPdf: reportPdfActions.generatingPdf,
                              pdfUnavailable: reportPdfActions.pdfUnavailable,
                              menuAriaLabel: reportPdfActions.menuAriaLabel,
                            }}
                          />
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-muted-foreground text-xs">
                    <StatusBadge status={reportBadgeStatus} pulse={reportPulse}>
                      {reportStatusLabel}
                    </StatusBadge>

                    <span className="rounded-full bg-muted px-2.5 py-1">
                      {tumorBoardDocumentCount} {boardT.viewer.documentsLabel}
                    </span>
                  </div>

                  {selectedTask.reportMarkdown && viewerV2Enabled && (
                    <div className="pt-2">
                      <ReportViewModeToggle
                        value={viewMode}
                        onChange={setViewMode}
                      />
                    </div>
                  )}
                </CardHeader>

                {displayLastError && (
                  <div className="flex shrink-0 items-start gap-2 border-destructive/20 border-b bg-destructive/10 p-4 text-destructive text-sm print:hidden">
                    <AlertCircleIcon className="size-5 shrink-0" />

                    <p>{displayLastError}</p>
                  </div>
                )}

                <VersionedAnalysisReportWorkspace
                  enabled={analysisReportV2Enabled}
                  artifact={{
                    id: selectedTask.taskId,
                    engine: "molecular_tumor_board",
                    promptVersion: selectedTask.promptVersion,
                    schemaVersion: selectedTask.schemaVersion,
                    reportManifest: selectedTask.reportManifest,
                  }}
                  legacyViewer={tumorBoardReportViewer}
                  title={boardT.viewer.title}
                  defaultView="clinical"
                  hasNewerPatientData={hasNewerSourceDocuments}
                  embeddedInReportCard
                  exclusiveClinicalView
                  pending={isActiveOrPendingLlmJobStatus(selectedTask.status)}
                  productSections={[
                    {
                      id: "tumor-board-report",
                      title: boardT.viewer.title,
                      content: tumorBoardReportViewer,
                      clinicalOnly: true,
                      showTitle: false,
                    },
                  ]}
                />
              </Card>
            )}
          </div>
        </div>

        <ReportEmailDialog
          open={isEmailDialogOpen}
          onOpenChange={setIsEmailDialogOpen}
          endpoint={reportEmailEndpoint}
          defaultEmail={user.email}
          labels={{
            title: reportPdfActions.emailDialog.title,
            description: reportPdfActions.emailDialog.description,
            emailLabel: reportPdfActions.emailDialog.emailLabel,
            emailPlaceholder: reportPdfActions.emailDialog.emailPlaceholder,
            cancel: reportPdfActions.emailDialog.cancel,
            send: reportPdfActions.emailDialog.send,
            sending: reportPdfActions.emailDialog.sending,
            success: reportPdfActions.emailDialog.success,
            errors: {
              invalidEmail: reportPdfActions.emailDialog.errors.invalidEmail,
              rateLimited: reportPdfActions.emailDialog.errors.rateLimited,
              reportNotFound:
                reportPdfActions.emailDialog.errors.reportNotFound,
              pdfGenerating: reportPdfActions.emailDialog.errors.pdfGenerating,
              pdfUnavailable:
                reportPdfActions.emailDialog.errors.pdfUnavailable,
              queueUnavailable:
                reportPdfActions.emailDialog.errors.queueUnavailable,
              generic: reportPdfActions.emailDialog.errors.generic,
            },
          }}
        />

        <Separator className="print:hidden" />
        <ReportMedicalNotice />

        <PageFeedback
          page="dashboard_molecular_tumor_board"
          className="print:hidden"
        />
      </div>
    </div>
  );
}

function resolveMolecularTumorBoardLastError(
  lastError: string,
  t: ReturnType<typeof useTranslations>["dashboard"]["molecularTumorBoard"],
) {
  const normalized = lastError.toLowerCase();
  if (
    normalized.startsWith("mtb_") ||
    normalized.includes("deep research fetch failed (499)") ||
    normalized.includes("gemini failed") ||
    normalized.includes("gemini did not return")
  ) {
    return t.viewer.failedHint;
  }
  return redactAiModelNames(lastError);
}

function formatMolecularTumorBoardMarkdown(input: {
  reportMarkdown: string;
  taskId: string;
  patientName: string | null;
  generatedAt: string;
  status: string;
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
