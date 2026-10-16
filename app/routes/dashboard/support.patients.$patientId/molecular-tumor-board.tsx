import { getRuntimeEnv } from "@workers/shared/bindings";
import { CopyIcon, MicroscopeIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  data,
  Link,
  useFetcher,
  useLoaderData,
  useParams,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { PageHeader } from "~/components/layout/page-header";
import { MtbGenerationCard } from "~/components/patient/molecular-tumor-board/MtbGenerationCard";
import { MtbStructuredReport } from "~/components/patient/molecular-tumor-board/structured/MtbStructuredReport";
import { DeferredAnalysisReportWorkspace as VersionedAnalysisReportWorkspace } from "~/components/reports/deferred-analysis-report-workspace";
import { PrintMedicalDisclaimer } from "~/components/reports/PrintMedicalDisclaimer";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
import { ReportMedicalNotice } from "~/components/reports/ReportMedicalNotice";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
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
import { useAuthUser } from "~/hooks/use-auth-user";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { redactAiModelNames } from "~/lib/ai/display";
import { buildAnalysisReportMarkdown } from "~/lib/analysis-report/distribution";
import { analysisReportManifestV2Schema } from "~/lib/analysis-report/manifest";
import { renderMtbResultMarkdown } from "~/lib/analysis-report/mtb-result-markdown";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import { MOLECULAR_TUMOR_BOARD_CREDITS } from "~/lib/constants/credits";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import { managedPatientRoutes, supportPatientRoutes } from "~/lib/routes";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import {
  getTumorBoardSources,
  listMolecularTumorBoardTasks,
  type MolecularTumorBoardTaskSummary,
  refreshMolecularTumorBoardTask,
  startMolecularTumorBoardTask,
  type TumorBoardSources,
} from "~/lib/services/molecular-tumor-board.server";
import { resolveTumorBoardStartSources } from "~/lib/services/molecular-tumor-board-source-resolution.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";
import { formatDate } from "~/lib/utils";

type LoaderData = {
  sources: TumorBoardSources;
  tasks: MolecularTumorBoardTaskSummary[];
  canManage: boolean;
  analysisReportV2Enabled: boolean;
  structuredViewerEnabled: boolean;
  trialMatchingHref: string;
};

type ActionResult =
  | { success: true; taskId: string; status: string; cached?: boolean }
  | {
      success: false;
      error: string;
      creditBalance?: number;
      freeTrialRemaining?: number;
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
  let runtimeEnv: Env | undefined;
  try {
    runtimeEnv = getRuntimeEnv();
  } catch {
    runtimeEnv = undefined;
  }

  const [sources, tasks] = await Promise.all([
    getTumorBoardSources(patientId),
    listMolecularTumorBoardTasks(patientId),
    logWorkspaceView({
      actorId: context.user.id,
      patientId,
      tab: "molecular-tumor-board",
    }),
  ]);

  return data<LoaderData>({
    sources,
    tasks,
    canManage: context.canManage,
    structuredViewerEnabled:
      (runtimeEnv as Record<string, unknown> | undefined)
        ?.MTB_STRUCTURED_VIEWER_V1 === "true",
    trialMatchingHref: supportPatientRoutes.trials(patientId),
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      runtimeEnv ?? {},
      "molecular_tumor_board",
    ),
  });
}

