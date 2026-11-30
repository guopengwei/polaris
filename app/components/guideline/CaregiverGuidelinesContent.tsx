import {
  AlertTriangleIcon,
  BookOpenCheckIcon,
  CalendarCheckIcon,
  HeartHandshakeIcon,
  ListChecksIcon,
  MessageCircleQuestionIcon,
  SparklesIcon,
  StethoscopeIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { DiagnosisTab } from "~/components/guideline/DiagnosisTab";
import { TreatmentStrategyTab } from "~/components/guideline/TreatmentStrategyTab";
import { PriorityBadge, UrgencyBadge } from "~/components/guideline/utils";
import { DeferredGuidelineAnalysisProgressCard as GuidelineAnalysisProgressCard } from "~/components/patient/guideline/deferred-guideline-analysis-progress-card";
import { WorkspaceViewToggle } from "~/components/patient/workspace/workspace-view-toggle";
import { DeferredAnalysisReportWorkspace as VersionedAnalysisReportWorkspace } from "~/components/reports/deferred-analysis-report-workspace";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "~/components/ui/responsive-dialog";
import { useAuthUser } from "~/hooks/use-auth-user";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { consumeFetcherDataOnce } from "~/lib/fetcher/consume-fetcher-data-once";
import type { GuidelineAnalysisPayload } from "~/lib/guideline/contract";
import type {
  NccnGuidelineSummary,
  NccnGuidelineView,
} from "~/lib/guidelines/nccn-data.server";
import { usePollingSignatureRevalidation } from "~/lib/hooks/use-polling-signature-revalidation";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import { useTranslations } from "~/lib/i18n/context";
import type { LanguageCode } from "~/lib/i18n/types";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import type {
  GuidelineAnalysisView,
  GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import type { SupportAiReportTranslationResponse } from "~/routes/api/support.translate-ai-report";

type GuidelineRecommendation = {
  guidelineId: string;
  rationale: string;
  confidence: number;
};

type CaregiverGuidelinesActionData =
  | {
      success: true;
      intent: "get-suggestions";
      recommendations: GuidelineRecommendation[];
      jobId?: string;
      queued?: boolean;
      cached?: boolean;
    }
  | {
      success: true;
      intent: "select-guideline";
      guidelineId: string;
    }
  | {
      success: true;
      intent: "run-analysis";
      guidelineId: string;
      jobId?: string;
      queued?: boolean;
      cached?: boolean;
    }
  | {
      success: false;
      intent?: string;
      guidelineId?: string;
      error: string;
      creditBalance?: number;
      freeTrialRemaining?: number;
    };

type CaregiverGuidelinesFetcher = ReturnType<
  typeof useFetcher<CaregiverGuidelinesActionData>
>;

type CaregiverGuidelinesContentProps = {
  patientId: string;
  patientAiLanguage: LanguageCode;
  supportAiLanguage: LanguageCode;
  selectedGuidelineId: string | null;
  guidelineSelectionState?:
    | "selected"
    | "pending"
    | "review_required"
    | "unavailable";
  selectedGuidelineReference: NccnGuidelineView | null;
  currentAnalysis: GuidelineAnalysisView | null;
  jobs: GuidelineJobView[];
  canManage: boolean;
  guidelineSummaries: NccnGuidelineSummary[];
  analysisReportV2Enabled?: boolean;
};

export function CaregiverGuidelinesContent({
  patientId,
  patientAiLanguage,
  supportAiLanguage,
  selectedGuidelineId,
  guidelineSelectionState = "unavailable",
  selectedGuidelineReference,
  currentAnalysis,
  jobs,
  canManage,
  guidelineSummaries,
  analysisReportV2Enabled = false,
}: CaregiverGuidelinesContentProps) {
  const [showGuidelineSelector, setShowGuidelineSelector] = useState(false);
  const fetcher = useFetcher<CaregiverGuidelinesActionData>({
    key: `support-guidelines-${patientId}`,
  });
  const revalidator = useRevalidator();
  const translations = useTranslations();
  const t = translations.supportWorkspace.guidelines;
  const selectionToasts = translations.dashboard.guidelines.selection.toasts;
  const guidelineLookup = useMemo(
    () =>
      new Map(guidelineSummaries.map((guideline) => [guideline.id, guideline])),
    [guidelineSummaries],
  );

  const lastDataRef = useRef({ current: fetcher.data, scope: patientId });
  const pendingJobs = useMemo(
    () => jobs.filter((job) => isGuidelineJobPending(job)),
    [jobs],
  );
  const handlePollingSignature = usePollingSignatureRevalidation({
    isActive: pendingJobs.length > 0,
    revalidate: revalidator.revalidate,
  });
  const guidelineJobsPollUrl = `/api/poll/guideline-jobs?patientId=${encodeURIComponent(
    patientId,
  )}&audience=all`;

  useEffect(() => {
    const completed = consumeFetcherDataOnce(
      fetcher.state,
      fetcher.data,
      lastDataRef.current,
      patientId,
    );
    if (!completed) return;
    if (completed.success && completed.intent === "select-guideline") {
      const guidelineLabel =
        guidelineLookup.get(completed.guidelineId)?.title ??
        completed.guidelineId;
      toast.success(
        selectionToasts.guidelineSelectedTemplate.replace(
          "{guideline}",
          guidelineLabel,
        ),
      );
      revalidator.revalidate();
      setShowGuidelineSelector(false);
    } else if (completed.success && completed.intent === "get-suggestions") {
      revalidator.revalidate();
    } else if (completed.success && completed.intent === "run-analysis") {
      toast.success(t.toasts.analysisStarted);
      revalidator.revalidate();
    } else if (!completed.success) {
      toast.error(completed.error || translations.errors.operationFailed);
    }
  }, [
    fetcher.data,
    fetcher.state,
    revalidator,
    guidelineLookup,
    patientId,
    selectionToasts.guidelineSelectedTemplate,
    t.toasts.analysisStarted,
    translations.errors.operationFailed,
  ]);

  useTargetedPolling<{ signature: string }, (typeof pendingJobs)[number]>({
    url: pendingJobs.length > 0 ? guidelineJobsPollUrl : null,
    isEnabled: pendingJobs.length > 0,
    pendingItems: pendingJobs,
    onData: (payload) => {
      handlePollingSignature(payload?.signature);
    },
  });

  if (!selectedGuidelineId) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">
          {translations.attention.automaticGuideline}
        </p>
        {canManage && (
          <Button
            disabled={
              fetcher.state !== "idle" || guidelineSelectionState === "pending"
            }
            onClick={() => {
              if (guidelineSelectionState === "review_required")
                setShowGuidelineSelector(true);
              else
                fetcher.submit(
                  { intent: "get-suggestions" },
                  { method: "post" },
                );
            }}
          >
            {guidelineSelectionState === "review_required"
              ? t.emptyState.selectGuidelineButton
              : guidelineSelectionState === "pending" ||
                  fetcher.state !== "idle"
                ? translations.dashboard.guidelines.selection
                    .getSuggestionsLoading
                : translations.dashboard.guidelines.selection.getSuggestions}
          </Button>
        )}
        <GuidelineSelectorDialog
          open={showGuidelineSelector}
          onOpenChange={setShowGuidelineSelector}
          canManage={canManage}
          guidelineSummaries={guidelineSummaries}
        />
      </div>
    );
  }

  const selectedAnalysisJob = jobs.find(
    (job) => job.type === "analysis" && job.guidelineId === selectedGuidelineId,
  );
  const activeJob = isGuidelineJobPending(selectedAnalysisJob)
    ? selectedAnalysisJob
    : null;

  if (activeJob) {
    return (
      <GuidelineAnalysisProgressCard
        job={activeJob}
        guidelineId={selectedGuidelineId}
      />
    );
  }

  const failedJob =
    selectedAnalysisJob?.status === "failed" ? selectedAnalysisJob : null;

  if (
    failedJob ||
    (!selectedAnalysisJob && currentAnalysis?.status === "failed")
  ) {
    return (
      <div className="space-y-4">
        {failedJob ? (
          <GuidelineAnalysisProgressCard
            job={failedJob}
            guidelineId={selectedGuidelineId}
          />
        ) : (
          <GuidelineAnalysisProgressCard
            job={null}
            status="failed"
            guidelineId={selectedGuidelineId}
          />
        )}
        <fetcher.Form method="post">
          <input type="hidden" name="intent" value="run-analysis" />
          <input type="hidden" name="guidelineId" value={selectedGuidelineId} />
          <input type="hidden" name="force" value="1" />
          <Button type="submit" disabled={fetcher.state !== "idle"}>
            {translations.dashboard.guidelines.analysis.rerunButton}
          </Button>
        </fetcher.Form>
      </div>
    );
  }

  if (!currentAnalysis) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">{t.emptyState.noAnalysisYet}</p>
        {canManage && (
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="run-analysis" />
            <input
              type="hidden"
              name="guidelineId"
              value={selectedGuidelineId}
            />
            <Button type="submit" disabled={fetcher.state !== "idle"}>
              <SparklesIcon className="mr-2 size-4" />
              {t.emptyState.runAnalysisButton}
            </Button>
          </fetcher.Form>
        )}
      </div>
    );
  }

  return (
    <CaregiverGuidelineAnalysisView
      patientId={patientId}
      patientAiLanguage={patientAiLanguage}
      supportAiLanguage={supportAiLanguage}
      analysisFetcher={fetcher}
      analysis={currentAnalysis}
      guidelineReference={selectedGuidelineReference}
      analysisReportV2Enabled={analysisReportV2Enabled}
    />
  );
}

