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
import { useEffect, useMemo, useRef, useState } from "react";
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
import { Streamdown } from "streamdown";

import { PaymentRequiredPrompt } from "~/components/billing";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { ScrollArea } from "~/components/ui/scroll-area";
import { MOLECULAR_TUMOR_BOARD_CREDITS } from "~/lib/constants/credits";
import { isPatientRole } from "~/lib/constants/roles";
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
  | { success: true; taskId: string }
  | { success: true; refreshed: true; taskId: string }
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
  const { user } = await requireUser(request.headers);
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
  const { user } = await requireUser(request.headers);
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
        return data<ActionResult>({ success: true, taskId: result.taskId });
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
      await refreshMolecularTumorBoardTask(env, {
        patientId: user.id,
        taskId: taskId.trim(),
      });
      return data<ActionResult>({
        success: true,
        refreshed: true,
        taskId: taskId.trim(),
      });
    }

    return data<ActionResult>(
      { success: false, error: "unknown_intent" },
      { status: 400 },
    );
  } catch (error) {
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
  const revalidator = useRevalidator();
  const t = useTranslations();
  const boardT = t.dashboard.molecularTumorBoard;
  const lastHandledTaskId = useRef<string | null>(null);
  const lastHandledError = useRef<string | null>(null);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    tasks[0]?.taskId ?? null,
  );

  const selectedTask = useMemo(() => {
    return tasks.find((task) => task.taskId === selectedTaskId) ?? null;
  }, [selectedTaskId, tasks]);

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) return;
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
        lastHandledTaskId.current = null;
      }
      return;
    }
    if (fetcher.data.success) {
      if ("refreshed" in fetcher.data) {
        // toast.success(boardT.toasts.refreshed); // Silence toast on auto-refresh
        revalidator.revalidate();
        lastHandledError.current = null;
        return;
      }
      if (fetcher.data.taskId !== lastHandledTaskId.current) {
        toast.success(boardT.toasts.started);
        setSelectedTaskId(fetcher.data.taskId);
        revalidator.revalidate();
        lastHandledTaskId.current = fetcher.data.taskId;
        lastHandledError.current = null;
      }
      return;
    }

    const message =
      fetcher.data.error in boardT.errors
        ? boardT.errors[fetcher.data.error as keyof typeof boardT.errors]
        : (boardT.errors.unknown_error ?? boardT.toasts.failed);
    if (message !== lastHandledError.current) {
      toast.error(message);
      lastHandledError.current = message;
      lastHandledTaskId.current = null;
    }
  }, [fetcher.data, fetcher.state, revalidator, boardT]);

  // Auto-poll for status updates when processing
  useEffect(() => {
    if (!selectedTask) return;
    const isActive =
      selectedTask.status === "queued" || selectedTask.status === "processing";

    if (!isActive) return;

    const timer = setInterval(() => {
      if (fetcher.state === "idle") {
        fetcher.submit(
          { intent: "refresh", taskId: selectedTask.taskId },
          { method: "post" },
        );
      }
    }, 4000);

    return () => clearInterval(timer);
  }, [selectedTask, fetcher]);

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
  const isProcessing =
    selectedTask?.status === "queued" || selectedTask?.status === "processing";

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
                        className={`mr-2 size-3.5 ${isRevalidating ? "animate-spin" : ""}`}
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

          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-base">
                {boardT.history.title}
              </CardTitle>
              <CardDescription>{boardT.history.description}</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {tasks.length === 0 ? (
                <div className="py-4 text-center text-muted-foreground text-sm">
                  {boardT.history.empty}
                </div>
              ) : (
                <ScrollArea className="h-[400px] pr-2">
                  <div className="space-y-2">
                    {tasks.map((task) => (
                      <Button
                        key={task.taskId}
                        type="button"
                        variant={
                          task.taskId === selectedTaskId ? "secondary" : "ghost"
                        }
                        className="h-auto w-full justify-start px-3 py-3"
                        onClick={() => setSelectedTaskId(task.taskId)}
                      >
                        <div className="flex w-full flex-col items-start gap-1 text-left">
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="font-medium text-sm">
                              {new Date(task.queuedAt).toLocaleDateString()}
                            </span>
                            <StatusBadge status={task.status} t={boardT} />
                          </div>
                          <span className="line-clamp-1 text-muted-foreground text-xs">
                            {task.status === "completed"
                              ? boardT.history.reportReadyLabel
                              : boardT.history.runNumberTemplate.replace(
                                  "{id}",
                                  task.taskId.slice(0, 4),
                                )}
                          </span>
                        </div>
                      </Button>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 print:space-y-0">
          {!selectedTask ? (
            <div className="flex h-[400px] flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center print:hidden">
              <MicroscopeIcon className="mb-4 size-10 text-muted-foreground/40" />
              <h3 className="font-semibold text-lg">{boardT.viewer.empty}</h3>
              <p className="mt-1 max-w-sm text-muted-foreground text-sm">
                {boardT.viewer.emptyDescription}
              </p>
            </div>
          ) : (
            <Card className="flex min-h-[600px] flex-col print:min-h-0 print:border-none print:shadow-none">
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
                        <Button
                          type="submit"
                          variant="outline"
                          size="sm"
                          disabled={fetcher.state !== "idle"}
                        >
                          <RefreshCwIcon
                            className={`mr-2 size-3.5 ${fetcher.state !== "idle" ? "animate-spin" : ""}`}
                            aria-hidden
                          />
                          {boardT.actions.refresh}
                        </Button>
                      </fetcher.Form>
                    )}
                  </div>
                </div>
              </CardHeader>

              {selectedTask.lastError && selectedTask.status === "failed" && (
                <div className="flex items-start gap-2 border-destructive/20 border-b bg-destructive/10 p-4 text-destructive text-sm print:hidden">
                  <AlertCircleIcon className="size-5 shrink-0" />
                  <p>{selectedTask.lastError}</p>
                </div>
              )}

              <CardContent className="flex-1 p-0">
                {selectedTask.reportMarkdown ? (
                  <ScrollArea className="h-[800px] print:h-auto">
                    <div className="p-6 md:p-8 print:p-0">
                      <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-semibold prose-a:text-primary hover:prose-a:underline">
                        <Streamdown>{selectedTask.reportMarkdown}</Streamdown>
                      </div>
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center p-12 text-center text-muted-foreground print:hidden">
                    {selectedTask.status === "processing" ? (
                      <div className="space-y-3">
                        <div className="relative mx-auto flex size-12">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
                          <span className="relative inline-flex size-12 items-center justify-center rounded-full border border-sky-500/20 bg-sky-500/10">
                            <SparklesIcon className="size-6 text-sky-600 dark:text-sky-400" />
                          </span>
                        </div>
                        <p>{boardT.viewer.processingHint}</p>
                      </div>
                    ) : selectedTask.status === "queued" ? (
                      <p>{boardT.viewer.queuedHint}</p>
                    ) : selectedTask.status === "failed" ? (
                      <p>{boardT.viewer.failedHint}</p>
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

function MolecularTumorBoardHero({
  t,
}: {
  t: ReturnType<typeof useTranslations>["dashboard"]["molecularTumorBoard"];
}) {
  return (
    <Card className="overflow-hidden border-slate-200 bg-gradient-to-br from-indigo-50 via-white to-purple-50 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 font-semibold text-indigo-800 text-xs shadow-sm ring-1 ring-indigo-100 dark:bg-slate-800/70 dark:text-indigo-100 dark:ring-slate-700">
              <MicroscopeIcon className="h-4 w-4" />
              {t.breadcrumb}
            </div>
            <CardTitle className="text-2xl sm:text-3xl">
              {t.pageTitle}
            </CardTitle>
            <CardDescription className="max-w-3xl text-base text-slate-800 leading-relaxed dark:text-slate-200">
              {t.description}
            </CardDescription>
          </div>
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
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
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
          {t.viewer.deepResearchAgent}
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

function StatusBadge({
  status,
  t,
}: {
  status: LoaderData["tasks"][number]["status"];
  t: ReturnType<typeof useTranslations>["dashboard"]["molecularTumorBoard"];
}) {
  const label =
    status in t.status ? t.status[status as keyof typeof t.status] : status;

  if (status === "completed") {
    return (
      <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700">
        {label}
      </Badge>
    );
  }
  if (status === "failed") {
    return <Badge variant="destructive">{label}</Badge>;
  }
  if (status === "processing") {
    return (
      <Badge
        variant="secondary"
        className="animate-pulse bg-sky-100 text-sky-700"
      >
        {label}
      </Badge>
    );
  }
  return <Badge variant="outline">{label}</Badge>;
}
