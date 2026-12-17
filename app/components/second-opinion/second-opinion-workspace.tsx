import { AlertCircleIcon, SparklesIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  useFetcher,
  useRevalidator,
  useSearchParams,
} from "react-router";
import { toast } from "sonner";
import { PurchaseCreditsDialog } from "~/components/billing";
import { DashboardFeatureHero } from "~/components/layout/dashboard-feature-hero";
import { PageFeedback } from "~/components/patient/page-feedback";
import { SecondOpinionProgressCard } from "~/components/patient/second-opinion/SecondOpinionProgressCard";
import { DeferredAnalysisReportWorkspace as VersionedAnalysisReportWorkspace } from "~/components/reports/deferred-analysis-report-workspace";
import { PrintMedicalDisclaimer } from "~/components/reports/PrintMedicalDisclaimer";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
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
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import {
  CREDITS_PER_ANALYSIS,
  getRunsFromCredits,
} from "~/lib/constants/credits";
import { usePollingSignatureRevalidation } from "~/lib/hooks/use-polling-signature-revalidation";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import { useTranslations } from "~/lib/i18n/context";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import type {
  SecondOpinionJobView,
  SecondOpinionReportView,
} from "~/lib/queries/second-opinion.server";
import {
  type SecondOpinionActionData as ActionData,
  formatRelative,
  type getWorkspacePresentation,
  type SecondOpinionWorkspaceData,
  type SnapshotEvidence,
} from "~/lib/second-opinion/workspace";
import { formatDate } from "~/lib/utils";
import { SecondOpinionDisplay } from "./second-opinion-report";

type SecondOpinionActionError = Extract<
  ActionData,
  { success: false }
>["error"];

export function SecondOpinionWorkspace({
  data,
  presentation,
}: {
  data: SecondOpinionWorkspaceData;
  presentation: ReturnType<typeof getWorkspacePresentation>;
}) {
  const {
    canRunAdvancedAnalysis,
    canViewCandid,
    secondOpinionJobsPollUrl,
    explorePath,
    defaultView,
  } = presentation;
  const {
    reports,
    reportHistory,
    jobs,
    patient,
    conditionLabel,
    hasLanguageMismatchData,
    latestSnapshotHash,
    analysisReportV2Enabled,
  } = data;
  const revalidator = useRevalidator();
  const { common, dashboard } = useTranslations();
  const [searchParams] = useSearchParams();
  function reportPageLink(page: number) {
    const params = new URLSearchParams(searchParams);
    if (page === 0) params.delete("reportPage");
    else params.set("reportPage", String(page));
    return `?${params.toString()}`;
  }
  const t = dashboard.secondOpinionPage;
  const latestReport = useMemo(() => {
    const sortedReports = [...reports].sort((a, b) => {
      const aTime = a.generatedAt ? new Date(a.generatedAt).getTime() : 0;
      const bTime = b.generatedAt ? new Date(b.generatedAt).getTime() : 0;
      return bTime - aTime;
    });
    return sortedReports[0] ?? null;
  }, [reports]);
  const displayedReports = useMemo(() => {
    return latestReport ? [latestReport] : [];
  }, [latestReport]);
  const jobAcksRef = useRef<Set<string>>(new Set());
  const notifyJobQueued = useCallback(
    (jobId?: string | null) => {
      if (!jobId) return;
      if (jobAcksRef.current.has(jobId)) return;
      jobAcksRef.current.add(jobId);
      revalidator.revalidate();
    },
    [revalidator],
  );

  const secondOpinionJobs = jobs;

  const pendingJobs = secondOpinionJobs.filter((job) =>
    isSecondOpinionJobPending(job),
  );

  const hasPendingJobs = pendingJobs.length > 0;
  const handlePollingSignature = usePollingSignatureRevalidation({
    isActive: hasPendingJobs,
    revalidate: revalidator.revalidate,
  });

  useTargetedPolling<{ signature: string }, (typeof pendingJobs)[number]>({
    url: hasPendingJobs ? secondOpinionJobsPollUrl : null,
    isEnabled: hasPendingJobs,
    pendingItems: pendingJobs,
    onData: (payload) => {
      handlePollingSignature(payload?.signature);
    },
  });

  return (
    <div className="space-y-4 md:space-y-8">
      {hasLanguageMismatchData &&
        !reportHistory?.latestReport &&
        reports.length === 0 &&
        jobs.length === 0 && (
          <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
            <AlertCircleIcon className="h-4 w-4" />
            <AlertTitle>{t.languageMismatch.title}</AlertTitle>
            <AlertDescription className="space-y-3">
              <p>{t.languageMismatch.description}</p>
              <Button asChild variant="outline" size="sm">
                <Link to={explorePath}>{dashboard.sidebar.items.explore}</Link>
              </Button>
            </AlertDescription>
          </Alert>
        )}
      <SecondOpinionHero
        report={reportHistory ? reportHistory.latestReport : latestReport}
        jobs={secondOpinionJobs}
        conditionLabel={conditionLabel}
        latestSnapshotHash={latestSnapshotHash}
        onJobQueued={notifyJobQueued}
        canRunAdvancedAnalysis={canRunAdvancedAnalysis}
      />

      {hasPendingJobs && (
        <div className="space-y-4">
          {pendingJobs.map((job) => (
            <SecondOpinionProgressCard
              key={job.id}
              job={job}
              guidelineId={job.guidelineId ?? t.progress.unknownGuideline}
            />
          ))}
        </div>
      )}

      {displayedReports.map((report) => (
        <SecondOpinionSection
          key={report.id}
          report={report}
          jobs={secondOpinionJobs}
          patientName={patient.name}
          analysisReportV2Enabled={analysisReportV2Enabled}
          defaultView={defaultView}
          snapshots={data}
          canViewCandid={canViewCandid}
        />
      ))}

      {reportHistory && (reportHistory.page > 0 || reportHistory.hasOlder) ? (
        <nav
          aria-label={common.pagination.ariaLabel}
          className="flex flex-wrap gap-2 print:hidden"
        >
          {reportHistory.page > 0 ? (
            <Button asChild variant="outline">
              <Link to={reportPageLink(reportHistory.page - 1)}>
                {common.pagination.previous}
              </Link>
            </Button>
          ) : null}
          {reportHistory.hasOlder ? (
            <Button asChild variant="outline">
              <Link to={reportPageLink(reportHistory.page + 1)}>
                {common.pagination.next}
              </Link>
            </Button>
          ) : null}
        </nav>
      ) : null}
      <PageFeedback page="dashboard_second_opinion" className="print:hidden" />
    </div>
  );
}