export async function action({ request, params }: ActionFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId)
    return data({ success: false, error: "patient_required" }, { status: 400 });
  const formData = await request.formData();
  const intent = formData.get("intent");
  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "molecular-tumor-board",
    requireManage: intent === "start",
  });
  const env = getRuntimeEnv();
  try {
    if (intent === "start") {
      const sources = await resolveTumorBoardStartSources(patientId, formData);
      if (!sources.pathologyReport || !sources.genomicsReport) {
        return data<ActionResult>(
          { success: false, error: "missing_sources" },
          { status: 400 },
        );
      }
      const language = await resolveEffectiveAiLanguageResolution({
        request,
        user: context.user,
      });
      const result = await startMolecularTumorBoardTask(env, {
        patientId,
        billingUserId: context.user.id,
        userRole: context.user.role,
        sources,
        language: language.language,
      });
      return data<ActionResult>({ success: true, ...result });
    }
    if (intent === "refresh") {
      const taskId = String(formData.get("taskId") ?? "").trim();
      if (!taskId)
        return data<ActionResult>(
          { success: false, error: "task_id_required" },
          { status: 400 },
        );
      const result = await refreshMolecularTumorBoardTask(env, {
        patientId,
        taskId,
      });
      return data<ActionResult>({
        success: true,
        taskId,
        status: result.status,
      });
    }
    return data<ActionResult>(
      { success: false, error: "unknown_intent" },
      { status: 400 },
    );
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

export default function SupportPatientMolecularTumorBoardRoute() {
  const {
    sources,
    tasks,
    canManage,
    analysisReportV2Enabled,
    structuredViewerEnabled,
    trialMatchingHref,
  } = useLoaderData<typeof loader>();
  const { user } = useAuthUser();
  const params = useParams();
  const patientId = params.patientId ?? null;
  const proxyPatientId = params.proxyPatientId ?? null;
  const documentsPath = proxyPatientId
    ? managedPatientRoutes.documents(proxyPatientId)
    : patientId
      ? supportPatientRoutes.documents(patientId)
      : null;
  const translations = useTranslations();
  const t = translations.supportWorkspace.molecularTumorBoard;
  const boardT = translations.dashboard.molecularTumorBoard;
  const reportCopy = translations.common.reports;
  const reportPdfActions = translations.common.reportPdfActions;
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const startFetcher = useFetcher<ActionResult>();
  const revalidator = useRevalidator();
  const previousState = useRef(startFetcher.state);

  useEffect(() => {
    if (previousState.current !== "idle" && startFetcher.state === "idle") {
      revalidator.revalidate();
    }
    previousState.current = startFetcher.state;
  }, [revalidator, startFetcher.state]);

  const selectedTask = tasks[0] ?? null;
  const parsedManifest = analysisReportManifestV2Schema.safeParse(
    selectedTask?.reportManifest,
  );
  const currentManifest =
    selectedTask?.compatibility === "current" &&
    parsedManifest.success &&
    parsedManifest.data.engine === "molecular_tumor_board"
      ? parsedManifest.data
      : null;
  const reportActionsAllowed = Boolean(
    selectedTask?.compatibility !== "unsupported" &&
      (!analysisReportV2Enabled || currentManifest),
  );
  const embedCurrentReport =
    analysisReportV2Enabled && Boolean(currentManifest);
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
  const selectedTaskStatusLabel = selectedTask
    ? selectedTask.status === "queued"
      ? boardT.status.queued
      : selectedTask.status === "processing"
        ? boardT.status.processing
        : selectedTask.status === "failed"
          ? boardT.status.failed
          : boardT.status.completed
    : null;
  const reportGeneratedAt =
    selectedTask?.completedAt ?? selectedTask?.updatedAt;
  const printDateLabel = reportGeneratedAt
    ? formatDate(reportGeneratedAt, "yyyy-MM-dd")
    : "";

  const handleCopyReport = useCallback(async () => {
    if (!selectedTask?.reportMarkdown) return;
    try {
      await navigator.clipboard.writeText(
        selectedTask.structuredResult
          ? renderMtbResultMarkdown(
              selectedTask.structuredResult,
              boardT.result,
            )
          : currentManifest
            ? buildAnalysisReportMarkdown({
                manifest: currentManifest,
                labels: translations.common.analysisReportWorkspace,
                clinicalDetail: selectedTask.reportMarkdown,
              })
            : selectedTask.reportMarkdown,
      );
      toast.success(boardT.toasts.copied);
    } catch {
      toast.error(boardT.toasts.failed);
    }
  }, [
    boardT.toasts.copied,
    boardT.toasts.failed,
    currentManifest,
    boardT.result,
    selectedTask?.structuredResult,
    selectedTask?.reportMarkdown,
    translations.common.analysisReportWorkspace,
  ]);

  const handlePrintReport = useCallback(() => {
    if (typeof window === "undefined") return;
    window.setTimeout(() => window.print(), 0);
  }, []);

  const renderReportBody = (includeMedicalNotice: boolean) =>
    selectedTask ? (
      selectedTask.reportMarkdown ? (
        <>
          <ScrollArea className="h-full print:hidden">
            <Markdown className="report-rich-text [&>*]:overflow-wrap-anywhere text-sm">
              {selectedTask.reportMarkdown}
            </Markdown>
          </ScrollArea>
          {includeMedicalNotice ? (
            <ReportMedicalNotice className="mt-6" />
          ) : null}
          <div className="hidden space-y-6 print:block print:p-8 print:pt-6">
            <Markdown className="report-rich-text [&>*]:overflow-wrap-anywhere text-sm">
              {selectedTask.reportMarkdown}
            </Markdown>
            <PrintMedicalDisclaimer className="print:mt-8" />
          </div>
        </>
      ) : (
        <div className="space-y-2 text-muted-foreground text-sm">
          <p>{boardT.viewer.emptyReportHint}</p>
          {selectedTask.lastError ? (
            <p className="text-destructive text-xs">
              {redactAiModelNames(selectedTask.lastError)}
            </p>
          ) : null}
        </div>
      )
    ) : (
      <p className="text-muted-foreground text-sm">{t.empty}</p>
    );
  const reportBody = renderReportBody(true);
  const embeddedReportBody = renderReportBody(false);

  return (
    <div className="space-y-6">
      {!canManage && (
        <Alert className="print:hidden">
          <AlertTitle>{t.viewOnlyTitle}</AlertTitle>
          <AlertDescription>{t.viewOnlyDescription}</AlertDescription>
        </Alert>
      )}

      <PageHeader
        className="print:hidden"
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

      {canManage && documentsPath ? (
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
          openDocumentsHref={documentsPath}
          openDocumentsLabel={boardT.actions.openDocuments}
          recheckSourcesLabel={boardT.actions.recheckSources}
          requirementsMet={Boolean(
            sources.pathologyReport && sources.genomicsReport,
          )}
          isRevalidating={revalidator.state !== "idle"}
          generateLabel={boardT.actions.generate}
          onStart={() =>
            startFetcher.submit({ intent: "start" }, { method: "post" })
          }
          isStarting={startFetcher.state !== "idle"}
          startDisabled={
            startFetcher.state !== "idle" ||
            !sources.pathologyReport ||
            !sources.genomicsReport
          }
          creditCostLabel={`${MOLECULAR_TUMOR_BOARD_CREDITS}`}
          paymentData={
            startFetcher.data?.success === false &&
            startFetcher.data.error === "payment_required"
              ? {
                  creditBalance: startFetcher.data.creditBalance ?? 0,
                  freeTrialRemaining: startFetcher.data.freeTrialRemaining ?? 0,
                }
              : null
          }
          serviceName={boardT.title}
          creditsRequired={MOLECULAR_TUMOR_BOARD_CREDITS}
          onRecheckSources={() => revalidator.revalidate()}
        />
      ) : null}

      <Card className="print:hidden">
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
          {documentsPath ? (
            <Button asChild size="sm" variant="secondary">
              <Link to={documentsPath}>
                {translations.supportWorkspace.layout.tabs.documents}
              </Link>
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card className="print-report-root report-surface flex min-h-0 flex-col print:border-none print:shadow-none">
        {selectedTask?.reportMarkdown ? (
          <div className="hidden print:block print:p-8 print:pb-0">
            <PrintReportHeader
              title={t.reportTitle}
              subtitle={t.reportDescription}
              tagline={reportCopy.tagline}
              rows={[
                {
                  label: reportCopy.fields.patient,
                  value: reportCopy.anonymousPatient,
                },
                {
                  label: reportCopy.fields.generated,
                  value: printDateLabel,
                },
                ...(selectedTaskStatusLabel
                  ? [
                      {
                        label: reportCopy.fields.status,
                        value: selectedTaskStatusLabel,
                      },
                    ]
                  : []),
              ]}
            />
          </div>
        ) : null}
        <CardHeader className="space-y-2 print:hidden">
          <CardTitle asChild className="text-lg">
            <h2>{t.reportTitle}</h2>
          </CardTitle>
          <CardDescription>{t.reportDescription}</CardDescription>
          {selectedTask ? (
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selectedTask.status}>
                {selectedTaskStatusLabel}
              </StatusBadge>
              {selectedTask.reportMarkdown && reportActionsAllowed ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleCopyReport}
                  >
                    <CopyIcon className="me-2 size-4" aria-hidden />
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
              ) : null}
            </div>
          ) : null}
        </CardHeader>
        <CardContent
          className={
            embedCurrentReport ? "min-h-0 flex-1 p-0" : "min-h-0 flex-1"
          }
        >
          {selectedTask &&
          structuredViewerEnabled &&
          selectedTask.structuredResult &&
          reportActionsAllowed ? (
            <>
              <MtbStructuredReport
                result={selectedTask.structuredResult}
                audience="support"
                trialMatchingHref={trialMatchingHref}
              />
              <details className="m-4 rounded border p-3 print:hidden">
                <summary className="min-h-11 cursor-pointer">
                  {boardT.result.markdown.raw}
                </summary>
                {reportBody}
              </details>
            </>
          ) : selectedTask ? (
            <VersionedAnalysisReportWorkspace
              headingLevel="h2"
              enabled={analysisReportV2Enabled}
              artifact={{
                id: selectedTask.taskId,
                engine: "molecular_tumor_board",
                promptVersion: selectedTask.promptVersion,
                schemaVersion: selectedTask.schemaVersion,
                reportManifest: selectedTask.reportManifest,
              }}
              legacyViewer={reportBody}
              title={t.reportTitle}
              defaultView="clinical"
              embeddedInReportCard={embedCurrentReport}
              productSections={[
                {
                  id: "tumor-board-report",
                  title: t.reportTitle,
                  content: embeddedReportBody,
                  clinicalOnly: true,
                  showTitle: false,
                },
              ]}
            />
          ) : (
            reportBody
          )}
        </CardContent>
      </Card>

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
            reportNotFound: reportPdfActions.emailDialog.errors.reportNotFound,
            pdfGenerating: reportPdfActions.emailDialog.errors.pdfGenerating,
            pdfUnavailable: reportPdfActions.emailDialog.errors.pdfUnavailable,
            queueUnavailable:
              reportPdfActions.emailDialog.errors.queueUnavailable,
            generic: reportPdfActions.emailDialog.errors.generic,
          },
        }}
      />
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