function CaregiverGuidelineAnalysisView({
  patientId,
  patientAiLanguage,
  supportAiLanguage,
  analysisFetcher,
  analysis,
  guidelineReference,
  analysisReportV2Enabled,
}: {
  patientId: string;
  patientAiLanguage: LanguageCode;
  supportAiLanguage: LanguageCode;
  analysisFetcher: CaregiverGuidelinesFetcher;
  analysis: GuidelineAnalysisView;
  guidelineReference: NccnGuidelineView | null;
  analysisReportV2Enabled: boolean;
}) {
  const [displayLanguageMode, setDisplayLanguageMode] = useState<
    "patient" | "my"
  >("patient");
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const translationFetcher = useFetcher<SupportAiReportTranslationResponse>();
  const [translatedByRunId, setTranslatedByRunId] = useState<
    Record<string, GuidelineAnalysisPayload>
  >({});
  const { user } = useAuthUser();
  const { common, dashboard, supportWorkspace } = useTranslations();
  const reportPdfActions = common.reportPdfActions;
  const t = supportWorkspace.guidelines;
  const analysisCopy = dashboard.guidelines.analysis;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const baseReport = analysis.comprehensiveReport;
  const pdfState = resolveReportPdfState({
    reportStatus: analysis.status,
    pdfKey: analysis.pdfKey,
  });
  const isPdfReady = pdfState === "ready";
  const isPdfFailed = pdfState === "failed";
  const isPdfGenerating = pdfState === "generating";
  const reportDownloadHref = buildReportPdfDownloadPath(
    "guideline",
    analysis.id,
  );
  const reportEmailEndpoint = buildReportPdfEmailPath("guideline", analysis.id);

  const canTranslateForDisplay = patientAiLanguage !== supportAiLanguage;
  const translatedReport = translatedByRunId[analysis.id];
  const shouldUseTranslated =
    displayLanguageMode === "my" && canTranslateForDisplay;
  const showLanguageToggle = Boolean(baseReport) && canTranslateForDisplay;
  const isSubmittingAnalysis = analysisFetcher.state !== "idle";
  const generatedAtLabel = t.generatedTemplate.replace(
    "{time}",
    formatGeneratedRelativeLabel(
      analysis.generatedAt,
      t.unknownTime,
      formatRelativeTime,
    ),
  );

  useReportPdfPolling({
    reportType: "guideline",
    reportId: analysis.id,
    reportStatus: analysis.status,
    pdfKey: analysis.pdfKey,
  });

  useEffect(() => {
    const payload = translationFetcher.data;
    if (!payload) return;

    if (!payload.ok) {
      toast.error(t.languageToggle.errors.translationFailed);
      setDisplayLanguageMode("patient");
      return;
    }

    if (payload.artifactType !== "guideline_analysis") {
      return;
    }

    setTranslatedByRunId((prev) => ({
      ...prev,
      [payload.artifactId]: payload.translated as GuidelineAnalysisPayload,
    }));
  }, [translationFetcher.data, t.languageToggle.errors.translationFailed]);

  useEffect(() => {
    if (!baseReport) return;
    if (!shouldUseTranslated) return;
    if (translatedReport) return;
    if (translationFetcher.state !== "idle") return;

    translationFetcher.submit(
      JSON.stringify({
        patientId,
        artifactType: "guideline_analysis",
        artifactId: analysis.id,
      }),
      {
        method: "POST",
        action: "/api/support/translate-ai-report",
        encType: "application/json",
      },
    );
  }, [
    analysis.id,
    patientId,
    shouldUseTranslated,
    translatedReport,
    translationFetcher,
    baseReport,
  ]);

  const handlePrintReport = () => {
    if (typeof window === "undefined") return;
    window.setTimeout(() => window.print(), 0);
  };

  const actions = (
    <div className="flex flex-wrap items-center justify-end gap-3 print:hidden">
      {showLanguageToggle ? (
        <>
          {translationFetcher.state !== "idle" && shouldUseTranslated ? (
            <span className="text-muted-foreground text-xs">
              {t.languageToggle.translating}
            </span>
          ) : null}
          <WorkspaceViewToggle
            value={displayLanguageMode}
            onChange={(mode) =>
              setDisplayLanguageMode(mode as "patient" | "my")
            }
            legend={t.languageToggle.legend}
            modes={[
              {
                id: "patient",
                label: t.languageToggle.modes.patient,
              },
              {
                id: "my",
                label: t.languageToggle.modes.my,
              },
            ]}
          />
        </>
      ) : null}
      <analysisFetcher.Form method="post">
        <input type="hidden" name="intent" value="run-analysis" />
        <input type="hidden" name="guidelineId" value={analysis.guidelineId} />
        <input type="hidden" name="force" value="1" />
        <Button
          type="submit"
          variant="outline"
          size="sm"
          disabled={isSubmittingAnalysis}
        >
          {analysisCopy.rerunButton}
        </Button>
      </analysisFetcher.Form>
      {baseReport ? (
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
      ) : null}
    </div>
  );
  const header = (
    <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
      <div className="space-y-1">
        <h3 className="font-semibold text-lg leading-tight">
          {t.caregiverReport.summaryTitle}
        </h3>
        <p className="text-muted-foreground text-sm">{generatedAtLabel}</p>
      </div>
      {actions}
    </div>
  );

  if (!baseReport) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        <div className="text-muted-foreground">{t.noReport}</div>
      </div>
    );
  }

  const report = shouldUseTranslated
    ? (translatedReport ?? baseReport)
    : baseReport;

  const reportContent =
    shouldUseTranslated && !translatedReport ? (
      <div className="text-muted-foreground text-sm">
        {t.languageToggle.translating}
      </div>
    ) : (
      <>
        {shouldUseTranslated && translatedReport ? (
          <p className="rounded-md border bg-muted/50 px-3 py-2 text-muted-foreground text-sm">
            {t.languageToggle.automatedNotice}
          </p>
        ) : null}
        <CaregiverGuidelineReport report={report} />
      </>
    );

  const legacyViewer = (
    <div className="flex flex-col gap-4">
      {header}
      {reportContent}
    </div>
  );

  return (
    <>
      <VersionedAnalysisReportWorkspace
        headingLevel="h2"
        enabled={analysisReportV2Enabled}
        artifact={{
          id: analysis.id,
          engine: "guideline",
          promptVersion: analysis.promptVersion,
          schemaVersion: analysis.schemaVersion,
          reportManifest: analysis.reportManifest,
        }}
        legacyViewer={legacyViewer}
        title={t.caregiverReport.summaryTitle}
        conditionContext={guidelineReference?.title ?? null}
        defaultView="clinical"
        actions={actions}
        productSections={[
          {
            id: "clinical-report",
            title: t.caregiverReport.summaryTitle,
            content: reportContent,
            clinicalOnly: true,
            showTitle: false,
          },
        ]}
      />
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
    </>
  );
}