export function SecondOpinionHero({
  report,
  jobs,
  conditionLabel,
  latestSnapshotHash,
  onJobQueued,
  canRunAdvancedAnalysis,
}: {
  report: SecondOpinionReportView | null;
  jobs: SecondOpinionJobView[];
  conditionLabel: string | null;
  latestSnapshotHash: string | null;
  onJobQueued: (jobId?: string | null) => void;
  canRunAdvancedAnalysis: boolean;
}) {
  const t = useTranslations().dashboard.secondOpinionPage;
  const formatRelativeTime = useRelativeTimeFormatter();
  const opinionFetcher = useFetcher<ActionData>();
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const guidelineLabel = t.section.carePlanLabel;
  const latestOpinion = report;
  const conditionForRequest = conditionLabel;
  const targetContextHash = latestSnapshotHash;
  const paymentRequired =
    opinionFetcher.data?.success === false &&
    opinionFetcher.data.error === "payment_required";
  const paymentData =
    paymentRequired &&
    opinionFetcher.data &&
    "creditBalance" in opinionFetcher.data
      ? (opinionFetcher.data as {
          success: false;
          intent: "second-opinion";
          error: "payment_required";
          creditBalance: number;
          freeTrialRemaining: number;
        })
      : null;
  const paymentFreeTrialRunsRemaining = paymentData
    ? getRunsFromCredits(paymentData.freeTrialRemaining)
    : 0;
  const paymentRecordError =
    opinionFetcher.data?.success === false &&
    typeof opinionFetcher.data.error === "string" &&
    opinionFetcher.data.error.toLowerCase().includes("job_payment_records");
  const shouldPromptForPayment = paymentRequired || paymentRecordError;

  const latestRelevantJob = useMemo(() => {
    if (!conditionForRequest) {
      return jobs[0] ?? null;
    }
    if (targetContextHash) {
      const matchByHash = jobs.find(
        (job) =>
          job.guidelineId === conditionForRequest &&
          job.contextHash === targetContextHash,
      );
      if (matchByHash) return matchByHash;
    }
    return jobs.find((job) => job.guidelineId === conditionForRequest) ?? null;
  }, [jobs, targetContextHash, conditionForRequest]);

  const pendingJob =
    latestRelevantJob && isSecondOpinionJobPending(latestRelevantJob)
      ? latestRelevantJob
      : null;
  const failedJob =
    latestRelevantJob?.status === "failed" ? latestRelevantJob : null;

  const lastProcessedJobRef = useRef<string | null>(null);
  const lastHandledInfoRef = useRef<string | null>(null);
  const lastHandledPaymentErrorDataRef = useRef<unknown>(null);

  useEffect(() => {
    const result = opinionFetcher.data;
    if (result?.success && result.intent === "second-opinion") {
      if (result.cached) {
        const alreadyLatestMessage = t.toasts.alreadyLatest;
        if (alreadyLatestMessage !== lastHandledInfoRef.current) {
          toast.info(alreadyLatestMessage);
          lastHandledInfoRef.current = alreadyLatestMessage;
        }
        return;
      }
      if (result.jobId && result.jobId !== lastProcessedJobRef.current) {
        lastProcessedJobRef.current = result.jobId;
        onJobQueued(result.jobId);
        const toastTitle = t.toasts.queuedTitle;
        const template = t.toasts.queuedDescriptionTemplate;
        const description = template.replace("{guideline}", guidelineLabel);
        toast.success(toastTitle, { description });
        lastHandledInfoRef.current = null;
      }
    } else if (result?.success === false && opinionFetcher.state === "idle") {
      if (!shouldPromptForPayment) {
        const errorTitle = t.toasts.errorTitle;
        toast.error(errorTitle, {
          description: resolveActionError(result.error, t),
        });
      }
    }
  }, [
    guidelineLabel,
    onJobQueued,
    opinionFetcher.data,
    opinionFetcher.state,
    shouldPromptForPayment,
    t,
  ]);

  useEffect(() => {
    if (!shouldPromptForPayment) return;
    if (lastHandledPaymentErrorDataRef.current === opinionFetcher.data) return;

    setShowPurchaseDialog(true);
    toast.error(
      paymentRequired ? t.toasts.paymentRequired : t.credits.reserveError,
    );
    lastHandledPaymentErrorDataRef.current = opinionFetcher.data;
  }, [paymentRequired, shouldPromptForPayment, t, opinionFetcher.data]);

  const latestAnalysisTimestamp =
    latestOpinion?.generatedAt ??
    latestRelevantJob?.completedAt ??
    latestRelevantJob?.queuedAt ??
    null;

  return (
    <div className="space-y-4 print:hidden">
      <DashboardFeatureHero
        badgeIcon={<SparklesIcon className="h-4 w-4" />}
        badgeLabel={t.title}
        title={t.title}
        description={t.description}
        mobilePresentation="content"
        pageHeaderClassName="sm:flex-col lg:flex-row"
      />
      <Card hidden={!canRunAdvancedAnalysis}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {latestAnalysisTimestamp
              ? t.section.latestAnalysisTemplate.replace(
                  "{time}",
                  formatRelative(
                    latestAnalysisTimestamp,
                    t.section.unknownTime,
                    formatRelativeTime,
                  ),
                )
              : t.section.latestRecordsTitle}
          </CardTitle>
          <CardDescription className="space-y-1">
            <span className="block">{t.section.latestRecordsSubtitle}</span>
            <span className="block font-medium text-foreground">
              {t.section.currentPlanDescription}
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <opinionFetcher.Form method="post" className="space-y-3">
            <input type="hidden" name="intent" value="second-opinion" />
            <input
              type="hidden"
              name="guidelineId"
              value={conditionForRequest ?? ""}
            />
            {targetContextHash ? (
              <input
                type="hidden"
                name="contextHash"
                value={targetContextHash}
              />
            ) : null}
            {failedJob ? <input type="hidden" name="force" value="1" /> : null}
            {pendingJob && (
              <div
                className="rounded-md border border-sky-100 bg-sky-50 px-3 py-2 text-sky-900 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-sky-100"
                aria-live="polite"
              >
                {t.form.refreshingHelper}
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="submit"
                disabled={
                  opinionFetcher.state !== "idle" ||
                  !!pendingJob ||
                  !conditionForRequest
                }
                className="w-full sm:w-auto"
              >
                <SparklesIcon className="me-2 h-4 w-4" />
                {pendingJob
                  ? formatGuidelineJobStatus(pendingJob, t.statuses)
                  : t.form.submitLabel}
              </Button>
              {!conditionForRequest && (
                <p className="text-muted-foreground text-xs">
                  {t.errors.missingGuideline}
                </p>
              )}
              {pendingJob && (
                <p className="text-muted-foreground text-xs" aria-live="polite">
                  {t.form.queuedHelper}
                </p>
              )}
            </div>
          </opinionFetcher.Form>

          {failedJob && (
            <Alert variant="destructive">
              <AlertCircleIcon className="h-4 w-4" />
              <AlertTitle>{t.progress.stages.failed.title}</AlertTitle>
              <AlertDescription>{t.progress.errors.generic}</AlertDescription>
            </Alert>
          )}

          {shouldPromptForPayment && (
            <Alert
              variant="destructive"
              className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950"
            >
              <AlertCircleIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <AlertTitle className="text-amber-800 dark:text-amber-200">
                {t.credits.creditsRequiredTitle}
              </AlertTitle>
              <AlertDescription className="text-amber-700 dark:text-amber-300">
                <p className="mb-3">
                  {paymentRequired
                    ? t.credits.notEnoughCredits.replace(
                        "{credits}",
                        String(CREDITS_PER_ANALYSIS),
                      )
                    : t.credits.couldNotReserve}
                </p>
                {paymentData && (
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    {paymentData.creditBalance > 0 && (
                      <span>
                        {t.credits.availableBalance
                          .replace(
                            "{balance}",
                            String(paymentData.creditBalance),
                          )
                          .replace(
                            "{s}",
                            paymentData.creditBalance !== 1 ? "s" : "",
                          )}
                      </span>
                    )}
                    {paymentData.freeTrialRemaining > 0 && (
                      <span>
                        {t.credits.freeTrialRemaining
                          .replace(
                            "{remaining}",
                            String(paymentFreeTrialRunsRemaining),
                          )
                          .replace(
                            "{s_runs}",
                            paymentFreeTrialRunsRemaining !== 1 ? "s" : "",
                          )
                          .replace(
                            "{total}",
                            String(paymentData.freeTrialRemaining),
                          )
                          .replace(
                            "{s_credits}",
                            paymentData.freeTrialRemaining !== 1 ? "s" : "",
                          )}
                      </span>
                    )}
                  </div>
                )}
                <div className="mt-4">
                  <Button
                    size="sm"
                    onClick={() => setShowPurchaseDialog(true)}
                    className="bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600"
                  >
                    <SparklesIcon className="me-2 h-4 w-4" />
                    {t.credits.purchaseButton}
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
      <PurchaseCreditsDialog
        open={showPurchaseDialog}
        onOpenChange={setShowPurchaseDialog}
      />
    </div>
  );
}

function SecondOpinionSection({
  report,
  jobs,
  patientName,
  analysisReportV2Enabled,
  defaultView,
  snapshots,
  canViewCandid,
}: {
  snapshots: SnapshotEvidence;
  canViewCandid: boolean;
  report: SecondOpinionReportView;
  jobs: SecondOpinionJobView[];
  patientName: string | null;
  analysisReportV2Enabled: boolean;
  defaultView: "simple" | "clinical";
}) {
  const dictionary = useTranslations();
  const t = dictionary.dashboard.secondOpinionPage;
  const reportCopy = dictionary.common.reports;
  const formatRelativeTime = useRelativeTimeFormatter();
  const latestOpinion = report;
  const latestRelevantJob = useMemo(() => {
    const matchByHash = jobs.find(
      (job) =>
        job.guidelineId === report.guidelineId &&
        job.contextHash === report.contextHash,
    );
    if (matchByHash) return matchByHash;
    return jobs.find((job) => job.guidelineId === report.guidelineId) ?? null;
  }, [jobs, report.contextHash, report.guidelineId]);
  const pendingJob =
    latestRelevantJob && isSecondOpinionJobPending(latestRelevantJob)
      ? latestRelevantJob
      : null;
  const failedJob =
    latestRelevantJob?.status === "failed" ? latestRelevantJob : null;

  const hasPendingJob = Boolean(pendingJob);
  const isRefreshingOpinion = hasPendingJob;
  const shouldShowOpinion =
    latestOpinion.status === "completed" &&
    Boolean(latestOpinion.report) &&
    !isRefreshingOpinion;
  const latestAnalysisTimestamp = latestOpinion.generatedAt;
  const printDateLabel = latestAnalysisTimestamp
    ? formatDate(latestAnalysisTimestamp, "yyyy-MM-dd")
    : "";
  const printLanguageLabel = latestOpinion.language;

  return (
    <div className="print-report-root space-y-6 print:p-8 print:pt-0">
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
              label: t.title,
              value: report.guidelineId,
            },
            {
              label: reportCopy.fields.language,
              value: printLanguageLabel,
            },
          ]}
        />
      </div>

      {shouldShowOpinion ? (
        <VersionedAnalysisReportWorkspace
          enabled={analysisReportV2Enabled}
          artifact={{
            id: latestOpinion.id,
            engine: "second_opinion",
            promptVersion: latestOpinion.promptVersion,
            schemaVersion: latestOpinion.schemaVersion,
            reportManifest: latestOpinion.reportManifest,
          }}
          legacyViewer={
            <SecondOpinionDisplay
              snapshots={snapshots}
              canViewCandid={canViewCandid}
              reportEntry={latestOpinion}
              patientName={patientName}
            />
          }
          title={t.section.cardTitle}
          defaultView={defaultView}
          productSections={[
            {
              id: "clinical-report",
              title: dictionary.common.reportViewMode.modes.clinical.label,
              showTitle: false,
              content: (
                <SecondOpinionDisplay
                  snapshots={snapshots}
                  canViewCandid={canViewCandid}
                  reportEntry={latestOpinion}
                  patientName={patientName}
                  embeddedInWorkspace
                />
              ),
              clinicalOnly: true,
            },
          ]}
        />
      ) : (
        <Card className="print:border-none print:shadow-none">
          <CardHeader className="print:hidden">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <CardTitle className="font-semibold text-xl">
                  {t.section.cardTitle}
                </CardTitle>
                <CardDescription>
                  {latestAnalysisTimestamp
                    ? t.section.latestAnalysisTemplate.replace(
                        "{time}",
                        formatRelative(
                          latestAnalysisTimestamp,
                          t.section.unknownTime,
                          formatRelativeTime,
                        ),
                      )
                    : t.section.latestRecordsTitle}
                </CardDescription>
              </div>
              {pendingJob && (
                <Badge variant="outline" className="text-xs">
                  {formatGuidelineJobStatus(pendingJob, t.statuses)}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {isRefreshingOpinion ? (
              <div className="rounded-lg border border-dashed bg-muted/30 p-4">
                <p className="font-semibold text-sm">
                  {t.section.inProgressTitle}
                </p>
                <p className="text-muted-foreground text-sm">
                  {t.section.inProgressDescriptionFallback}
                </p>
              </div>
            ) : failedJob ? (
              <Alert variant="destructive">
                <AlertCircleIcon className="h-4 w-4" />
                <AlertTitle>{t.progress.stages.failed.title}</AlertTitle>
                <AlertDescription>{t.progress.errors.generic}</AlertDescription>
              </Alert>
            ) : (
              <p className="text-muted-foreground text-sm">
                {t.list.noOpinionYet}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <PrintMedicalDisclaimer className="print:mt-12" />
    </div>
  );
}

function isSecondOpinionJobPending(
  job: SecondOpinionJobView | null | undefined,
) {
  return isActiveOrPendingLlmJobStatus(job?.status);
}

function resolveGuidelineJobDisplayStatus(
  job: SecondOpinionJobView,
): SecondOpinionJobView["status"] {
  if (job.status !== "queued") return job.status;
  if (job.completedAt) return "completed";
  if (job.startedAt || job.currentStage) return "processing";
  return "queued";
}

function formatGuidelineJobStatus(
  job: SecondOpinionJobView,
  t: ReturnType<
    typeof useTranslations
  >["dashboard"]["secondOpinionPage"]["statuses"],
) {
  const status = resolveGuidelineJobDisplayStatus(job);
  if (status === "completed") return t.completed;
  if (status === "failed") return t.failed;
  if (status === "processing") return t.processing;
  if (status === "queued") return t.queued;
  return status;
}

function resolveActionError(
  error: SecondOpinionActionError,
  t: ReturnType<typeof useTranslations>["dashboard"]["secondOpinionPage"],
) {
  switch (error) {
    case "unknown_intent":
      return t.errors.unknownIntent;
    case "missing_guideline":
      return t.errors.missingGuideline;
    case "server_configuration_error":
      return t.errors.serverConfiguration;
    case "unexpected_error":
      return t.errors.unexpected;
    default:
      return typeof error === "string" && error.trim()
        ? error
        : t.errors.unexpected;
  }
}
