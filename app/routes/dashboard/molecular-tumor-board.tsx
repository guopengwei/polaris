import { getRuntimeEnv } from "@workers/shared/bindings";
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  CopyIcon,
  FileTextIcon,
  MicroscopeIcon,
  PrinterIcon,
  RefreshCwIcon,
  SparklesIcon,
} from "lucide-react";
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
} from "react-router";
import { toast } from "sonner";

import { PaymentRequiredPrompt } from "~/components/billing";
import { PageHeader } from "~/components/layout/page-header";
import { AiDataQualityCard } from "~/components/patient/ai-data-quality-card";
import { MolecularTumorBoardPatientOverview } from "~/components/patient/molecular-tumor-board/MolecularTumorBoardPatientOverview";
import { PageFeedback } from "~/components/patient/page-feedback";
import {
  type ReportViewMode,
  ReportViewModeToggle,
} from "~/components/patient/report-view-mode-toggle";
import { PrintMedicalDisclaimer } from "~/components/reports/PrintMedicalDisclaimer";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { ScrollArea } from "~/components/ui/scroll-area";
import { StatusBadge } from "~/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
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
};

type MolecularTumorBoardReportTab = {
  value: string;
  label: string;
  markdown: string;
};

type MolecularTumorBoardReportTabWithShortLabel =
  MolecularTumorBoardReportTab & {
    shortLabel: string;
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

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver/overview");
  }

  const [sources, tasks] = await Promise.all([
    getTumorBoardSources(user.id),
    listMolecularTumorBoardTasks(user.id),
  ]);

  return data({ sources, tasks, patientName: user.name });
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
  } = useLoaderData<typeof loader>();
  const startFetcher = useFetcher<ActionResult>();
  const refreshFetcher = useFetcher<ActionResult>();
  const previousStartFetcherState = useRef(startFetcher.state);
  const previousRefreshFetcherState = useRef(refreshFetcher.state);
  const revalidator = useRevalidator();
  const t = useTranslations();
  const boardT = t.dashboard.molecularTumorBoard;
  const reportCopy = t.common.reports;
  const lastHandledError = useRef<string | null>(null);
  const lastHandledInfo = useRef<string | null>(null);
  const lastRefreshSource = useRef<"auto" | "manual" | null>(null);
  const [taskOverridesById, setTaskOverridesById] = useState<
    Record<string, Partial<LoaderData["tasks"][number]>>
  >({});
  const [activeReportTab, setActiveReportTab] = useState("executive");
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

  const selectedTask = tasks[0] ?? null;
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
  const reportTabs = useMemo<
    MolecularTumorBoardReportTabWithShortLabel[]
  >(() => {
    if (!selectedTask?.reportMarkdown) return [];
    const tabs = buildMolecularTumorBoardReportTabs({
      reportMarkdown: selectedTask.reportMarkdown,
      sectionsT: boardT.sections,
    });

    return tabs.map((tab) => ({
      ...tab,
      shortLabel: resolveMolecularTumorBoardTabShortLabel({
        fallbackLabel: tab.label,
        sectionsShortT: boardT.sectionsShort,
        value: tab.value,
      }),
    }));
  }, [selectedTask?.reportMarkdown, boardT.sections, boardT.sectionsShort]);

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
    setActiveReportTab("executive");
    setViewMode("simple");
  }, [selectedTask?.taskId]);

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

  const executiveMarkdown =
    reportTabs.find((tab) => tab.value === "executive")?.markdown ?? null;
  const variantsMarkdown =
    reportTabs.find((tab) => tab.value === "variants")?.markdown ?? null;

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

  useAdaptivePolling({
    pendingItems: pollingTasks,
    poll: handleAutoPoll,
    isEnabled: Boolean(activePendingTaskId),
  });

  return (
    <div className="space-y-8 print:space-y-0">
      <div className="print:hidden">
        <MolecularTumorBoardHero t={boardT} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px,1fr]">
        <div className="space-y-6 print:hidden">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {boardT.actions.generate}
              </CardTitle>
              <CardDescription>{boardT.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <SourceStatus
                  title={boardT.requirements.pathology}
                  source={sources.pathologyReport}
                  missingLabel={boardT.requirements.missingPathology}
                />
                <SourceStatus
                  title={boardT.requirements.genomics}
                  source={sources.genomicsReport}
                  missingLabel={boardT.requirements.missingGenomics}
                />
              </div>

              {!requirementsMet && (
                <div className="rounded-md bg-muted/50 p-3 text-muted-foreground text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex-1">
                      {boardT.requirements.hint}{" "}
                      <a
                        href={href("/dashboard/documents")}
                        className="underline underline-offset-4"
                      >
                        {boardT.actions.openDocuments}
                      </a>
                      .
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="shrink-0"
                      disabled={isRevalidating}
                      onClick={() => revalidator.revalidate()}
                    >
                      <RefreshCwIcon
                        className={`mr-2 size-3.5 ${isRevalidating ? "animate-spin motion-reduce:animate-none" : ""}`}
                        aria-hidden
                      />
                      {boardT.actions.recheckSources}
                    </Button>
                  </div>
                </div>
              )}

              <startFetcher.Form method="post">
                <input type="hidden" name="intent" value="start" />
                <Button
                  type="submit"
                  disabled={startDisabled}
                  className="w-full"
                >
                  <SparklesIcon
                    className={`mr-2 size-4 ${startFetcher.state !== "idle" ? "animate-spin motion-reduce:animate-none" : ""}`}
                    aria-hidden
                  />
                  {boardT.actions.generate}
                </Button>
              </startFetcher.Form>

              <p className="text-center text-muted-foreground text-xs">
                {formatTranslation(boardT.actions.creditCost, {
                  credits: MOLECULAR_TUMOR_BOARD_CREDITS,
                })}
              </p>

              {paymentRequired && paymentData && (
                <PaymentRequiredPrompt
                  reason={
                    paymentData.freeTrialRemaining > 0
                      ? "insufficient_credits"
                      : "free_trial_expired"
                  }
                  freeTrialRemaining={paymentData.freeTrialRemaining}
                  creditBalance={paymentData.creditBalance}
                  serviceName={boardT.title}
                  creditsRequired={MOLECULAR_TUMOR_BOARD_CREDITS}
                />
              )}
            </CardContent>
          </Card>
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
            <Card className="print-report-root flex min-h-0 flex-col lg:h-[70svh] print:h-auto print:min-h-0 print:border-none print:shadow-none">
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

              <CardHeader className="border-b bg-muted/5 print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="text-xl">
                      {boardT.viewer.title}
                    </CardTitle>
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <span>
                        {boardT.viewer.runCreated}{" "}
                        {new Date(selectedTask.queuedAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={selectedTask.status}
                      pulse={
                        selectedTask.status === "queued" ||
                        selectedTask.status === "processing"
                      }
                    >
                      {selectedTask.status === "queued"
                        ? boardT.status.queued
                        : selectedTask.status === "processing"
                          ? boardT.status.processing
                          : selectedTask.status === "failed"
                            ? boardT.status.failed
                            : boardT.status.completed}
                    </StatusBadge>
                    <Badge variant="outline">
                      <SparklesIcon className="mr-1 size-3.5" aria-hidden />
                      {selectedTask.agent || boardT.viewer.deepResearchAgent}
                    </Badge>
                    {selectedTask.reportMarkdown && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleCopyReport}
                        >
                          <CopyIcon className="mr-2 size-3.5" aria-hidden />
                          {boardT.actions.copy}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handlePrintReport}
                        >
                          <PrinterIcon className="mr-2 size-3.5" aria-hidden />
                          {boardT.actions.print}
                        </Button>
                      </>
                    )}
                    {!selectedTask.reportMarkdown && (
                      <refreshFetcher.Form method="post">
                        <input type="hidden" name="intent" value="refresh" />
                        <input
                          type="hidden"
                          name="taskId"
                          value={selectedTask.taskId}
                        />
                        <input type="hidden" name="source" value="manual" />
                        <Button
                          type="submit"
                          variant="outline"
                          size="sm"
                          disabled={refreshFetcher.state !== "idle"}
                        >
                          <RefreshCwIcon
                            className={`mr-2 size-3.5 ${refreshFetcher.state !== "idle" ? "animate-spin motion-reduce:animate-none" : ""}`}
                            aria-hidden
                          />
                          {boardT.actions.refresh}
                        </Button>
                      </refreshFetcher.Form>
                    )}
                  </div>
                </div>
                {selectedTask.reportMarkdown ? (
                  <div className="mt-4">
                    <ReportViewModeToggle
                      value={viewMode}
                      onChange={setViewMode}
                    />
                  </div>
                ) : null}
              </CardHeader>

              {displayLastError && (
                <div className="flex items-start gap-2 border-destructive/20 border-b bg-destructive/10 p-4 text-destructive text-sm print:hidden">
                  <AlertCircleIcon className="size-5 shrink-0" />
                  <p>{displayLastError}</p>
                </div>
              )}

              <CardContent className="flex min-h-0 flex-1 flex-col p-0">
                {selectedTask.reportMarkdown ? (
                  <>
                    <div className="hidden print:block">
                      <div className="p-6 md:p-8 print:p-8 print:pt-0">
                        <Markdown
                          className={reportMarkdownClassName}
                          components={reportMarkdownComponents}
                        >
                          {selectedTask.reportMarkdown}
                        </Markdown>
                        <PrintMedicalDisclaimer className="print:mt-12" />
                      </div>
                    </div>
                    {viewMode === "simple" ? (
                      <ScrollArea className="min-h-0 flex-1 print:hidden">
                        <div className="space-y-6 p-6 md:p-8">
                          <AiDataQualityCard
                            updatedAt={
                              selectedTask.completedAt ?? selectedTask.updatedAt
                            }
                            documentCount={tumorBoardDocumentCount}
                            hasNewerData={hasNewerSourceDocuments}
                          />
                          <MolecularTumorBoardPatientOverview
                            executiveMarkdown={executiveMarkdown}
                            variantsMarkdown={variantsMarkdown}
                            onShowClinicalDetails={() =>
                              setViewMode("clinical")
                            }
                            onViewVariants={
                              reportTabs.some((tab) => tab.value === "variants")
                                ? () => {
                                    setActiveReportTab("variants");
                                    setViewMode("clinical");
                                  }
                                : undefined
                            }
                          />
                        </div>
                      </ScrollArea>
                    ) : reportTabs.length > 0 ? (
                      <Tabs
                        value={resolvedActiveReportTab}
                        onValueChange={(value) => setActiveReportTab(value)}
                        className="flex min-h-0 flex-1 flex-col print:hidden"
                      >
                        <div className="border-b bg-muted/5 px-4 py-3">
                          <div className="rounded-lg bg-muted p-1">
                            <TabsList className="scrollbar-hide scroll-momentum flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto bg-transparent p-0 md:h-auto md:flex-wrap md:overflow-visible">
                              {reportTabs.map((tab) => (
                                <TabsTrigger
                                  key={tab.value}
                                  value={tab.value}
                                  className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background/70 data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                                  title={tab.label}
                                >
                                  {tab.shortLabel}
                                </TabsTrigger>
                              ))}
                            </TabsList>
                          </div>
                        </div>

                        {reportTabs.map((tab) => (
                          <TabsContent
                            key={tab.value}
                            value={tab.value}
                            className="mt-0 min-h-0 flex-1"
                          >
                            <ScrollArea className="h-full">
                              <div className="space-y-4 p-6 md:p-8">
                                <h3 className="font-semibold text-base">
                                  {tab.label}
                                </h3>
                                <Markdown
                                  className={reportMarkdownClassName}
                                  components={reportMarkdownComponents}
                                >
                                  {tab.markdown}
                                </Markdown>
                              </div>
                            </ScrollArea>
                          </TabsContent>
                        ))}
                      </Tabs>
                    ) : (
                      <ScrollArea className="min-h-0 flex-1 print:hidden">
                        <div className="space-y-4 p-6 md:p-8">
                          <Markdown
                            className={reportMarkdownClassName}
                            components={reportMarkdownComponents}
                          >
                            {selectedTask.reportMarkdown}
                          </Markdown>
                        </div>
                      </ScrollArea>
                    )}
                  </>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center p-12 text-center text-muted-foreground print:hidden">
                    {selectedTask.status === "processing" ? (
                      <div className="space-y-3">
                        <div className="relative mx-auto flex size-12">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75 motion-reduce:hidden" />
                          <span className="relative inline-flex size-12 items-center justify-center rounded-full border border-sky-500/20 bg-sky-500/10">
                            <SparklesIcon className="size-6 text-sky-600 dark:text-sky-400" />
                          </span>
                        </div>
                        <p>{boardT.viewer.processingHint}</p>
                      </div>
                    ) : selectedTask.status === "queued" ? (
                      <p>{boardT.viewer.queuedHint}</p>
                    ) : selectedTask.status === "failed" ? (
                      <div className="flex flex-col items-center gap-4">
                        <p>{boardT.viewer.failedHint}</p>
                        <startFetcher.Form method="post">
                          <input type="hidden" name="intent" value="start" />
                          <Button
                            type="submit"
                            variant="secondary"
                            disabled={startFetcher.state !== "idle"}
                          >
                            <RefreshCwIcon
                              className={`mr-2 size-4 ${startFetcher.state !== "idle" ? "animate-spin motion-reduce:animate-none" : ""}`}
                            />
                            {boardT.actions.retry}
                          </Button>
                        </startFetcher.Form>
                      </div>
                    ) : (
                      <p>{boardT.viewer.emptyReportHint}</p>
                    )}
                  </div>
                )}
              </CardContent>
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

