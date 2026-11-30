import { AlertCircleIcon, BookOpenCheckIcon, SparklesIcon } from "lucide-react";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  useFetcher,
  useLoaderData,
  useParams,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { PaymentRequiredPrompt } from "~/components/billing";
import {
  extractRecommendationResults,
  isGuidelineJobPending,
} from "~/components/dashboard/guidelines/guideline-report-utils";
import { useRelativeTimeLabel } from "~/components/dashboard/guidelines/use-relative-time-label";
import { DashboardFeatureHero } from "~/components/layout/dashboard-feature-hero";
import { DeferredGuidelineAnalysisProgressCard as GuidelineAnalysisProgressCard } from "~/components/patient/guideline/deferred-guideline-analysis-progress-card";
import { PageFeedback } from "~/components/patient/page-feedback";
import { DeferredAnalysisReportWorkspace as VersionedAnalysisReportWorkspace } from "~/components/reports/deferred-analysis-report-workspace";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "~/components/ui/responsive-dialog";
import { Skeleton } from "~/components/ui/skeleton";
import { consumeFetcherDataOnce } from "~/lib/fetcher/consume-fetcher-data-once";
import { usePollingSignatureRevalidation } from "~/lib/hooks/use-polling-signature-revalidation";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import {
  type GuidelinesActionData,
  type GuidelinesRouteLoaderContext,
  handleGuidelinesPageAction,
  loadGuidelinesPage,
} from "~/lib/services/guidelines-page.server";

const GUIDELINES_ROUTE = "/dashboard/guidelines" as const;
const GuidelineAnalysisCard = lazy(() =>
  import("~/components/dashboard/guidelines/GuidelineAnalysisCard").then(
    (module) => ({ default: module.GuidelineAnalysisCard }),
  ),
);

export const meta: MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.dashboard?.guidelines?.pageTitle);

export const handle = {
  breadcrumb: (t: (key: string) => string) => [
    { label: t("dashboard.guidelines.breadcrumb"), to: GUIDELINES_ROUTE },
  ],
};

export async function loader(args: LoaderFunctionArgs) {
  return loadGuidelinesPage(args);
}

export async function action(
  args: ActionFunctionArgs & { context: GuidelinesRouteLoaderContext },
) {
  return handleGuidelinesPageAction(args);
}

