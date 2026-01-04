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
import { useCallback, useEffect, useRef } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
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
import { MOLECULAR_TUMOR_BOARD_CREDITS } from "~/lib/constants/credits";
import { isPatientRole } from "~/lib/constants/roles";
import { useAdaptivePolling } from "~/lib/hooks/use-adaptive-polling";
import { useTranslations } from "~/lib/i18n/context";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { formatTranslation } from "~/lib/i18n/format";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import {
  getTumorBoardSources,
  listMolecularTumorBoardTasks,
  refreshMolecularTumorBoardTask,
  startMolecularTumorBoardTask,
} from "~/lib/services/molecular-tumor-board.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { requireUser } from "~/middlewares/auth-guard";

const MOLECULAR_TUMOR_BOARD_ROUTE = "/dashboard/molecular-tumor-board" as const;

type RouteContext = {
  cloudflare: { env: Env };
};

type LoaderData = {
  sources: Awaited<ReturnType<typeof getTumorBoardSources>>;
  tasks: Awaited<ReturnType<typeof listMolecularTumorBoardTasks>>;
};

type ActionResult =
  | {
      success: true;
      taskId: string;
      status?: LoaderData["tasks"][number]["status"];
      cached?: boolean;
    }
  | {
      success: true;
      refreshed: true;
      taskId: string;
      status?: LoaderData["tasks"][number]["status"];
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
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.molecularTumorBoard.breadcrumb"),
    to: MOLECULAR_TUMOR_BOARD_ROUTE,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }

  const [sources, tasks] = await Promise.all([
    getTumorBoardSources(user.id),
    listMolecularTumorBoardTasks(user.id),
  ]);

  return data({ sources, tasks });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & { context: RouteContext }) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }

  const env = context.cloudflare.env;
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

  try {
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
      });
    }

    return data<ActionResult>(
      { success: false, error: "unknown_intent" },
      { status: 400 },
    );
  } catch (error) {
    console.error("Molecular Tumor Board Action Error:", error);
    return data<ActionResult>(
      {
        success: false,
        error: error instanceof Error ? error.message : "unknown_error",
      },
      { status: 500 },
    );
  }
}