function MolecularTumorBoardHero({
  t,
}: {
  t: ReturnType<typeof useTranslations>["dashboard"]["molecularTumorBoard"];
}) {
  return (
    <Card className="overflow-hidden border border-border/60 bg-muted/20 shadow-sm dark:bg-muted/10">
      <CardHeader className="pb-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-background/60 px-3 py-1 font-semibold text-foreground text-xs shadow-sm ring-1 ring-border/60 dark:bg-background/40">
            <MicroscopeIcon className="h-4 w-4" />
            {t.breadcrumb}
          </div>
          <PageHeader
            size="lg"
            title={t.pageTitle}
            description={t.description}
            className="sm:flex-col lg:flex-row"
            titleClassName="text-2xl leading-none sm:text-3xl"
            descriptionClassName="max-w-3xl text-base text-muted-foreground leading-relaxed"
          />
        </div>
      </CardHeader>
    </Card>
  );
}

function SourceStatus({
  title,
  source,
  missingLabel,
}: {
  title: string;
  source: LoaderData["sources"]["pathologyReport"] | null;
  missingLabel: string;
}) {
  const isReady = !!source;
  return (
    <div
      className={`flex items-center justify-between rounded-lg border p-3 transition-colors ${
        isReady
          ? "border-green-200 bg-green-50/50 dark:border-green-900/50 dark:bg-green-900/20"
          : "border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/50"
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex size-8 items-center justify-center rounded-full border ${
            isReady
              ? "border-green-200 bg-green-100 text-green-600 dark:border-green-900 dark:bg-green-900/50 dark:text-green-400"
              : "border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500"
          }`}
        >
          {isReady ? (
            <CheckCircle2Icon className="size-4" />
          ) : (
            <FileTextIcon className="size-4" />
          )}
        </div>
        <div className="space-y-0.5">
          <div className="font-medium text-foreground text-sm">{title}</div>
          <div className="max-w-[180px] truncate text-muted-foreground text-xs">
            {source ? (source.title ?? source.documentType) : missingLabel}
          </div>
        </div>
      </div>
    </div>
  );
}