export function CaregiverGuidelineReport({
  report,
}: {
  report: GuidelineAnalysisPayload;
}) {
  const urgentGaps = report.diagnosis.criticalDataGaps.filter(
    (gap) => gap.urgency === "immediate" || gap.urgency === "high",
  );
  const watchlist = report.toxicityManagement.sideEffectMatrix;
  const timeline = [...report.treatmentStrategy.visualTimeline].sort(
    (left, right) => left.sequence - right.sequence,
  );
  const prepActions = report.toxicityManagement.prehabilitationPlan;
  const questions = report.questionsForDoctor;
  const nutrition = report.holisticCare.nutritionalStrategy;
  const psychosocial = report.holisticCare.psychosocial;
  const translations = useTranslations();
  const t = translations.supportWorkspace.guidelines.caregiverReport;
  const assessmentT =
    translations.dashboard.guidelines.components.executiveSummary.assessment;

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-primary/20 bg-primary/5 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <HeartHandshakeIcon className="size-4 text-primary" />
              {t.summaryTitle}
            </div>
            <Markdown className="w-full max-w-none text-sm leading-relaxed">
              {report.executiveSummary}
            </Markdown>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {report.complianceScore !== null && (
              <Badge variant="secondary">
                {t.readinessTemplate.replace(
                  "{score}",
                  String(report.complianceScore),
                )}
              </Badge>
            )}
            <AssessmentBadge
              assessment={report.overallAssessment}
              labels={assessmentT}
            />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-border/70 bg-background p-4">
        <div>
          <div className="flex items-center gap-2 font-semibold text-base">
            <BookOpenCheckIcon className="size-4 text-primary" />
            {t.tumorGuidelineTitle}
          </div>
          <p className="mt-1 text-muted-foreground text-sm">
            {t.tumorGuidelineDescription}
          </p>
        </div>
        <DiagnosisTab diagnosis={report.diagnosis} />
        <TreatmentStrategyTab strategy={report.treatmentStrategy} />
      </section>

      {urgentGaps.length > 0 ? (
        <Card className="border-amber-200 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangleIcon className="size-4 text-amber-700 dark:text-amber-300" />
              {t.clarifyTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {urgentGaps.map((gap) => (
              <div
                key={`${gap.missingTest}-${gap.urgency}`}
                className="rounded-md border border-amber-200/80 bg-background/70 p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-sm">{gap.missingTest}</p>
                  <UrgencyBadge urgency={gap.urgency} />
                </div>
                <Markdown className="mt-2 text-muted-foreground text-sm">
                  {gap.rationale}
                </Markdown>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <StethoscopeIcon className="size-4 text-primary" />
              {t.watchlistTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {watchlist.length > 0 ? (
              watchlist.map((item) => (
                <div
                  key={item.drug}
                  className="rounded-md border border-border/60 p-3"
                >
                  <p className="font-medium text-sm">{item.drug}</p>
                  <CaregiverBulletGroup label={t.watchNow} items={item.acute} />
                  <CaregiverBulletGroup
                    label={t.trackOverTime}
                    items={item.cumulative}
                  />
                  <CaregiverBulletGroup
                    label={t.longerTermConcern}
                    items={item.longTerm}
                  />
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-sm">
                {t.watchlistEmpty}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarCheckIcon className="size-4 text-primary" />
              {t.careCadenceTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {timeline.length > 0 ? (
              timeline.map((phase) => (
                <div
                  key={`${phase.sequence}-${phase.phase}`}
                  className="flex gap-3"
                >
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-link text-xs">
                    {phase.sequence}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium text-sm">{phase.phase}</p>
                    <p className="text-muted-foreground text-xs">
                      {phase.estimatedDuration}
                    </p>
                    <Markdown className="text-sm leading-relaxed">
                      {phase.description}
                    </Markdown>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-sm">{t.cadenceEmpty}</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ListChecksIcon className="size-4 text-primary" />
            {t.coordinationTitle}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          {prepActions.length > 0 ? (
            prepActions.map((action) => (
              <div
                key={`${action.action}-${action.timing}`}
                className="rounded-md border border-border/60 p-3"
              >
                <p className="font-medium text-sm">{action.action}</p>
                <Markdown className="mt-2 text-muted-foreground text-sm">
                  {action.rationale}
                </Markdown>
                <CaregiverBulletGroup label={t.tasks} items={[action.timing]} />
              </div>
            ))
          ) : (
            <p className="text-muted-foreground text-sm">
              {t.coordinationEmpty}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageCircleQuestionIcon className="size-4 text-primary" />
              {t.questionsTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {questions.map((question) => (
              <div
                key={question.question}
                className="rounded-md border border-border/60 p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-sm">{question.question}</p>
                  <PriorityBadge priority={question.priority} />
                </div>
                <Markdown className="mt-2 text-muted-foreground text-sm">
                  {question.context}
                </Markdown>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <HeartHandshakeIcon className="size-4 text-primary" />
              {t.supportTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="font-medium text-sm">{t.nutritionTitle}</p>
              <Markdown className="mt-2 text-muted-foreground text-sm">
                {nutrition.dietaryApproach}
              </Markdown>
              <CaregiverBulletGroup
                label={t.supportActions}
                items={nutrition.specificRecommendations}
              />
            </div>
            <div>
              <p className="font-medium text-sm">{t.stressTitle}</p>
              <Markdown className="mt-2 text-muted-foreground text-sm">
                {psychosocial.caregiverGuidance}
              </Markdown>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function CaregiverBulletGroup({
  label,
  items,
}: {
  label: string;
  items: string[];
}) {
  if (items.length === 0) return null;

  return (
    <div className="mt-3 space-y-1">
      <p className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
        {label}
      </p>
      <ul className="space-y-1 text-sm">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/70" />
            <Markdown className="min-w-0 text-sm leading-relaxed">
              {item}
            </Markdown>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AssessmentBadge({
  assessment,
  labels,
}: {
  assessment: GuidelineAnalysisPayload["overallAssessment"];
  labels: {
    compliant: string;
    partiallyCompliant: string;
    needsOptimization: string;
    criticalGaps: string;
  };
}) {
  if (assessment === "insufficient_evidence" || assessment === "not_assessed") {
    return null;
  }
  const variant = assessment === "critical_gaps" ? "destructive" : "outline";
  const label =
    assessment === "compliant"
      ? labels.compliant
      : assessment === "partially_compliant"
        ? labels.partiallyCompliant
        : assessment === "needs_optimization"
          ? labels.needsOptimization
          : labels.criticalGaps;
  return <Badge variant={variant}>{label}</Badge>;
}

function isGuidelineJobPending(job: GuidelineJobView | null | undefined) {
  return isActiveOrPendingLlmJobStatus(job?.status);
}

function formatGeneratedRelativeLabel(
  value: string | null | undefined,
  fallback: string,
  formatRelativeTime: (value: string) => string,
) {
  if (!value) {
    return fallback;
  }
  const formatted = formatRelativeTime(value);
  return formatted === value ? fallback : formatted;
}

function GuidelineSelectorDialog({
  open,
  onOpenChange,
  canManage,
  guidelineSummaries,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canManage: boolean;
  guidelineSummaries: NccnGuidelineSummary[];
}) {
  const fetcher = useFetcher<CaregiverGuidelinesActionData>();
  const t = useTranslations().supportWorkspace.guidelines;

  const handleSelect = (guidelineId: string) => {
    if (!canManage) return;
    const formData = new FormData();
    formData.append("intent", "select-guideline");
    formData.append("guidelineId", guidelineId);
    fetcher.submit(formData, { method: "post" });
  };

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {t.selectorDialog.title}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t.selectorDialog.description}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <div className="max-h-96 space-y-2 overflow-y-auto">
          {guidelineSummaries.map((guideline) => (
            <Button
              key={guideline.id}
              variant="outline"
              className="w-full justify-start text-left"
              onClick={() => handleSelect(guideline.id)}
              disabled={!canManage || fetcher.state !== "idle"}
            >
              <span className="flex flex-col">
                <span>{guideline.title}</span>
                {guideline.metaLabel ? (
                  <span className="text-muted-foreground text-xs">
                    {guideline.metaLabel}
                  </span>
                ) : null}
              </span>
            </Button>
          ))}
        </div>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