export default function MolecularTumorBoardRoute() {
  const { sources, tasks } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<ActionResult>();
  const previousFetcherState = useRef(fetcher.state);
  const revalidator = useRevalidator();
  const t = useTranslations();
  const boardT = t.dashboard.molecularTumorBoard;
  const lastHandledError = useRef<string | null>(null);
  const lastHandledInfo = useRef<string | null>(null);
  const lastRefreshSource = useRef<"auto" | "manual" | null>(null);

  const selectedTask = tasks[0] ?? null;
  const displayLastError =
    selectedTask?.status === "failed" && selectedTask.lastError
      ? resolveMolecularTumorBoardLastError(selectedTask.lastError, boardT)
      : null;

  useEffect(() => {
    if (fetcher.state === "submitting") {
      lastHandledInfo.current = null;
    }
    if (fetcher.state === "idle" || !fetcher.formData) return;
    const intent = fetcher.formData.get("intent");
    if (intent === "refresh") {
      const source = fetcher.formData.get("source");
      lastRefreshSource.current =
        source === "manual"
          ? "manual"
          : source === "auto"
            ? "auto"
            : lastRefreshSource.current;
    } else {
      lastRefreshSource.current = null;
    }
  }, [fetcher.formData, fetcher.state]);

  useEffect(() => {
    const previousState = previousFetcherState.current;

    if (fetcher.state !== "idle") {
      previousFetcherState.current = fetcher.state;
      return;
    }

    if (!fetcher.data) return;
    if (previousState === "idle") return;
    previousFetcherState.current = fetcher.state;
    if (
      fetcher.data.success === false &&
      fetcher.data.error === "payment_required"
    ) {
      const message = formatTranslation(boardT.toasts.paymentRequired, {
        credits: MOLECULAR_TUMOR_BOARD_CREDITS,
      });
      if (message !== lastHandledError.current) {
        toast.error(message);
        lastHandledError.current = message;
      }
      return;
    }
    if (fetcher.data.success) {
      if ("refreshed" in fetcher.data) {
        if (lastRefreshSource.current === "manual") {
          toast.success(boardT.toasts.refreshed);
        }
        revalidator.revalidate();
        lastHandledError.current = null;
        lastHandledInfo.current = null;
        lastRefreshSource.current = null;
        return;
      }
      const wasCached =
        "cached" in fetcher.data ? Boolean(fetcher.data.cached) : false;
      const status = "status" in fetcher.data ? fetcher.data.status : null;
      if (wasCached || status === "completed") {
        const alreadyLatestMessage = boardT.toasts.alreadyLatest;
        if (alreadyLatestMessage !== lastHandledInfo.current) {
          toast.info(alreadyLatestMessage);
          lastHandledInfo.current = alreadyLatestMessage;
        }
        revalidator.revalidate();
        lastHandledError.current = null;
        return;
      }
      toast.success(boardT.toasts.started);
      revalidator.revalidate();
      lastHandledError.current = null;
      lastHandledInfo.current = null;
      return;
    }

    const message =
      fetcher.data.error in boardT.errors
        ? boardT.errors[fetcher.data.error as keyof typeof boardT.errors]
        : (boardT.errors.unknown_error ?? boardT.toasts.failed);
    if (message !== lastHandledError.current) {
      toast.error(message);
      lastHandledError.current = message;
    }
  }, [fetcher.data, fetcher.state, revalidator, boardT]);

  const handleCopyReport = async () => {
    if (!selectedTask?.reportMarkdown) return;
    try {
      await navigator.clipboard.writeText(selectedTask.reportMarkdown);
      toast.success(boardT.toasts.copied);
    } catch (_err) {
      toast.error(t.errors.unexpected);
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  const isRevalidating = revalidator.state !== "idle";
  const hasActiveTask = tasks.some(
    (task) => task.status === "queued" || task.status === "processing",
  );
  const paymentRequired =
    fetcher.data?.success === false &&
    fetcher.data.error === "payment_required";
  const paymentData =
    paymentRequired && fetcher.data && "creditBalance" in fetcher.data
      ? {
          creditBalance: fetcher.data.creditBalance,
          freeTrialRemaining: fetcher.data.freeTrialRemaining,
        }
      : null;
  const requirementsMet = Boolean(
    sources.pathologyReport && sources.genomicsReport,
  );
  const startDisabled =
    !requirementsMet ||
    fetcher.state !== "idle" ||
    isRevalidating ||
    hasActiveTask;
  const pendingTasks = tasks.filter(
    (task) => task.status === "queued" || task.status === "processing",
  );
  const activePendingTaskId = pendingTasks[0]?.taskId ?? null;
  const isProcessing = Boolean(activePendingTaskId);

  const handleAutoPoll = useCallback(() => {
    if (!activePendingTaskId) return;
    if (fetcher.state !== "idle") return;
    fetcher.submit(
      { intent: "refresh", taskId: activePendingTaskId, source: "auto" },
      { method: "post" },
    );
  }, [activePendingTaskId, fetcher]);

  useAdaptivePolling({
    pendingItems: pendingTasks,
    poll: handleAutoPoll,
    isEnabled: Boolean(activePendingTaskId),
  });

  return (
    <div className="space-y-8 print:space-y-0">
      <div className="print:hidden">
        <MolecularTumorBoardHero t={boardT} />
      </div>

      {isProcessing && selectedTask && (
        <div className="print:hidden">
          <MolecularTumorBoardProgressCard task={selectedTask} t={boardT} />
        </div>
      )}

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

              <fetcher.Form method="post">
                <input type="hidden" name="intent" value="start" />
                <Button
                  type="submit"
                  disabled={startDisabled}
                  className="w-full"
                >
                  <SparklesIcon className="mr-2 size-4" aria-hidden />
                  {boardT.actions.generate}
                </Button>
              </fetcher.Form>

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

        <div className="space-y-4 print:space-y-0">
          {!selectedTask ? (
            <div className="flex min-h-[min(60svh,25rem)] flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center print:hidden">
              <MicroscopeIcon className="mb-4 size-10 text-muted-foreground/40" />
              <h3 className="font-semibold text-lg">{boardT.history.empty}</h3>
              <p className="mt-1 max-w-sm text-muted-foreground text-sm">
                {boardT.viewer.description}
              </p>
            </div>
          ) : (
            <Card className="flex min-h-0 flex-col lg:h-[70svh] print:h-auto print:min-h-0 print:border-none print:shadow-none">
              <CardHeader className="border-b bg-muted/5 print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="text-xl">
                      {boardT.viewer.title}
                    </CardTitle>
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <span>
                        {new Date(selectedTask.queuedAt).toLocaleString()}
                      </span>
                      {selectedTask.status === "completed" && (
                        <>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <SparklesIcon className="size-3" />
                            {selectedTask.agent ||
                              boardT.viewer.deepResearchAgent}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedTask.status === "completed" && (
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
                    {selectedTask.status !== "completed" && (
                      <fetcher.Form method="post">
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
                          disabled={fetcher.state !== "idle"}
                        >
                          <RefreshCwIcon
                            className={`mr-2 size-3.5 ${fetcher.state !== "idle" ? "animate-spin motion-reduce:animate-none" : ""}`}
                            aria-hidden
                          />
                          {boardT.actions.refresh}
                        </Button>
                      </fetcher.Form>
                    )}
                  </div>
                </div>
              </CardHeader>

              {displayLastError && (
                <div className="flex items-start gap-2 border-destructive/20 border-b bg-destructive/10 p-4 text-destructive text-sm print:hidden">
                  <AlertCircleIcon className="size-5 shrink-0" />
                  <p>{displayLastError}</p>
                </div>
              )}

              <CardContent className="flex min-h-0 flex-1 flex-col p-0">
                {selectedTask.reportMarkdown ? (
                  <ScrollArea className="min-h-0 flex-1 print:h-auto">
                    <div className="p-6 md:p-8 print:p-0">
                      <Markdown className="[&>*]:overflow-wrap-anywhere text-sm">
                        {selectedTask.reportMarkdown}
                      </Markdown>
                    </div>
                  </ScrollArea>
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
                        <fetcher.Form method="post">
                          <input type="hidden" name="intent" value="start" />
                          <Button
                            type="submit"
                            variant="secondary"
                            disabled={fetcher.state !== "idle"}
                          >
                            <RefreshCwIcon
                              className={`mr-2 size-4 ${fetcher.state !== "idle" ? "animate-spin motion-reduce:animate-none" : ""}`}
                            />
                            {boardT.actions.retry}
                          </Button>
                        </fetcher.Form>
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
    <Card className="overflow-hidden border-slate-200 bg-gradient-to-br from-indigo-50 via-white to-purple-50 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900">
      <CardHeader className="pb-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 font-semibold text-indigo-800 text-xs shadow-sm ring-1 ring-indigo-100 dark:bg-slate-800/70 dark:text-indigo-100 dark:ring-slate-700">
            <MicroscopeIcon className="h-4 w-4" />
            {t.breadcrumb}
          </div>
          <PageHeader
            size="lg"
            title={t.pageTitle}
            description={t.description}
            className="sm:flex-col lg:flex-row"
            titleClassName="text-2xl leading-none sm:text-3xl"
            descriptionClassName="max-w-3xl text-base text-slate-800 leading-relaxed dark:text-slate-200"
          />
        </div>
      </CardHeader>
    </Card>
  );
}

function MolecularTumorBoardProgressCard({
  task,
  t,
}: {
  task: LoaderData["tasks"][number];
  t: ReturnType<typeof useTranslations>["dashboard"]["molecularTumorBoard"];
}) {
  return (
    <Card className="border-sky-200 bg-sky-50/50 dark:border-sky-900 dark:bg-sky-950/20">
      <CardContent className="flex items-center justify-between p-6">
        <div className="flex items-center gap-4">
          <div className="relative flex size-10 items-center justify-center">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75 motion-reduce:hidden" />
            <span className="relative inline-flex size-10 items-center justify-center rounded-full bg-sky-500 text-white shadow-sm">
              <SparklesIcon className="size-5" />
            </span>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-sky-900 dark:text-sky-100">
              {task.status === "queued" ? t.status.queued : t.status.processing}
            </p>
            <p className="text-sky-700 text-sm dark:text-sky-300">
              {task.status === "queued"
                ? t.viewer.queuedHint
                : t.viewer.processingHint}
            </p>
          </div>
        </div>
        <Badge variant="outline" className="bg-white/50 dark:bg-black/20">
          {task.agent || t.viewer.deepResearchAgent}
        </Badge>
      </CardContent>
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
