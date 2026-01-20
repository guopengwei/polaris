import { CopyIcon, MicroscopeIcon, PrinterIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { LoaderFunctionArgs } from "react-router";
import { data, Link, useLoaderData, useParams } from "react-router";
import { toast } from "sonner";

import { PageHeader } from "~/components/layout/page-header";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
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
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import {
  getTumorBoardSources,
  listMolecularTumorBoardTasks,
  type MolecularTumorBoardTaskSummary,
  type TumorBoardSources,
} from "~/lib/services/molecular-tumor-board.server";
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";

type LoaderData = {
  sources: TumorBoardSources;
  tasks: MolecularTumorBoardTaskSummary[];
  canManage: boolean;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).supportWorkspace.messages.errors[
        "patient-id-required"
      ],
      { status: 400 },
    );
  }

  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "molecular-tumor-board",
    requireManage: false,
  });

  await logWorkspaceView({
    actorId: context.user.id,
    patientId,
    tab: "molecular-tumor-board",
  });

  const [sources, tasks] = await Promise.all([
    getTumorBoardSources(patientId),
    listMolecularTumorBoardTasks(patientId),
  ]);

  return data<LoaderData>({
    sources,
    tasks,
    canManage: context.canManage,
  });
}

export default function SupportPatientMolecularTumorBoardRoute() {
  const { sources, tasks, canManage } = useLoaderData<typeof loader>();
  const params = useParams();
  const patientId = params.patientId ?? null;
  const translations = useTranslations();
  const t = translations.supportWorkspace.molecularTumorBoard;
  const boardT = translations.dashboard.molecularTumorBoard;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    tasks.at(0)?.taskId ?? null,
  );

  useEffect(() => {
    if (!selectedTaskId && tasks.length > 0) {
      setSelectedTaskId(tasks[0]?.taskId ?? null);
    }
  }, [selectedTaskId, tasks]);

  const selectedTask = useMemo(() => {
    if (!selectedTaskId) return tasks.at(0) ?? null;
    return (
      tasks.find((task) => task.taskId === selectedTaskId) ??
      tasks.at(0) ??
      null
    );
  }, [selectedTaskId, tasks]);

  const handleCopyReport = useCallback(async () => {
    if (!selectedTask?.reportMarkdown) return;
    try {
      await navigator.clipboard.writeText(selectedTask.reportMarkdown);
      toast.success(boardT.toasts.copied);
    } catch {
      toast.error(boardT.toasts.failed);
    }
  }, [
    boardT.toasts.copied,
    boardT.toasts.failed,
    selectedTask?.reportMarkdown,
  ]);

  const handlePrintReport = useCallback(() => {
    if (typeof window === "undefined") return;
    window.print();
  }, []);

  return (
    <div className="space-y-6">
      {!canManage && (
        <Alert>
          <AlertTitle>{t.viewOnlyTitle}</AlertTitle>
          <AlertDescription>{t.viewOnlyDescription}</AlertDescription>
        </Alert>
      )}

      <PageHeader
        as="h2"
        size="md"
        title={
          <span className="inline-flex items-center gap-2">
            <MicroscopeIcon className="size-5" aria-hidden />
            {t.cardTitle}
          </span>
        }
        description={t.cardDescription}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t.sourcesTitle}</CardTitle>
          <CardDescription>{t.sourcesDescription}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <SourceRow
            label={boardT.requirements.pathology}
            source={sources.pathologyReport}
            statusCopy={boardT.requirements}
            formatRelativeTime={formatRelativeTime}
          />
          <SourceRow
            label={boardT.requirements.genomics}
            source={sources.genomicsReport}
            statusCopy={boardT.requirements}
            formatRelativeTime={formatRelativeTime}
          />
          {patientId ? (
            <Button asChild size="sm" variant="secondary">
              <Link to={`/dashboard/caregiver/${patientId}/documents`}>
                {translations.supportWorkspace.layout.tabs.documents}
              </Link>
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="min-h-0">
          <CardHeader>
            <CardTitle className="text-lg">{t.historyTitle}</CardTitle>
            <CardDescription>{t.historyDescription}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {tasks.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t.empty}</p>
            ) : (
              tasks.map((task, index) => (
                <button
                  key={task.taskId}
                  type="button"
                  onClick={() => setSelectedTaskId(task.taskId)}
                  className={`w-full rounded-lg border border-border/60 px-3 py-2 text-left transition ${
                    task.taskId === selectedTask?.taskId
                      ? "bg-muted/30"
                      : "bg-muted/10 hover:bg-muted/20"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {boardT.history.runNumberTemplate.replace(
                          "{id}",
                          String(index + 1),
                        )}
                      </p>
                      <p className="mt-1 text-muted-foreground text-xs">
                        {boardT.viewer.runCreated}:{" "}
                        {formatRelativeTime(task.queuedAt)}
                      </p>
                    </div>
                    <StatusBadge status={task.status}>
                      {task.status === "queued"
                        ? boardT.status.queued
                        : task.status === "processing"
                          ? boardT.status.processing
                          : task.status === "failed"
                            ? boardT.status.failed
                            : boardT.status.completed}
                    </StatusBadge>
                  </div>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="flex min-h-0 flex-col">
          <CardHeader className="space-y-2">
            <CardTitle className="text-lg">{t.reportTitle}</CardTitle>
            <CardDescription>{t.reportDescription}</CardDescription>
            {selectedTask ? (
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={selectedTask.status}>
                  {selectedTask.status === "queued"
                    ? boardT.status.queued
                    : selectedTask.status === "processing"
                      ? boardT.status.processing
                      : selectedTask.status === "failed"
                        ? boardT.status.failed
                        : boardT.status.completed}
                </StatusBadge>
                {selectedTask.agent ? (
                  <Badge variant="outline">{selectedTask.agent}</Badge>
                ) : null}
                {selectedTask.reportMarkdown ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleCopyReport}
                    >
                      <CopyIcon className="mr-2 size-4" aria-hidden />
                      {boardT.actions.copy}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handlePrintReport}
                    >
                      <PrinterIcon className="mr-2 size-4" aria-hidden />
                      {boardT.actions.print}
                    </Button>
                  </>
                ) : null}
              </div>
            ) : null}
          </CardHeader>
          <CardContent className="min-h-0 flex-1">
            {selectedTask ? (
              selectedTask.reportMarkdown ? (
                <ScrollArea className="h-full">
                  <Markdown className="[&>*]:overflow-wrap-anywhere text-sm">
                    {selectedTask.reportMarkdown}
                  </Markdown>
                </ScrollArea>
              ) : (
                <div className="space-y-2 text-muted-foreground text-sm">
                  <p>{boardT.viewer.emptyReportHint}</p>
                  {selectedTask.lastError ? (
                    <p className="text-destructive text-xs">
                      {selectedTask.lastError}
                    </p>
                  ) : null}
                </div>
              )
            ) : (
              <p className="text-muted-foreground text-sm">{t.empty}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function SourceRow({
  label,
  source,
  statusCopy,
  formatRelativeTime,
}: {
  label: string;
  source: TumorBoardSources[keyof TumorBoardSources];
  statusCopy: ReturnType<
    typeof useTranslations
  >["dashboard"]["molecularTumorBoard"]["requirements"];
  formatRelativeTime: (value: string) => string;
}) {
  const hasSource = Boolean(source);

  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-border/60 bg-muted/10 p-3">
      <div className="min-w-0">
        <p className="font-medium text-sm">{label}</p>
        <p className="mt-1 truncate text-muted-foreground text-xs">
          {source?.title ?? statusCopy.missing}
        </p>
        {source?.updatedAt ? (
          <p className="mt-1 text-muted-foreground text-xs">
            {statusCopy.updatedLabel}: {formatRelativeTime(source.updatedAt)}
          </p>
        ) : null}
      </div>
      <Badge variant={hasSource ? "default" : "secondary"} className="shrink-0">
        {hasSource ? statusCopy.found : statusCopy.missing}
      </Badge>
    </div>
  );
}