type MolecularTumorBoardReportTabInput = {
  reportMarkdown: string;
  sectionsT: ReturnType<
    typeof useTranslations
  >["dashboard"]["molecularTumorBoard"]["sections"];
};

type MarkdownSection = {
  title: string;
  markdown: string;
};

function buildMolecularTumorBoardReportTabs({
  reportMarkdown,
  sectionsT,
}: MolecularTumorBoardReportTabInput): MolecularTumorBoardReportTab[] {
  const sections = parseMarkdownSections(reportMarkdown);
  return mapMolecularTumorBoardPromptSections(sections, sectionsT);
}

function parseMarkdownSections(markdown: string): MarkdownSection[] {
  const headingLevel = resolveMarkdownHeadingLevel(markdown);
  if (!headingLevel) return [];

  const headingPrefix = "#".repeat(headingLevel);
  const headingRegex = new RegExp(`^\\s*${headingPrefix}(?!#)\\s+(.*)$`);
  const lines = markdown.split(/\r?\n/);

  const sections: { title: string; lines: string[] }[] = [];
  let current: { title: string; lines: string[] } | null = null;

  for (const line of lines) {
    const match = headingRegex.exec(line);
    if (match) {
      if (current) sections.push(current);
      current = { title: match[1]?.trim() ?? "", lines: [] };
      continue;
    }
    if (current) current.lines.push(line);
  }

  if (current) sections.push(current);

  return sections
    .map((section) => ({
      title: section.title,
      markdown: section.lines.join("\n").trim(),
    }))
    .filter((section) => section.title && section.markdown.trim().length > 0);
}