export default function GuidelinesPage() {
  const { proxyPatientId } = useParams();
  const guidelineJobsPollUrl = proxyPatientId
    ? `/api/poll/guideline-jobs?patientId=${encodeURIComponent(proxyPatientId)}`
    : "/api/poll/guideline-jobs";
  const loaderData = useLoaderData<typeof loader>();
  const {
    hasLanguageMismatchData,
    snapshotHash,
    latestSnapshotDataHash,
    latestSnapshotDocumentCount,
    analysisSnapshotDocumentCount,
    analysisSnapshotDataHash,
    selectedGuidelineId,
    guidelineSelectionState,
    currentAnalysis,
    allAnalyses,
    jobs,
    guidelineSummaries,
    patient,
    analysisReportV2Enabled,
  } = loaderData;
  const { language: uiLanguage } = useI18n();
  const translations = useTranslations();
  const t = translations.dashboard.guidelines;
  const selection = t.selection;
  const formatRelative = useRelativeTimeLabel(t.common.unknown);
  const suggestionsFetcher = useFetcher<GuidelinesActionData>();
  const selectionFetcher = useFetcher<GuidelinesActionData>();
  const analysisFetcher = useFetcher<GuidelinesActionData>();
  const revalidator = useRevalidator();
  const jobAcksRef = useRef<Set<string>>(new Set());
  const suggestionsPaywallToastAckRef = useRef(false);
  const lastSelectionDataRef = useRef<GuidelinesActionData | undefined>(
    selectionFetcher.data,
  );
  const notifyJobQueued = useCallback(
    (jobId?: string | null) => {
      if (!jobId) return;
      if (jobAcksRef.current.has(jobId)) return;
      jobAcksRef.current.add(jobId);
      revalidator.revalidate();
    },
    [revalidator],
  );

  const [showSuggestionsDialog, setShowSuggestionsDialog] = useState(false);
  const [showAllGuidelines, setShowAllGuidelines] = useState(false);
  const [optimisticSuggestionsPending, setOptimisticSuggestionsPending] =
    useState(false);
  const [optimisticAnalysisPending, setOptimisticAnalysisPending] =
    useState(false);

  const completedAnalysis =
    currentAnalysis?.status === "completed" ? currentAnalysis : null;
  const guidelineLookup = useMemo(
    () =>
      new Map(guidelineSummaries.map((guideline) => [guideline.id, guideline])),
    [guidelineSummaries],
  );
  const guidelineIds = useMemo(
    () => guidelineSummaries.map((guideline) => guideline.id),
    [guidelineSummaries],
  );
  const selectedGuidelineSummary = selectedGuidelineId
    ? (guidelineLookup.get(selectedGuidelineId) ?? null)
    : null;
  const completedGuidelineSummary = completedAnalysis
    ? (guidelineLookup.get(completedAnalysis.guidelineId) ?? null)
    : null;

  const analysisPaymentData = useMemo(() => {
    const payload = analysisFetcher.data;
    if (
      payload?.success === false &&
      payload.intent === "run-analysis" &&
      payload.error === "payment_required" &&
      "creditBalance" in payload &&
      "freeTrialRemaining" in payload &&
      (payload.guidelineId ? payload.guidelineId === selectedGuidelineId : true)
    ) {
      return payload;
    }
    return null;
  }, [analysisFetcher.data, selectedGuidelineId]);
  const analysisPaymentRequired = Boolean(analysisPaymentData);
  const pendingJobs = useMemo(
    () => jobs.filter((job) => isGuidelineJobPending(job)),
    [jobs],
  );
  const handlePollingSignature = usePollingSignatureRevalidation({
    isActive: pendingJobs.length > 0,
    revalidate: revalidator.revalidate,
  });
  const selectedAnalysisJob = useMemo(
    () =>
      selectedGuidelineId
        ? (jobs.find((job) => {
            if (job.type !== "analysis") return false;
            if (job.guidelineId !== selectedGuidelineId) return false;
            if (snapshotHash && job.contextHash !== snapshotHash) return false;
            return (job.language ?? "en") === uiLanguage;
          }) ??
          jobs.find((job) => {
            if (job.type !== "analysis") return false;
            if (job.guidelineId !== selectedGuidelineId) return false;
            if (snapshotHash && job.contextHash !== snapshotHash) return false;
            return true;
          }) ??
          null)
        : null,
    [jobs, selectedGuidelineId, snapshotHash, uiLanguage],
  );
  const pendingSelectedAnalysisJob = isGuidelineJobPending(selectedAnalysisJob);
  const latestRecommendationJob = useMemo(
    () =>
      jobs.find((job) => {
        if (job.type !== "recommendation") return false;
        if (snapshotHash && job.contextHash !== snapshotHash) return false;
        return (job.language ?? "en") === uiLanguage;
      }) ??
      jobs.find((job) => {
        if (job.type !== "recommendation") return false;
        if (snapshotHash && job.contextHash !== snapshotHash) return false;
        return true;
      }) ??
      null,
    [jobs, snapshotHash, uiLanguage],
  );
  const pendingRecommendationJob = isGuidelineJobPending(
    latestRecommendationJob,
  );

  const suggestionsPaymentData = useMemo(() => {
    const payload = suggestionsFetcher.data;
    if (
      payload?.success === false &&
      payload.intent === "get-suggestions" &&
      payload.error === "payment_required" &&
      "creditBalance" in payload &&
      "freeTrialRemaining" in payload
    ) {
      return payload;
    }
    return null;
  }, [suggestionsFetcher.data]);
  const suggestionsPaymentRequired = Boolean(suggestionsPaymentData);

  useEffect(() => {
    if (suggestionsPaymentRequired && !suggestionsPaywallToastAckRef.current) {
      suggestionsPaywallToastAckRef.current = true;
      toast.error(selection.dialog.paymentRequiredToast);
    }
    if (!suggestionsPaymentRequired) {
      suggestionsPaywallToastAckRef.current = false;
    }

    const suggestionsData = suggestionsFetcher.data;
    const analysisData = analysisFetcher.data;
    const jobId =
      (suggestionsData?.success && "jobId" in suggestionsData
        ? suggestionsData.jobId
        : null) ??
      (analysisData?.success && "jobId" in analysisData
        ? analysisData.jobId
        : null) ??
      null;
    if (jobId) {
      notifyJobQueued(jobId);
    }
  }, [
    analysisFetcher.data,
    notifyJobQueued,
    selection.dialog.paymentRequiredToast,
    suggestionsFetcher.data,
    suggestionsPaymentRequired,
  ]);

  const completedAnalysisCard = completedAnalysis ? (
    <GuidelineAnalysisCard
      analysis={completedAnalysis}
      analysisFetcher={analysisFetcher}
      jobs={jobs}
      patientName={patient.name}
      snapshotHash={snapshotHash}
      latestSnapshotDataHash={latestSnapshotDataHash}
      analysisSnapshotDataHash={analysisSnapshotDataHash}
      documentCount={
        analysisSnapshotDocumentCount ?? latestSnapshotDocumentCount
      }
      uiLanguage={uiLanguage}
      onSubmitAnalysis={() => setOptimisticAnalysisPending(true)}
      optimisticAnalysisPending={optimisticAnalysisPending}
      guidelineSummary={completedGuidelineSummary}
    />
  ) : null;

  const completedClinicalAnalysisCard = completedAnalysis ? (
    <GuidelineAnalysisCard
      analysis={completedAnalysis}
      analysisFetcher={analysisFetcher}
      jobs={jobs}
      patientName={patient.name}
      snapshotHash={snapshotHash}
      latestSnapshotDataHash={latestSnapshotDataHash}
      analysisSnapshotDataHash={analysisSnapshotDataHash}
      documentCount={
        analysisSnapshotDocumentCount ?? latestSnapshotDocumentCount
      }
      uiLanguage={uiLanguage}
      onSubmitAnalysis={() => setOptimisticAnalysisPending(true)}
      optimisticAnalysisPending={optimisticAnalysisPending}
      guidelineSummary={completedGuidelineSummary}
      presentation="clinical-section"
    />
  ) : null;

  useEffect(() => {
    const selectionData = consumeFetcherDataOnce(
      selectionFetcher.state,
      selectionFetcher.data,
      lastSelectionDataRef,
    );
    if (!selectionData) {
      return;
    }

    if (
      selectionData.success === true &&
      selectionData.intent === "select-guideline"
    ) {
      const template = selection.toasts.guidelineSelectedTemplate;
      const selectedGuideline =
        guidelineLookup.get(selectionData.guidelineId)?.title ??
        selectionData.guidelineId;
      toast.success(template.replace("{guideline}", selectedGuideline));
      revalidator.revalidate();
      return;
    }

    if (
      selectionData.success === false &&
      selectionData.intent === "select-guideline"
    ) {
      toast.error(selection.dialog.genericError);
    }
  }, [
    revalidator,
    guidelineLookup,
    selection.dialog.genericError,
    selection.toasts.guidelineSelectedTemplate,
    selectionFetcher.data,
    selectionFetcher.state,
  ]);

  useTargetedPolling<{ signature: string }, (typeof pendingJobs)[number]>({
    url: pendingJobs.length > 0 ? guidelineJobsPollUrl : null,
    isEnabled: pendingJobs.length > 0,
    pendingItems: pendingJobs,
    onData: (payload) => {
      handlePollingSignature(payload?.signature);
    },
  });

  const directRecommendations =
    suggestionsFetcher.data?.success === true &&
    suggestionsFetcher.data.intent === "get-suggestions"
      ? suggestionsFetcher.data.recommendations
      : [];
  const jobRecommendations = extractRecommendationResults(
    latestRecommendationJob,
  );
  const recommendations =
    directRecommendations.length > 0
      ? directRecommendations
      : jobRecommendations;

  const suggestionError = (() => {
    if (
      suggestionsFetcher.data?.success === false &&
      suggestionsFetcher.data.intent === "get-suggestions"
    ) {
      const error = suggestionsFetcher.data.error;
      if (error === "snapshot_missing") {
        return selection.dialog.snapshotMissingError;
      }
      if (error === "ai_suggestion_failed") {
        return selection.dialog.genericError;
      }
      return error;
    }
    if (latestRecommendationJob?.status === "failed") {
      return selection.dialog.genericError;
    }
    return null;
  })();

  const analysisError = (() => {
    const payload = analysisFetcher.data;
    if (
      payload?.success === false &&
      payload.intent === "run-analysis" &&
      payload.error !== "payment_required"
    ) {
      if (
        payload.guidelineId &&
        selectedGuidelineId &&
        payload.guidelineId !== selectedGuidelineId
      ) {
        return null;
      }
      if (payload.error === "snapshot_missing") {
        return selection.dialog.snapshotMissingError;
      }
      if (payload.error === "analysis_failed") {
        return selection.dialog.genericError;
      }
      return payload.error;
    }
    return null;
  })();

  const isLoadingSuggestions =
    suggestionsFetcher.state !== "idle" || optimisticSuggestionsPending;
  const isSelectingGuideline = selectionFetcher.state !== "idle";
  const isRunningAnalysis =
    analysisFetcher.state !== "idle" ||
    pendingSelectedAnalysisJob ||
    optimisticAnalysisPending;
  const shouldShowLanguageMismatchNotice =
    hasLanguageMismatchData && allAnalyses.length === 0 && jobs.length === 0;

  const handleGetSuggestions = () => {
    setOptimisticSuggestionsPending(true);
    suggestionsFetcher.submit(
      { intent: "get-suggestions" },
      { method: "post" },
    );
    setShowSuggestionsDialog(true);
  };

  const handleSelectGuideline = (guidelineId: string) => {
    selectionFetcher.submit(
      { intent: "select-guideline", guidelineId },
      { method: "post" },
    );
    setOptimisticAnalysisPending(false);
    setOptimisticSuggestionsPending(false);
    setShowSuggestionsDialog(false);
    setShowAllGuidelines(false);
  };

  useEffect(() => {
    if (!suggestionError) return;
    toast.error(suggestionError);
  }, [suggestionError]);

  useEffect(() => {
    if (!optimisticSuggestionsPending) return;

    const shouldClearPending =
      suggestionsPaymentRequired ||
      !showSuggestionsDialog ||
      pendingRecommendationJob ||
      directRecommendations.length > 0 ||
      jobRecommendations.length > 0 ||
      latestRecommendationJob?.status === "completed" ||
      suggestionError;

    if (shouldClearPending) {
      setOptimisticSuggestionsPending(false);
    }
  }, [
    directRecommendations.length,
    jobRecommendations.length,
    latestRecommendationJob?.status,
    optimisticSuggestionsPending,
    pendingRecommendationJob,
    suggestionsPaymentRequired,
    showSuggestionsDialog,
    suggestionError,
  ]);

  useEffect(() => {
    if (!optimisticAnalysisPending) return;

    const payload = analysisFetcher.data;
    const shouldClearPending =
      (payload?.success === true &&
        payload.intent === "run-analysis" &&
        payload.cached) ||
      pendingSelectedAnalysisJob ||
      payload?.success === false ||
      selectedAnalysisJob?.status === "failed" ||
      currentAnalysis?.status === "failed";

    if (shouldClearPending) {
      setOptimisticAnalysisPending(false);
    }
  }, [
    analysisFetcher.data,
    currentAnalysis?.status,
    optimisticAnalysisPending,
    pendingSelectedAnalysisJob,
    selectedAnalysisJob?.status,
  ]);

  return (
    <div className="min-w-0 space-y-4 md:space-y-8">
      <MobilePageSummary
        summary={t.mobileSummary.text}
        nextStepLabel={t.mobileSummary.nextStep}
        nextStepOnClick={() => {
          if (!selectedGuidelineId) {
            setShowAllGuidelines(true);
          } else if (!completedAnalysis) {
            analysisFetcher.submit(
              { intent: "run-analysis", guidelineId: selectedGuidelineId },
              { method: "post" },
            );
          }
        }}
      />
      <DashboardFeatureHero
        className="print:hidden"
        badgeIcon={<BookOpenCheckIcon className="h-4 w-4" />}
        badgeLabel={t.breadcrumb}
        title={t.pageTitle}
        description={t.pageDescription}
      />

      {shouldShowLanguageMismatchNotice && (
        <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
          <AlertCircleIcon className="h-4 w-4" />
          <AlertTitle>{selection.languageMismatch.title}</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{selection.languageMismatch.description}</p>
            {selectedGuidelineId ? (
              <analysisFetcher.Form method="post">
                <input type="hidden" name="intent" value="run-analysis" />
                <input
                  type="hidden"
                  name="guidelineId"
                  value={selectedGuidelineId}
                />
                <input type="hidden" name="force" value="1" />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={isRunningAnalysis}
                  className="border-amber-300 bg-white text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-transparent dark:text-amber-100 dark:hover:bg-amber-900/40"
                >
                  {selection.languageMismatch.regenerateButton}
                </Button>
              </analysisFetcher.Form>
            ) : (
              <p className="text-sm">{selection.languageMismatch.selectHint}</p>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Step 1: Guideline Selection */}
      {!selectedGuidelineId ? (
        <Card mobilePresentation="card">
          <CardHeader>
            <CardTitle>{selection.step1Title}</CardTitle>
            <CardDescription>
              {translations.attention.automaticGuideline}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3">
              <Button
                onClick={handleGetSuggestions}
                disabled={isLoadingSuggestions || pendingRecommendationJob}
                className="w-full"
                size="lg"
              >
                <SparklesIcon className="me-2 size-4" />
                {isLoadingSuggestions || pendingRecommendationJob
                  ? selection.getSuggestionsLoading
                  : selection.getSuggestions}
              </Button>

              {guidelineSelectionState === "review_required" && (
                <>
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center font-medium text-xs">
                      <span className="bg-background px-2 text-muted-foreground">
                        {selection.dividerLabel}
                      </span>
                    </div>
                  </div>

                  <Button
                    onClick={() => setShowAllGuidelines(true)}
                    variant="outline"
                    className="w-full"
                    size="lg"
                  >
                    <BookOpenCheckIcon className="me-2 size-4" />
                    {(() => {
                      const count = guidelineIds.length;
                      const template = selection.browseAllLabelTemplate;
                      return template.replace("{count}", String(count));
                    })()}
                  </Button>
                </>
              )}
            </div>

            {allAnalyses.length > 0 && (
              <div className="mt-6">
                <p className="mb-3 font-medium text-sm">
                  {selection.previousAnalysesTitle}
                </p>
                <div className="space-y-2">
                  {allAnalyses.slice(0, 3).map((analysis) => (
                    <button
                      key={analysis.id}
                      type="button"
                      onClick={() =>
                        handleSelectGuideline(analysis.guidelineId)
                      }
                      disabled={isSelectingGuideline}
                      className="w-full rounded-lg border p-3 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <p className="font-medium text-sm">
                        {guidelineLookup.get(analysis.guidelineId)?.title ??
                          analysis.guidelineId}
                      </p>
                      {guidelineLookup.get(analysis.guidelineId)?.metaLabel ? (
                        <p className="text-muted-foreground text-xs">
                          {guidelineLookup.get(analysis.guidelineId)?.metaLabel}
                        </p>
                      ) : null}
                      <p className="text-muted-foreground text-xs">
                        {(() => {
                          const time = formatRelative(analysis.generatedAt);
                          const template =
                            selection.previousAnalysesAnalyzedTemplate;
                          return template.replace("{time}", time);
                        })()}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Selected Guideline Display */}
          <Card mobilePresentation="card">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>{selection.selectedGuidelineTitle}</CardTitle>
                  <CardDescription className="mt-2">
                    <span className="block">
                      {selectedGuidelineSummary?.title ?? selectedGuidelineId}
                    </span>
                    {selectedGuidelineSummary?.metaLabel ? (
                      <span className="mt-1 block text-muted-foreground text-xs">
                        {selectedGuidelineSummary.metaLabel}
                      </span>
                    ) : null}
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAllGuidelines(true)}
                >
                  {selection.changeButtonLabel}
                </Button>
              </div>
            </CardHeader>
          </Card>

          {pendingSelectedAnalysisJob &&
            selectedAnalysisJob &&
            !completedAnalysis && (
              <GuidelineAnalysisProgressCard
                job={selectedAnalysisJob}
                guidelineId={selectedGuidelineId}
              />
            )}

          {/* Step 2: Analysis */}
          {completedAnalysis ? (
            <Suspense
              fallback={
                <Card aria-busy="true">
                  <CardHeader>
                    <CardTitle>{selection.analysisReportTitle}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Skeleton className="h-8 w-1/3" />
                    <Skeleton className="h-32 w-full" />
                  </CardContent>
                </Card>
              }
            >
              <VersionedAnalysisReportWorkspace
                enabled={analysisReportV2Enabled}
                artifact={{
                  id: completedAnalysis.id,
                  engine: "guideline",
                  promptVersion: completedAnalysis.promptVersion,
                  schemaVersion: completedAnalysis.schemaVersion,
                  reportManifest: completedAnalysis.reportManifest,
                }}
                legacyViewer={completedAnalysisCard}
                title={selection.analysisReportTitle}
                conditionContext={completedGuidelineSummary?.title ?? null}
                sourcePresentation={{
                  guideline: {
                    title:
                      completedGuidelineSummary?.title ??
                      completedAnalysis.guidelineId,
                    detail: completedGuidelineSummary?.metaLabel ?? null,
                  },
                }}
                defaultView="simple"
                exclusiveClinicalView
                hasNewerPatientData={Boolean(
                  latestSnapshotDataHash &&
                    analysisSnapshotDataHash &&
                    latestSnapshotDataHash !== analysisSnapshotDataHash,
                )}
                productSections={[
                  {
                    id: "clinical-report",
                    title: selection.analysisReportTitle,
                    content: completedClinicalAnalysisCard,
                    clinicalOnly: true,
                    showTitle: false,
                  },
                ]}
              />
            </Suspense>
          ) : (
            <Card mobilePresentation="card">
              <CardHeader>
                <CardTitle>{selection.analysisReportTitle}</CardTitle>
                <CardDescription>
                  {(() => {
                    const template = selection.step2DescriptionTemplate;
                    const label =
                      selectedGuidelineSummary?.title ?? selectedGuidelineId;
                    return template.replace("{guideline}", label);
                  })()}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {(selectedAnalysisJob?.status === "failed" ||
                  currentAnalysis?.status === "failed") && (
                  <Alert variant="destructive">
                    <AlertCircleIcon className="h-4 w-4" />
                    <AlertTitle>{t.progress.stages.failed.title}</AlertTitle>
                    <AlertDescription>
                      {t.progress.errors.generic}
                    </AlertDescription>
                  </Alert>
                )}

                {analysisError && (
                  <Alert variant="destructive">
                    <AlertCircleIcon className="h-4 w-4" />
                    <AlertTitle>{t.progress.stages.failed.title}</AlertTitle>
                    <AlertDescription>{analysisError}</AlertDescription>
                  </Alert>
                )}

                {analysisPaymentRequired && analysisPaymentData && (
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
                )}
                <analysisFetcher.Form
                  method="post"
                  onSubmit={() => setOptimisticAnalysisPending(true)}
                >
                  <input type="hidden" name="intent" value="run-analysis" />
                  <input
                    type="hidden"
                    name="guidelineId"
                    value={selectedGuidelineId}
                  />
                  <Button
                    type="submit"
                    disabled={isRunningAnalysis}
                    size="lg"
                    className="w-full"
                  >
                    {isRunningAnalysis
                      ? selection.runAnalysisLoading
                      : selection.runAnalysis}
                  </Button>
                </analysisFetcher.Form>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* AI Suggestions Dialog */}
      <ResponsiveDialog
        open={showSuggestionsDialog}
        onOpenChange={setShowSuggestionsDialog}
      >
        <ResponsiveDialogContent className="max-h-[80svh] max-w-2xl overflow-y-auto">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>
              {selection.dialog.title}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {selection.dialog.description}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          {suggestionsPaymentRequired && suggestionsPaymentData ? (
            <PaymentRequiredPrompt
              reason={
                suggestionsPaymentData.freeTrialRemaining > 0
                  ? "insufficient_credits"
                  : "free_trial_expired"
              }
              freeTrialRemaining={suggestionsPaymentData.freeTrialRemaining}
              creditBalance={suggestionsPaymentData.creditBalance}
              serviceName={t.pageTitle}
            />
          ) : isLoadingSuggestions || pendingRecommendationJob ? (
            <div className="py-8 text-center">
              <p className="text-muted-foreground">
                {selection.dialog.analyzing}
              </p>
            </div>
          ) : suggestionError ? (
            <div className="py-8 text-center">
              <p className="text-destructive">{suggestionError}</p>
              <p className="text-muted-foreground text-sm">
                {selection.dialog.errorHint}
              </p>
            </div>
          ) : recommendations.length > 0 ? (
            <div className="space-y-3">
              {recommendations.map((rec) => {
                const guidelineSummary = guidelineLookup.get(rec.guidelineId);
                return (
                  <div
                    key={rec.guidelineId}
                    className="flex items-start justify-between gap-4 rounded-lg border p-4"
                  >
                    <div className="flex-1 space-y-1">
                      <p className="font-semibold">
                        {guidelineSummary?.title ?? rec.guidelineId}
                      </p>
                      {guidelineSummary?.metaLabel ? (
                        <p className="text-muted-foreground text-xs">
                          {guidelineSummary.metaLabel}
                        </p>
                      ) : null}
                      <p className="text-muted-foreground text-sm">
                        {rec.rationale}
                      </p>
                      <p className="text-xs">
                        {selection.dialog.confidenceLabel}{" "}
                        <span className="font-medium">
                          {Math.round(rec.confidence * 100)}%
                        </span>
                      </p>
                    </div>
                    <Button
                      onClick={() => handleSelectGuideline(rec.guidelineId)}
                      disabled={isSelectingGuideline}
                    >
                      {selection.dialog.select}
                    </Button>
                  </div>
                );
              })}

              <div className="mt-4 flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowSuggestionsDialog(false)}
                  className="flex-1"
                >
                  {selection.dialog.cancel}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowSuggestionsDialog(false);
                    setShowAllGuidelines(true);
                  }}
                  className="flex-1"
                >
                  {selection.dialog.browseAll}
                </Button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-muted-foreground">
                {pendingRecommendationJob
                  ? selection.dialog.emptyLoading
                  : selection.dialog.emptyNoSuggestions}
              </p>
            </div>
          )}
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      {/* All Guidelines Dialog */}
      <ResponsiveDialog
        open={showAllGuidelines}
        onOpenChange={setShowAllGuidelines}
      >
        <ResponsiveDialogContent className="max-h-[80svh] max-w-2xl overflow-y-auto">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>
              {selection.allGuidelines.title}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {selection.allGuidelines.description}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <div className="space-y-2">
            {guidelineSummaries.map((guideline) => (
              <button
                key={guideline.id}
                type="button"
                onClick={() => handleSelectGuideline(guideline.id)}
                disabled={isSelectingGuideline}
                className="w-full rounded-lg border p-3 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <p className="font-medium">{guideline.title}</p>
                {guideline.metaLabel ? (
                  <p className="mt-1 text-muted-foreground text-xs">
                    {guideline.metaLabel}
                  </p>
                ) : null}
              </button>
            ))}
          </div>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <PageFeedback page="dashboard_guidelines" className="print:hidden" />
    </div>
  );
}
