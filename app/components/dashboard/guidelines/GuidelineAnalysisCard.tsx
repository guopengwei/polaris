import { AlertCircleIcon, CopyIcon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import type { useFetcher } from "react-router";
import { toast } from "sonner";
import { PaymentRequiredPrompt } from "~/components/billing";
import {
  formatGuidelineReportMarkdown,
  isGuidelineJobPending,
} from "~/components/dashboard/guidelines/guideline-report-utils";
import { useRelativeTimeLabel } from "~/components/dashboard/guidelines/use-relative-time-label";
import { DiagnosisTab } from "~/components/guideline/DiagnosisTab";
import { DoctorQuestionsTab } from "~/components/guideline/DoctorQuestionsTab";
import { ExecutiveSummaryTab } from "~/components/guideline/ExecutiveSummaryTab";
import { HolisticCareTab } from "~/components/guideline/HolisticCareTab";
import { ToxicityTab } from "~/components/guideline/ToxicityTab";
import { TreatmentStrategyTab } from "~/components/guideline/TreatmentStrategyTab";
import { AiDataQualityCard } from "~/components/patient/ai-data-quality-card";
import { GuidelineAnalysisProgressCard } from "~/components/patient/guideline/GuidelineAnalysisProgressCard";
import { GuidelinePatientOverview } from "~/components/patient/guideline/GuidelinePatientOverview";
import {
  type ReportViewMode,
  ReportViewModeToggle,
} from "~/components/patient/report-view-mode-toggle";
import { PrintMedicalDisclaimer } from "~/components/reports/PrintMedicalDisclaimer";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
import { ReportMedicalNotice } from "~/components/reports/ReportMedicalNotice";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { useAuthUser } from "~/hooks/use-auth-user";
import { buildAnalysisReportMarkdown } from "~/lib/analysis-report/distribution";
import { analysisReportManifestV2Schema } from "~/lib/analysis-report/manifest";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import type {
  NccnGuidelineSummary,
  NccnGuidelineView,
} from "~/lib/guidelines/nccn-data.server";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTranslations } from "~/lib/i18n/context";
import type {
  GuidelineAnalysisView,
  GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import type { GuidelinesActionData } from "~/lib/services/guidelines-page.server";
import { cn, formatDate } from "~/lib/utils";

export function GuidelineAnalysisCard({
  analysis,
  analysisFetcher,
  jobs,
  patientName,
  snapshotHash,
  latestSnapshotDataHash,
  analysisSnapshotDataHash,
  documentCount,
  uiLanguage,
  onSubmitAnalysis,
  optimisticAnalysisPending,
  guidelineSummary,
  guidelineReference,
  presentation = "standalone",
}: {
  analysis: GuidelineAnalysisView;
  analysisFetcher: ReturnType<typeof useFetcher<GuidelinesActionData>>;
  jobs: GuidelineJobView[];
  patientName: string | null;
  snapshotHash: string | null;
  latestSnapshotDataHash: string | null;
  analysisSnapshotDataHash: string | null;
  documentCount: number | null;
  uiLanguage: string;
  onSubmitAnalysis: () => void;
  optimisticAnalysisPending: boolean;
  guidelineSummary: NccnGuidelineSummary | null;
  guidelineReference: NccnGuidelineView | null;
  presentation?: "standalone" | "clinical-section";
}) {
  const dictionary = useTranslations();
  const t = dictionary.dashboard.guidelines;
  const reportCopy = dictionary.common.reports;
  const reportPdfActions = dictionary.common.reportPdfActions;
  const analysisCopy = t.analysis;
  const formatRelative = useRelativeTimeLabel(t.common.unknown);
  const printDateLabel = analysis.generatedAt
    ? formatDate(analysis.generatedAt, "yyyy-MM-dd")
    : "";
  const [detailsTab, setDetailsTab] = useState("overview");
  const [reportViewMode, setReportViewMode] =
    useState<ReportViewMode>("simple");
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const clinicalDetailsRef = useRef<HTMLDivElement | null>(null);
  const isClinicalSection = presentation === "clinical-section";
  const patientOverviewCopy = analysisCopy.patientOverview;
  const { user } = useAuthUser();
  const guidelineLabel = guidelineSummary?.title ?? analysis.guidelineId;
  const guidelineMetaLabel = guidelineSummary?.metaLabel ?? null;
  const analysisJob = useMemo(
    () =>
      jobs.find((job) => {
        if (job.type !== "analysis") return false;
        if (job.guidelineId !== analysis.guidelineId) return false;
        if (snapshotHash && job.contextHash !== snapshotHash) return false;
        return (job.language ?? "en") === uiLanguage;
      }) ??
      jobs.find((job) => {
        if (job.type !== "analysis") return false;
        if (job.guidelineId !== analysis.guidelineId) return false;
        if (snapshotHash && job.contextHash !== snapshotHash) return false;
        return true;
      }) ??
      null,
    [analysis.guidelineId, jobs, snapshotHash, uiLanguage],
  );
  const pendingAnalysisJob = isGuidelineJobPending(analysisJob);
  const failedAnalysisJob = analysisJob?.status === "failed";
  const isSubmittingAnalysis =
    analysisFetcher.state !== "idle" ||
    pendingAnalysisJob ||
    optimisticAnalysisPending;
  const hasNewerData =
    latestSnapshotDataHash && analysisSnapshotDataHash
      ? latestSnapshotDataHash !== analysisSnapshotDataHash
      : Boolean(
          snapshotHash &&
            analysis.contextHash &&
            snapshotHash !== analysis.contextHash,
        );

  // Check if we have comprehensive report
  const hasComprehensiveReport =
    analysis.comprehensiveReport?.diagnosis &&
    analysis.comprehensiveReport.executiveSummary;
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

  useReportPdfPolling({
    reportType: "guideline",
    reportId: analysis.id,
    reportStatus: analysis.status,
    pdfKey: analysis.pdfKey,
  });
  const analysisPaymentData = useMemo(() => {
    const payload = analysisFetcher.data;
    if (
      payload?.success === false &&
      payload.intent === "run-analysis" &&
      payload.error === "payment_required" &&
      "creditBalance" in payload &&
      "freeTrialRemaining" in payload &&
      (payload.guidelineId
        ? payload.guidelineId === analysis.guidelineId
        : true)
    ) {
      return payload;
    }
    return null;
  }, [analysis.guidelineId, analysisFetcher.data]);

  const handleCopyReport = async () => {
    if (!analysis.comprehensiveReport) return;
    const clinicalDetail = formatGuidelineReportMarkdown({
      report: analysis.comprehensiveReport,
      guidelineId: analysis.guidelineId,
      guidelineSummary,
      guidelineReference,
      patientName,
      generatedAt: analysis.generatedAt,
      referenceId: analysis.id,
      language: analysis.language,
      reportTitle: t.printHeader.title,
      reportCopy,
      assessmentCopy: t.components.executiveSummary.assessment,
      markdownCopy: t.markdown,
    });
    const parsedManifest = analysisReportManifestV2Schema.safeParse(
      analysis.reportManifest,
    );
    const markdown =
      parsedManifest.success && parsedManifest.data.engine === "guideline"
        ? buildAnalysisReportMarkdown({
            manifest: parsedManifest.data,
            labels: dictionary.common.analysisReportWorkspace,
            clinicalDetail,
          })
        : clinicalDetail;
    try {
      await navigator.clipboard.writeText(markdown);
      toast.success(analysisCopy.toasts.copied);
    } catch {
      toast.error(analysisCopy.toasts.copyFailed);
    }
  };

  const handlePrintReport = () => {
    if (typeof window === "undefined") return;
    // This report is rendered in-page; toggling `is-print-report` hides
    // `#app-main-content` and can produce a blank PDF.
    window.setTimeout(() => window.print(), 0);
  };

  const openClinicalDetails = (tab?: string) => {
    if (tab) {
      setDetailsTab(tab);
    }

    setReportViewMode("clinical");

    if (typeof window === "undefined") return;
    window.setTimeout(() => {
      clinicalDetailsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 0);
  };

  const handleReportViewModeChange = (mode: ReportViewMode) => {
    if (mode === "clinical") {
      openClinicalDetails();
      return;
    }

    setReportViewMode("simple");
    if (typeof window === "undefined") return;
    window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 0);
  };

  return (
    <div className="print-report-root min-w-0 space-y-6 print:p-8 print:pt-0">
      {failedAnalysisJob && (
        <div className="print:hidden">
          <Alert variant="destructive">
            <AlertCircleIcon className="h-4 w-4" />
            <AlertTitle>{t.progress.stages.failed.title}</AlertTitle>
            <AlertDescription>{t.progress.errors.generic}</AlertDescription>
          </Alert>
        </div>
      )}
      {pendingAnalysisJob && analysisJob && (
        <div className="print:hidden">
          <GuidelineAnalysisProgressCard
            job={analysisJob}
            guidelineId={analysis.guidelineId}
          />
        </div>
      )}
      {analysisPaymentData && (
        <div className="print:hidden">
          <PaymentRequiredPrompt
            reason={
              analysisPaymentData.freeTrialRemaining > 0
                ? "insufficient_credits"
                : "free_trial_expired"
            }
            freeTrialRemaining={analysisPaymentData.freeTrialRemaining}
            creditBalance={analysisPaymentData.creditBalance}
            serviceName={t.pageTitle}
          />
        </div>
      )}

      <div className="hidden print:mb-8 print:block">
        <PrintReportHeader
          title={t.printHeader.title}
          subtitle={t.printHeader.subtitle}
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
            {
              label: reportCopy.fields.guideline,
              value: guidelineMetaLabel
                ? `${guidelineLabel} • ${guidelineMetaLabel}`
                : guidelineLabel,
            },
            {
              label: reportCopy.fields.language,
              value: analysis.language,
            },
          ]}
        />
      </div>

      <Card className="report-surface print:border-none print:shadow-none">
        <CardHeader className="print:hidden">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle>{analysisCopy.reportTitle}</CardTitle>
              <CardDescription>
                {(() => {
                  const time = formatRelative(analysis.generatedAt);
                  const template = analysisCopy.reportDescriptionTemplate;
                  const guidelineDescriptor = guidelineMetaLabel
                    ? `${guidelineLabel} • ${guidelineMetaLabel}`
                    : guidelineLabel;
                  return template
                    .replace("{guideline}", guidelineDescriptor)
                    .replace("{time}", time);
                })()}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <analysisFetcher.Form method="post" onSubmit={onSubmitAnalysis}>
                <input type="hidden" name="intent" value="run-analysis" />
                <input
                  type="hidden"
                  name="guidelineId"
                  value={analysis.guidelineId}
                />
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
              {hasComprehensiveReport && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyReport}
                    title={analysisCopy.actions.copyFullReport}
                    aria-label={analysisCopy.actions.copyFullReport}
                  >
                    <CopyIcon className="size-4" />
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
        </CardHeader>

        {hasComprehensiveReport && analysis.comprehensiveReport ? (
          <CardContent>
            <div className="print:hidden">
              <div className={cn("space-y-6", !isClinicalSection && "pt-4")}>
                {!isClinicalSection ? (
                  <ReportViewModeToggle
                    value={reportViewMode}
                    onChange={handleReportViewModeChange}
                  />
                ) : null}

                <AiDataQualityCard
                  updatedAt={analysis.generatedAt}
                  documentCount={documentCount}
                  missingInfoCount={
                    analysis.comprehensiveReport.diagnosis.criticalDataGaps
                      .length
                  }
                  hasNewerData={hasNewerData}
                />

                {!isClinicalSection ? (
                  <GuidelinePatientOverview
                    report={analysis.comprehensiveReport}
                    onShowClinicalDetails={() => openClinicalDetails()}
                    onViewAllQuestions={() => openClinicalDetails("questions")}
                    guidelineReference={guidelineReference}
                  />
                ) : null}

                {isClinicalSection || reportViewMode === "clinical" ? (
                  <div
                    ref={clinicalDetailsRef}
                    className={cn(
                      "space-y-3",
                      !isClinicalSection &&
                        "rounded-lg border border-border/60 bg-muted/10 p-4",
                    )}
                  >
                    <div className="space-y-1">
                      <h3 className="font-semibold text-sm">
                        {patientOverviewCopy.clinicalDetailsTitle}
                      </h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        {patientOverviewCopy.clinicalDetailsDescription}
                      </p>
                    </div>

                    <div className="rounded-lg border border-border/60 bg-background">
                      <Tabs
                        value={detailsTab}
                        onValueChange={(value) => setDetailsTab(value)}
                        className="w-full"
                      >
                        <div className="border-b bg-muted/5 px-4 py-3">
                          <div className="rounded-lg bg-muted p-1">
                            <TabsList className="scrollbar-hide scroll-momentum flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto bg-transparent p-0 md:h-auto md:flex-wrap md:overflow-visible">
                              <TabsTrigger
                                value="overview"
                                className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                                title={analysisCopy.tabs.overview}
                              >
                                {analysisCopy.tabs.overview}
                              </TabsTrigger>
                              <TabsTrigger
                                value="diagnosis"
                                className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                                title={analysisCopy.tabs.diagnosis}
                              >
                                {analysisCopy.tabs.diagnosis}
                              </TabsTrigger>
                              <TabsTrigger
                                value="treatment"
                                className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                                title={analysisCopy.tabs.treatment}
                              >
                                {analysisCopy.tabs.treatment}
                              </TabsTrigger>
                              <TabsTrigger
                                value="toxicity"
                                className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                                title={analysisCopy.tabs.toxicity}
                              >
                                {analysisCopy.tabs.toxicity}
                              </TabsTrigger>
                              <TabsTrigger
                                value="holistic"
                                className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                                title={analysisCopy.tabs.holistic}
                              >
                                {analysisCopy.tabs.holistic}
                              </TabsTrigger>
                              <TabsTrigger
                                value="questions"
                                className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                                title={analysisCopy.tabs.questions}
                              >
                                {analysisCopy.tabs.questions}
                              </TabsTrigger>
                            </TabsList>
                          </div>
                        </div>

                        <TabsContent value="overview">
                          <ExecutiveSummaryTab
                            report={analysis.comprehensiveReport}
                            showReportContainsCard={false}
                            guidelineReference={guidelineReference}
                          />
                        </TabsContent>

                        <TabsContent value="diagnosis">
                          <DiagnosisTab
                            diagnosis={analysis.comprehensiveReport.diagnosis}
                          />
                        </TabsContent>

                        <TabsContent value="treatment">
                          <TreatmentStrategyTab
                            strategy={
                              analysis.comprehensiveReport.treatmentStrategy
                            }
                          />
                        </TabsContent>

                        <TabsContent value="toxicity">
                          <ToxicityTab
                            toxicity={
                              analysis.comprehensiveReport.toxicityManagement
                            }
                          />
                        </TabsContent>

                        <TabsContent value="holistic">
                          <HolisticCareTab
                            holistic={analysis.comprehensiveReport.holisticCare}
                          />
                        </TabsContent>

                        <TabsContent value="questions">
                          <DoctorQuestionsTab
                            questions={
                              analysis.comprehensiveReport.questionsForDoctor
                            }
                            guidelineReference={guidelineReference}
                          />
                        </TabsContent>
                      </Tabs>
                    </div>
                  </div>
                ) : null}

                {!isClinicalSection ? <ReportMedicalNotice /> : null}
              </div>
            </div>

            <div className="hidden space-y-10 print:block">
              <section className="space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {analysisCopy.tabs.overview}
                </h2>
                <ExecutiveSummaryTab
                  report={analysis.comprehensiveReport}
                  showReportContainsCard={false}
                  guidelineReference={guidelineReference}
                />
              </section>

              <section className="print-break-before-page space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {analysisCopy.tabs.diagnosis}
                </h2>
                <DiagnosisTab
                  diagnosis={analysis.comprehensiveReport.diagnosis}
                />
              </section>

              <section className="print-break-before-page space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {analysisCopy.tabs.treatment}
                </h2>
                <TreatmentStrategyTab
                  strategy={analysis.comprehensiveReport.treatmentStrategy}
                />
              </section>

              <section className="print-break-before-page space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {analysisCopy.tabs.toxicity}
                </h2>
                <ToxicityTab
                  toxicity={analysis.comprehensiveReport.toxicityManagement}
                />
              </section>

              <section className="print-break-before-page space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {analysisCopy.tabs.holistic}
                </h2>
                <HolisticCareTab
                  holistic={analysis.comprehensiveReport.holisticCare}
                />
              </section>

              <section className="print-break-before-page space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {analysisCopy.tabs.questions}
                </h2>
                <DoctorQuestionsTab
                  questions={analysis.comprehensiveReport.questionsForDoctor}
                  guidelineReference={guidelineReference}
                />
              </section>
            </div>
          </CardContent>
        ) : (
          <CardContent>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center dark:border-amber-900 dark:bg-amber-950">
              <p className="font-semibold text-sm">
                {analysisCopy.legacyBannerTitle}
              </p>
              <p className="mt-2 text-muted-foreground text-sm">
                {analysisCopy.legacyBannerDescription}
              </p>
              <analysisFetcher.Form
                method="post"
                className="mt-4"
                onSubmit={onSubmitAnalysis}
              >
                <input type="hidden" name="intent" value="run-analysis" />
                <input
                  type="hidden"
                  name="guidelineId"
                  value={analysis.guidelineId}
                />
                <input type="hidden" name="force" value="1" />
                <Button type="submit" disabled={isSubmittingAnalysis}>
                  {analysisCopy.legacyBannerUpgradeButton}
                </Button>
              </analysisFetcher.Form>
            </div>
            <ReportMedicalNotice className="mt-6" />
          </CardContent>
        )}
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

      <PrintMedicalDisclaimer className="print:mt-12" />
    </div>
  );
}