function resolveMarkdownHeadingLevel(markdown: string): number | null {
  if (/^\s*##(?!#)\s+/m.test(markdown)) return 2;
  if (/^\s*###(?!#)\s+/m.test(markdown)) return 3;
  return null;
}

type PromptSectionTab = MolecularTumorBoardReportTab & { value: string };

function normalizeMarkdownHeading(title: string) {
  return title
    .toLowerCase()
    .replaceAll(/[\\*_`~]/g, "")
    .replaceAll(/^\s*\d+\s*[.)-]\s*/g, "")
    .replaceAll(/\\s+/g, " ")
    .trim();
}

function mapMolecularTumorBoardPromptSections(
  sections: MarkdownSection[],
  sectionsT: ReturnType<
    typeof useTranslations
  >["dashboard"]["molecularTumorBoard"]["sections"],
): PromptSectionTab[] {
  const normalizedTitles = sections.map((section) =>
    normalizeMarkdownHeading(section.title),
  );
  const sectionNumbers = sections.map((section) =>
    parseSectionNumber(section.title),
  );

  const numericSectionNumbers = sectionNumbers.filter(
    (sectionNumber): sectionNumber is number => sectionNumber != null,
  );
  const usesPromptV4Numbering =
    numericSectionNumbers.length > 0 && Math.max(...numericSectionNumbers) >= 8;

  const promptSections: Array<{
    value: PromptSectionTab["value"];
    fallbackLabel: string;
    patterns: string[];
    sectionNumber: number;
  }> = usesPromptV4Numbering
    ? [
        {
          value: "executive",
          fallbackLabel: sectionsT.executive,
          patterns: [
            "executive clinical summary",
            "executive summary",
            "clinical summary",
          ],
          sectionNumber: 1,
        },
        {
          value: "variants",
          fallbackLabel: sectionsT.variants,
          patterns: [
            "variant analysis",
            "biological significance",
            "variant",
            "mutation",
          ],
          sectionNumber: 2,
        },
        {
          value: "pathway-analysis",
          fallbackLabel: sectionsT.pathway,
          patterns: ["pathway analysis", "pathway", "oncogenic pathway"],
          sectionNumber: 3,
        },
        {
          value: "therapeutic",
          fallbackLabel: sectionsT.therapeutic,
          patterns: [
            "therapeutic implications",
            "therapeutic",
            "therapy",
            "treatment",
          ],
          sectionNumber: 4,
        },
        {
          value: "immunotherapy",
          fallbackLabel: sectionsT.immunotherapy,
          patterns: [
            "immunotherapy assessment",
            "immunotherapy",
            "immune checkpoint",
            "ici",
          ],
          sectionNumber: 5,
        },
        {
          value: "cell-therapy",
          fallbackLabel: sectionsT.cellTherapy,
          patterns: [
            "cell therapy assessment",
            "cell therapy",
            "car-t",
            "car-nk",
            "tcr-t",
          ],
          sectionNumber: 6,
        },
        {
          value: "hereditary",
          fallbackLabel: sectionsT.hereditary,
          patterns: [
            "hereditary cancer risk",
            "hereditary",
            "germline",
            "genetic counseling",
          ],
          sectionNumber: 7,
        },
        {
          value: "references",
          fallbackLabel: sectionsT.references,
          patterns: ["references", "reference", "citations", "sources"],
          sectionNumber: 8,
        },
      ]
    : [
        {
          value: "executive",
          fallbackLabel: sectionsT.executive,
          patterns: [
            "executive clinical summary",
            "executive summary",
            "clinical summary",
          ],
          sectionNumber: 1,
        },
        {
          value: "variants",
          fallbackLabel: sectionsT.variants,
          patterns: [
            "variant analysis",
            "biological significance",
            "variant",
            "mutation",
          ],
          sectionNumber: 2,
        },
        {
          value: "pathway-analysis",
          fallbackLabel: sectionsT.pathway,
          patterns: ["pathway analysis", "pathway", "oncogenic pathway"],
          sectionNumber: 0,
        },
        {
          value: "therapeutic",
          fallbackLabel: sectionsT.therapeutic,
          patterns: [
            "therapeutic implications",
            "therapeutic",
            "therapy",
            "treatment",
          ],
          sectionNumber: 3,
        },
        {
          value: "immunotherapy",
          fallbackLabel: sectionsT.immunotherapy,
          patterns: [
            "immunotherapy assessment",
            "immunotherapy",
            "immune checkpoint",
            "ici",
          ],
          sectionNumber: 4,
        },
        {
          value: "cell-therapy",
          fallbackLabel: sectionsT.cellTherapy,
          patterns: [
            "cell therapy assessment",
            "cell therapy",
            "car-t",
            "car-nk",
            "tcr-t",
          ],
          sectionNumber: 5,
        },
        {
          value: "hereditary",
          fallbackLabel: sectionsT.hereditary,
          patterns: [
            "hereditary cancer risk",
            "hereditary",
            "germline",
            "genetic counseling",
          ],
          sectionNumber: 6,
        },
        {
          value: "references",
          fallbackLabel: sectionsT.references,
          patterns: ["references", "reference", "citations", "sources"],
          sectionNumber: 7,
        },
      ];

  const chosenIndexes = new Set<number>();
  const ordered: PromptSectionTab[] = [];

  for (const sectionDef of promptSections) {
    const numberMatchIndex = sectionNumbers.findIndex(
      (sectionNumber, index) =>
        !chosenIndexes.has(index) && sectionNumber === sectionDef.sectionNumber,
    );
    const matchIndex =
      numberMatchIndex !== -1
        ? numberMatchIndex
        : normalizedTitles.findIndex(
            (title, index) =>
              !chosenIndexes.has(index) &&
              sectionDef.patterns.some((pattern) => title.includes(pattern)),
          );
    if (matchIndex === -1) continue;

    chosenIndexes.add(matchIndex);
    const matched = sections[matchIndex] as MarkdownSection;
    const label =
      stripSectionNumber(matched.title).trim() || sectionDef.fallbackLabel;

    ordered.push({
      value: sectionDef.value,
      label,
      markdown: matched.markdown,
    });
  }

  if (ordered.length > 0) return ordered;

  return sections.slice(0, 6).map((section, index) => ({
    value: `section-${index + 1}`,
    label: stripSectionNumber(section.title).trim() || section.title,
    markdown: section.markdown,
  }));
}

function stripSectionNumber(title: string) {
  return title.replace(/^\s*\d+\s*[.)-]\s*/g, "");
}

function parseSectionNumber(title: string): number | null {
  const match = title.match(/^\s*(\d+)\s*[.)-]\s*/);
  if (!match) return null;
  const parsed = Number.parseInt(match[1] ?? "", 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function resolveMolecularTumorBoardTabShortLabel(input: {
  value: string;
  fallbackLabel: string;
  sectionsShortT: ReturnType<
    typeof useTranslations
  >["dashboard"]["molecularTumorBoard"]["sectionsShort"];
}): string {
  if (input.value === "executive") return input.sectionsShortT.executive;
  if (input.value === "variants") return input.sectionsShortT.variants;
  if (input.value === "pathway-analysis") return input.sectionsShortT.pathway;
  if (input.value === "therapeutic") return input.sectionsShortT.therapeutic;
  if (input.value === "immunotherapy")
    return input.sectionsShortT.immunotherapy;
  if (input.value === "cell-therapy") return input.sectionsShortT.cellTherapy;
  if (input.value === "hereditary") return input.sectionsShortT.hereditary;
  if (input.value === "references") return input.sectionsShortT.references;
  return input.fallbackLabel;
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
