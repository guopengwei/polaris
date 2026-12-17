import { AlertCircleIcon, BeakerIcon, SparklesIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  useFetcher,
  useNavigate,
  useParams,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { PurchaseCreditsDialog } from "~/components/billing";
import { ClinicalTrialResultsExperience } from "~/components/dashboard/trials/clinical-trial-results-experience";
import {
  TrialsFilterBar,
  TrialsGroupedGrid,
  TrialsHero,
} from "~/components/dashboard/trials/TrialsPageSections";
import { TrialAssessmentProgress } from "~/components/dashboard/trials/trial-assessment-progress";
import {
  areSetsEqual,
  cn,
  deriveTherapyCategory,
  filterTrialResults,
  formatTemplate,
  generateTrialsCSV,
  TRIAL_JOB_POLL_INTERVALS,
} from "~/components/dashboard/trials/trials-route-utils";
import { useTrialsTranslations } from "~/components/dashboard/trials/use-trials-translations";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { PrintMedicalDisclaimer } from "~/components/reports/PrintMedicalDisclaimer";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";
import { useAuthUser } from "~/hooks/use-auth-user";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { redactAiModelNames } from "~/lib/ai/display";
import { analysisReportManifestV2Schema } from "~/lib/analysis-report/manifest";
import { resolveAnalysisReportCompatibility } from "~/lib/analysis-report/versioning";
import {
  CREDITS_PER_ANALYSIS,
  getRunsFromCredits,
} from "~/lib/constants/credits";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { usePollingSignatureRevalidation } from "~/lib/hooks/use-polling-signature-revalidation";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import { useTrialAssessmentJob } from "~/lib/hooks/use-trial-assessment-job";
import { useTrialRunSelection } from "~/lib/hooks/use-trial-run-selection";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import type { TrialMatch } from "~/lib/services/clinical-trials.server";
import { getTrialMatchingProgress } from "~/lib/services/trial-matching/view-utils";
import {
  handleTrialsPageAction,
  loadTrialsPage,
  type PaymentGateErrorResponse,
  type TrialsLoaderData,
  type TrialsRouteLoaderContext,
} from "~/lib/services/trials-page.server";
import { resolveTrialResultsExecution } from "~/lib/trial-results/execution";
import { buildLegacyTrialResultsPresentation } from "~/lib/trial-results/presentation";

const TRIALS_ROUTE = "/dashboard/trials" as const;
export const meta: MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.dashboard?.trials?.pageTitle);

export const handle = {
  breadcrumb: (t: (key: string) => string) => [
    { label: t("dashboard.trials.breadcrumb"), to: TRIALS_ROUTE },
  ],
};

export async function loader(args: LoaderFunctionArgs) {
  return loadTrialsPage(args);
}

export async function action(
  args: ActionFunctionArgs & { context: TrialsRouteLoaderContext },
) {
  return handleTrialsPageAction(args);
}

export default function TrialsRoute({
  loaderData,
}: {
  loaderData: TrialsLoaderData;
}) {
  const {
    trials: rawTrials,
    filters,
    job,
    patientName,
    condition,
    analysisReportV2Enabled,
    latestCandidateAssessmentId,
    candidateAssessment,
    trialResultsQaView,
    trialResultsExperienceEnabled,
    canGenerateCurrentAssessment,
  } = loaderData;
  const { proxyPatientId } = useParams();
  const trialsBasePath = proxyPatientId
    ? `/dashboard/managed-patients/${proxyPatientId}/trials`
    : TRIALS_ROUTE;
  const documentsBasePath = proxyPatientId
    ? `/dashboard/managed-patients/${proxyPatientId}/documents`
    : "/dashboard/documents";
  const candidateAssessmentPath = latestCandidateAssessmentId
    ? proxyPatientId
      ? `/dashboard/managed-patients/${proxyPatientId}/trial-candidate-assessments/${latestCandidateAssessmentId}`
      : `/dashboard/trial-candidate-assessments/${latestCandidateAssessmentId}`
    : null;
  const trialJobsPollUrl = proxyPatientId
    ? `/api/poll/trial-jobs?patientId=${encodeURIComponent(proxyPatientId)}`
    : "/api/poll/trial-jobs";
  const isJobRunning = isActiveOrPendingLlmJobStatus(job?.status);
  // Hide stale results while a new matching run is in progress
  const trials =
    isJobRunning && !trialResultsExperienceEnabled ? [] : rawTrials;
  const t = useTrialsTranslations();
  const { user } = useAuthUser();
  const reportCopy = useTranslations().common.reports;
  const reportPdfActions = useTranslations().common.reportPdfActions;
  const { language } = useI18n();
  const matchingCopy = t.matching;
  const statusLabels = matchingCopy.statusLabels;
  const descriptionCopy = matchingCopy.descriptions;
  const matchesCopy = matchingCopy.matches;
  const buttonCopy = matchingCopy.buttons;
  const updatedLabelTemplate = matchingCopy.updatedLabel;

  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [decisionFilter, setDecisionFilter] = useState<string>("all");
  const [phaseFilter, setPhaseFilter] = useState<string>("all");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedTrialIds, setSelectedTrialIds] = useState<Set<string>>(() => {
    const top = trials.at(0);
    return new Set(top ? [top.id] : []);
  });
  const [pdfExportTrialIds, setPdfExportTrialIds] = useState<string[] | null>(
    null,
  );
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const [pendingAssessmentId, setPendingAssessmentId] = useState<string | null>(
    null,
  );
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const trialResultsPresentation = useMemo(
    () =>
      trialResultsQaView?.presentation ??
      candidateAssessment ??
      buildLegacyTrialResultsPresentation({
        patientId: proxyPatientId ?? user.id,
        audience: proxyPatientId ? "managed-patient" : "patient",
        trials: rawTrials,
        canRerun: true,
        canExport: true,
        canShortlist: true,
      }),
    [
      candidateAssessment,
      proxyPatientId,
      rawTrials,
      trialResultsQaView,
      user.id,
    ],
  );

  const shareFetcher = useFetcher<{ summary?: string; error?: string }>();
  const navigate = useNavigate();
  const matchFetcher = useFetcher<
    | {
        success?: boolean;
        error?: string;
        jobId?: string;
        assessmentId?: string;
        cached?: boolean;
        assessmentFormat?: "current" | "legacy";
        status?: "queued" | "processing" | "completed" | "failed";
      }
    | {
        success: false;
        error: "payment_required";
        creditBalance: number;
        freeTrialRemaining: number;
      }
  >();
  const assessmentPatientId = proxyPatientId ?? user.id;
  const { suffix, selectRun, observeTrial, pendingTrialId, cachedLabel } =
    useTrialRunSelection(assessmentPatientId);
  const onAssessmentCompleted = useCallback(
    (assessmentId: string) => {
      setPendingAssessmentId(null);
      navigate(
        proxyPatientId
          ? `/dashboard/managed-patients/${proxyPatientId}/trial-candidate-assessments/${assessmentId}`
          : `/dashboard/trial-candidate-assessments/${assessmentId}`,
      );
    },
    [navigate, proxyPatientId],
  );
  const onAssessmentFailed = useCallback(() => {
    setPendingAssessmentId(null);
    toast.error(t.actions.currentAssessmentUnavailable);
  }, [t.actions.currentAssessmentUnavailable]);
  useTrialAssessmentJob({
    patientId: assessmentPatientId,
    assessmentId: pendingAssessmentId,
    onCompleted: onAssessmentCompleted,
    onFailed: onAssessmentFailed,
  });
  const assessFetcher = useFetcher<
    | {
        success?: boolean;
        error?: string;
        jobId?: string;
        assessedTrialId?: string;
      }
    | {
        success: false;
        error: "payment_required";
        creditBalance: number;
        freeTrialRemaining: number;
      }
  >();
  const revalidator = useRevalidator();
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const isMatchSubmitting = matchFetcher.state !== "idle";
  const wasMatchSubmitting = useRef(false);
  const [assessingTrialId, setAssessingTrialId] = useState<string | null>(null);
  const wasAssessing = useRef(false);
  const pendingJobs = useMemo(
    () => (job && isActiveOrPendingLlmJobStatus(job.status) ? [job] : []),
    [job],
  );
  const handlePollingSignature = usePollingSignatureRevalidation({
    isActive: pendingJobs.length > 0,
    revalidate: revalidator.revalidate,
  });
  const analysisReportActionsAllowed = useMemo(() => {
    if (!analysisReportV2Enabled) return true;
    if (!job) return false;
    const compatibility = resolveAnalysisReportCompatibility(
      "trial_matcher",
      job,
    );
    const manifest = analysisReportManifestV2Schema.safeParse(
      job.reportManifest,
    );
    return (
      compatibility.compatibility === "current" &&
      manifest.success &&
      manifest.data.engine === "trial_matcher"
    );
  }, [analysisReportV2Enabled, job]);
  const shouldShowReportActions = Boolean(
    job && job.status === "completed" && analysisReportActionsAllowed,
  );
  const trialReportDownloadHref = job
    ? buildReportPdfDownloadPath("trial-search", job.id)
    : null;
  const trialReportEmailEndpoint = job
    ? buildReportPdfEmailPath("trial-search", job.id)
    : null;
  const trialPdfKey = job?.trialSearchPdfKey ?? null;
  const trialPdfState = resolveReportPdfState({
    reportStatus: job?.status ?? null,
    pdfKey: trialPdfKey,
  });
  const isTrialPdfReady = trialPdfState === "ready";
  const isTrialPdfFailed = trialPdfState === "failed";
  const isTrialPdfGenerating = trialPdfState === "generating";

  useReportPdfPolling({
    reportType: "trial-search",
    reportId: job?.id ?? null,
    reportStatus: job?.status ?? null,
    pdfKey: trialPdfKey,
  });
  const pdfExportTrials = useMemo(() => {
    if (!pdfExportTrialIds) return [];
    const selectedSet = new Set(pdfExportTrialIds);
    return trials.filter((trial) => selectedSet.has(trial.id));
  }, [pdfExportTrialIds, trials]);

  useEffect(() => {
    if (!pdfExportTrialIds) return;
    if (typeof window === "undefined") return;

    const previousTitle = document.title;
    const dateLabel = new Date().toISOString().slice(0, 10);
    document.title = `clinical-trials-export-${dateLabel}`;

    const handleAfterPrint = () => {
      setPdfExportTrialIds(null);
    };

    window.addEventListener("afterprint", handleAfterPrint);
    window.addEventListener("focus", handleAfterPrint);
    const timeout = window.setTimeout(() => window.print(), 0);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("afterprint", handleAfterPrint);
      window.removeEventListener("focus", handleAfterPrint);
      document.title = previousTitle;
    };
  }, [pdfExportTrialIds]);

  const filteredTrials = useMemo(
    () =>
      filterTrialResults(trials, countryFilter, decisionFilter, phaseFilter),
    [trials, countryFilter, decisionFilter, phaseFilter],
  );
  const groupedTrials = useMemo(() => {
    const buckets: Record<
      "targeted" | "immunotherapy" | "cell" | "other",
      TrialMatch[]
    > = {
      targeted: [],
      immunotherapy: [],
      cell: [],
      other: [],
    };
    for (const trial of filteredTrials) {
      const category = deriveTherapyCategory(trial);
      buckets[category].push(trial);
    }
    return buckets;
  }, [filteredTrials]);

  useEffect(() => {
    setSelectedTrialIds((prev) => {
      const availableIds = new Set(trials.map((trial) => trial.id));
      const next = new Set<string>();

      for (const id of prev) {
        if (availableIds.has(id)) {
          next.add(id);
        }
      }

      if (next.size === 0 && trials[0]) {
        next.add(trials[0].id);
      }

      if (areSetsEqual(prev, next)) {
        return prev;
      }

      return next;
    });
  }, [trials]);

  const handleToggleTrial = useCallback((trialId: string) => {
    setSelectedTrialIds((prev) => {
      const next = new Set(prev);
      if (next.has(trialId)) {
        next.delete(trialId);
      } else {
        next.add(trialId);
      }
      return next;
    });
  }, []);

  const handleFilterChange = useCallback(
    (update: Partial<{ country: string; decision: string; phase: string }>) => {
      if (update.country !== undefined) setCountryFilter(update.country);
      if (update.decision !== undefined) setDecisionFilter(update.decision);
      if (update.phase !== undefined) setPhaseFilter(update.phase);
    },
    [],
  );

  const handleCopySelected = useCallback(() => {
    if (selectedTrialIds.size === 0) {
      toast.error(t.share.toasts.selectAtLeastOne);
      return;
    }

    const formData = new FormData();
    formData.append("_intent", "share-summary");
    for (const id of selectedTrialIds) {
      formData.append("trialId", id);
    }
    shareFetcher.submit(formData, {
      method: "post",
      action: trialsBasePath + suffix,
    });
  }, [selectedTrialIds, shareFetcher, t, trialsBasePath, suffix]);

  const handleExportCsv = useCallback(() => {
    if (selectedTrialIds.size === 0) {
      toast.error(t.share.toasts.selectAtLeastOne);
      return;
    }

    const selectedTrials = trials.filter((trial) =>
      selectedTrialIds.has(trial.id),
    );
    if (selectedTrials.length === 0) {
      toast.error(t.share.toasts.selectAtLeastOne);
      return;
    }
    const csvContent = generateTrialsCSV(selectedTrials, t);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `clinical_trials_export_${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [selectedTrialIds, t.share.toasts.selectAtLeastOne, trials, t]);

  const handleExportPdf = useCallback(() => {
    if (selectedTrialIds.size === 0) {
      toast.error(t.share.toasts.selectAtLeastOne);
      return;
    }

    const availableIds = new Set(trials.map((trial) => trial.id));
    const selectedIds = Array.from(selectedTrialIds).filter((id) =>
      availableIds.has(id),
    );

    if (selectedIds.length === 0) {
      toast.error(t.share.toasts.selectAtLeastOne);
      return;
    }

    setPdfExportTrialIds(selectedIds);
  }, [selectedTrialIds, t.share.toasts.selectAtLeastOne, trials]);

  const handlePrintReportFallback = useCallback(() => {
    if (trials.length === 0) {
      if (typeof window === "undefined") return;
      window.setTimeout(() => window.print(), 0);
      return;
    }

    setPdfExportTrialIds(trials.map((trial) => trial.id));
  }, [trials]);

  const handleViewTrialDetails = useCallback(
    (trial: TrialMatch) => {
      navigate(`${trialsBasePath}/${trial.nctId}${suffix}`);
    },
    [navigate, trialsBasePath, suffix],
  );

  const handleAssessTrial = useCallback(
    (trial: TrialMatch) => {
      if (pendingTrialId || assessingTrialId) return;
      setAssessingTrialId(trial.id);
      const formData = new FormData();
      formData.append("_intent", "assess-single-trial");
      formData.append("trialId", trial.id);
      formData.append("nctId", trial.nctId);
      formData.append("language", language);
      assessFetcher.submit(formData, {
        method: "post",
        action: trialsBasePath + suffix,
      });
    },
    [
      assessFetcher,
      language,
      trialsBasePath,
      suffix,
      pendingTrialId,
      assessingTrialId,
    ],
  );

  // Handle assess fetcher result
  useEffect(() => {
    const submitting = assessFetcher.state !== "idle";
    if (wasAssessing.current && !submitting) {
      const receipt = assessFetcher.data;
      if (
        receipt?.success &&
        receipt.jobId &&
        receipt.assessedTrialId === assessingTrialId &&
        assessingTrialId
      ) {
        const source = trials.find((trial) => trial.id === assessingTrialId);
        if (source) {
          toast.success(t.toasts.assessmentStarted);
          observeTrial(receipt.jobId, assessingTrialId, source.resultSetId);
        }
      } else if (receipt?.error) toast.error(receipt.error);
      setAssessingTrialId(null);
    }
    wasAssessing.current = submitting;
  }, [
    assessFetcher.data,
    assessFetcher.state,
    observeTrial,
    trials,
    assessingTrialId,
    t.toasts.assessmentStarted,
  ]);

  useEffect(() => {
    if (shareFetcher.data?.summary) {
      const text = shareFetcher.data.summary;

      if (navigator.clipboard) {
        navigator.clipboard
          .writeText(text)
          .then(() => {
            toast.success(t.share.toasts.copied);
          })
          .catch(() => {
            toast.message(t.share.toasts.readyTitle, {
              description: t.share.toasts.readyDescription,
            });
          });
      } else {
        toast.message(t.share.toasts.readyTitle, {
          description: t.share.toasts.readyDescription,
        });
      }
    } else if (shareFetcher.data?.error) {
      toast.error(shareFetcher.data.error ?? t.actions.shareSummaryBuildError);
    }
  }, [
    shareFetcher.data,
    t.actions.shareSummaryBuildError,
    t.share.toasts.copied,
    t.share.toasts.readyDescription,
    t.share.toasts.readyTitle,
  ]);

  useEffect(() => {
    const isSubmitting = matchFetcher.state !== "idle";
    if (wasMatchSubmitting.current && !isSubmitting) {
      if (matchFetcher.data?.success) {
        if (!matchFetcher.data.cached) toast.success(t.toasts.matchingStarted);
        if (
          matchFetcher.data.assessmentFormat === "current" &&
          matchFetcher.data.assessmentId
        ) {
          if (matchFetcher.data.status === "completed") {
            onAssessmentCompleted(matchFetcher.data.assessmentId);
          } else {
            setPendingAssessmentId(matchFetcher.data.assessmentId);
          }
        } else if (matchFetcher.data.jobId) {
          selectRun(matchFetcher.data.jobId, matchFetcher.data.cached);
        }
      } else if (
        matchFetcher.data?.error &&
        matchFetcher.data.error !== "payment_required"
      ) {
        toast.error(matchFetcher.data.error);
      }
    }
    wasMatchSubmitting.current = isSubmitting;
  }, [
    matchFetcher.data,
    matchFetcher.state,
    selectRun,
    onAssessmentCompleted,
    t.toasts.matchingStarted,
  ]);

  useTargetedPolling<{ signature: string }, (typeof pendingJobs)[number]>({
    url:
      pendingJobs.length > 0 && job
        ? `${trialJobsPollUrl + (proxyPatientId ? "&" : "?")}trialRun=${encodeURIComponent(job.id)}`
        : null,
    isEnabled: pendingJobs.length > 0,
    pendingItems: pendingJobs,
    getQueuedAt: (currentJob) => currentJob.startedAt ?? currentJob.queuedAt,
    intervals: TRIAL_JOB_POLL_INTERVALS,
    onData: (payload) => {
      handlePollingSignature(payload?.signature);
    },
  });

  // Payment required state
  const paymentRequired =
    (matchFetcher.data?.error === "payment_required" &&
      "creditBalance" in matchFetcher.data) ||
    (assessFetcher.data?.error === "payment_required" &&
      "creditBalance" in assessFetcher.data);
  const paymentData: PaymentGateErrorResponse | null = paymentRequired
    ? matchFetcher.data?.error === "payment_required"
      ? (matchFetcher.data as PaymentGateErrorResponse)
      : assessFetcher.data?.error === "payment_required"
        ? (assessFetcher.data as PaymentGateErrorResponse)
        : null
    : null;
  const paymentFreeTrialRunsRemaining = paymentData
    ? getRunsFromCredits(paymentData.freeTrialRemaining)
    : 0;
  const freeTrialRunSuffix = paymentFreeTrialRunsRemaining === 1 ? "" : "s";
  const freeTrialCreditSuffix = paymentData
    ? paymentData.freeTrialRemaining === 1
      ? ""
      : "s"
    : "";
  const paymentFreeRunsCopy = paymentData
    ? formatTemplate(t.payment.freeRunsLeft, {
        runs: String(paymentFreeTrialRunsRemaining),
        credits: String(paymentData.freeTrialRemaining),
        s_runs: freeTrialRunSuffix,
        s_credits: freeTrialCreditSuffix,
      })
        .replace("{s}", freeTrialRunSuffix)
        .replace("{s}", freeTrialCreditSuffix)
    : null;
  const paymentAlert =
    paymentRequired && paymentData ? (
      <Alert
        variant="destructive"
        className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950"
      >
        <AlertCircleIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <AlertTitle className="text-amber-800 dark:text-amber-200">
          {t.payment.creditsRequiredTitle}
        </AlertTitle>
        <AlertDescription className="text-amber-700 dark:text-amber-300">
          <p className="mb-3">
            {formatTemplate(t.payment.creditsRequiredDesc, {
              credits: String(CREDITS_PER_ANALYSIS),
            })}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {paymentData.creditBalance > 0 && (
              <span>
                {formatTemplate(t.payment.availableCredits, {
                  count: String(paymentData.creditBalance),
                }).replace("{s}", paymentData.creditBalance !== 1 ? "s" : "")}
              </span>
            )}
            {paymentData.freeTrialRemaining > 0 && (
              <span>{paymentFreeRunsCopy}</span>
            )}
          </div>
          <div className="mt-4">
            <Button
              size="sm"
              onClick={() => setShowPurchaseDialog(true)}
              className="bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600"
            >
              <SparklesIcon className="me-2 h-4 w-4" />
              {t.payment.purchaseButton}
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    ) : null;

  useEffect(() => {
    if (!paymentRequired) return;
    setShowPurchaseDialog(true);
    toast.error(t.matching.paymentRequiredToast);
  }, [paymentRequired, t.matching.paymentRequiredToast]);

  const showJobProgress = isActiveOrPendingLlmJobStatus(job?.status);
  const progressInfo =
    showJobProgress && job
      ? getTrialMatchingProgress(
          job.status,
          job.liveMatchCount,
          job.assessmentLimit,
        )
      : null;
  const jobProgress = progressInfo?.percent ?? null;
  const progressPhaseKey = progressInfo?.phase ?? null;
  const progressPhaseCopy = t.matching.progressPhases;
  const progressMessage = progressPhaseKey
    ? progressPhaseKey === "analyzing"
      ? formatTemplate(progressPhaseCopy.analyzing, {
          count: String(job?.liveMatchCount ?? 0),
        })
      : progressPhaseCopy[progressPhaseKey]
    : null;
  const jobStatusLabel = job ? statusLabels[job.status] : statusLabels.idle;
  const jobTimingSource =
    job?.completedAt ?? job?.updatedAt ?? job?.createdAt ?? null;
  const jobTiming = jobTimingSource
    ? formatRelativeTime(jobTimingSource)
    : null;
  const relativeTime = jobTiming ?? descriptionCopy.recently;
  const pageDescription = t.pageDescriptionTemplate;
  const jobDescription = job
    ? job.status === "completed"
      ? formatTemplate(descriptionCopy.completed, { time: relativeTime })
      : job.status === "failed"
        ? job.lastError
          ? formatTemplate(descriptionCopy.failedWithError, {
              time: relativeTime,
              error: redactAiModelNames(job.lastError),
            })
          : formatTemplate(descriptionCopy.failed, { time: relativeTime })
        : job.status === "processing"
          ? descriptionCopy.processing
          : descriptionCopy.queued
    : descriptionCopy.idle;
  const jobMatchesDescription =
    job && job.matchCount > 0
      ? formatTemplate(
          job.matchCount === 1 ? matchesCopy.singular : matchesCopy.plural,
          { count: String(job.matchCount) },
        )
      : matchesCopy.none;
  const matchingButtonDisabled =
    isMatchSubmitting ||
    isJobRunning ||
    Boolean(pendingTrialId || assessingTrialId);

  if (trialResultsExperienceEnabled) {
    const execution = resolveTrialResultsExecution(job ?? {});
    const priorSnapshot =
      trialResultsQaView?.priorSnapshot ??
      Boolean(
        isJobRunning &&
          trialResultsPresentation.candidatePage.items.length > 0 &&
          job?.snapshotId !== trialResultsPresentation.snapshotId,
      );
    return (
      <>
        {cachedLabel && <p role="status">{cachedLabel}</p>}
        <TrialAssessmentProgress preview={loaderData.assessmentPreview} />
        <ClinicalTrialResultsExperience
          presentation={trialResultsPresentation}
          condition={condition}
          patientName={proxyPatientId ? patientName : null}
          executionState={trialResultsQaView?.executionState ?? execution.state}
          attempt={trialResultsQaView?.attempt ?? execution.attempt}
          priorSnapshot={priorSnapshot}
          canRerun={
            !trialResultsQaView &&
            !isJobRunning &&
            !isMatchSubmitting &&
            (canGenerateCurrentAssessment ||
              trialResultsPresentation.lifecycle === "legacy")
          }
          rerunCreatesCurrentAssessment={canGenerateCurrentAssessment}
          onRerun={() => {
            const formData = new FormData();
            formData.append("_intent", "start-trial-matching");
            formData.append("language", language);
            matchFetcher.submit(formData, {
              method: "post",
              action: trialsBasePath,
            });
          }}
        />
        {paymentAlert}
        <PurchaseCreditsDialog
          open={showPurchaseDialog}
          onOpenChange={setShowPurchaseDialog}
        />
      </>
    );
  }

  if (trials.length === 0 && !job) {
    return (
      <>
        <div className="flex flex-col gap-4 md:gap-8">
          <TrialsHero
            t={t}
            job={job}
            pageDescription={pageDescription}
            jobDescription={jobDescription}
            jobStatusLabel={jobStatusLabel}
            jobMatchesDescription={jobMatchesDescription}
            jobTiming={jobTiming}
            updatedLabelTemplate={updatedLabelTemplate}
            showJobProgress={showJobProgress}
            jobProgress={jobProgress}
            progressMessage={progressMessage}
            matchingButtonDisabled={matchingButtonDisabled}
            isJobRunning={isJobRunning}
            isMatchSubmitting={isMatchSubmitting}
            buttonCopy={buttonCopy}
            showAdvanced={showAdvanced}
            onToggleAdvanced={() => setShowAdvanced((prev) => !prev)}
            language={language}
            matchFetcher={matchFetcher}
          />
          {paymentAlert}
          {candidateAssessmentPath ? (
            <WorkspaceActionCard
              title={t.resultsExperience.latestAssessmentCard.title}
              description={t.resultsExperience.latestAssessmentCard.description}
              icon={<BeakerIcon className="size-5" aria-hidden />}
              cta={{
                label: t.resultsExperience.latestAssessmentCard.action,
                to: candidateAssessmentPath,
              }}
            />
          ) : null}
          <WorkspaceActionCard
            title={t.empty.title}
            description={t.empty.description}
            icon={<BeakerIcon className="size-5" aria-hidden />}
            cta={{
              label: t.empty.ctaLabel,
              to: documentsBasePath,
            }}
          />
        </div>
        <PurchaseCreditsDialog
          open={showPurchaseDialog}
          onOpenChange={setShowPurchaseDialog}
        />
      </>
    );
  }

  const trialResults = (
    <>
      {candidateAssessmentPath ? (
        <WorkspaceActionCard
          title={t.resultsExperience.latestAssessmentCard.title}
          description={t.resultsExperience.latestAssessmentCard.description}
          icon={<BeakerIcon className="size-5" aria-hidden />}
          cta={{
            label: t.resultsExperience.latestAssessmentCard.action,
            to: candidateAssessmentPath,
          }}
        />
      ) : null}
      {trials.length === 0 && (
        <WorkspaceActionCard
          title={t.empty.title}
          description={t.empty.description}
          icon={<BeakerIcon className="size-5" aria-hidden />}
          cta={{ label: t.empty.ctaLabel, to: documentsBasePath }}
        />
      )}
      {trials.length > 0 && (
        <TrialsFilterBar
          filters={filters}
          activeFilters={{
            country: countryFilter,
            decision: decisionFilter,
            phase: phaseFilter,
          }}
          onFilterChange={handleFilterChange}
          selectedCount={selectedTrialIds.size}
          filteredCount={filteredTrials.length}
          onCopySelected={handleCopySelected}
          onExportCsv={handleExportCsv}
          onExportPdf={handleExportPdf}
          isCopying={shareFetcher.state !== "idle"}
          t={t}
        />
      )}

      {trials.length > 0 && (
        <TrialsGroupedGrid
          key={`${countryFilter}|${decisionFilter}|${phaseFilter}|${filteredTrials.length}`}
          groupedTrials={groupedTrials}
          selectedTrialIds={selectedTrialIds}
          onToggleTrial={handleToggleTrial}
          onViewDetails={handleViewTrialDetails}
          onAssessTrial={handleAssessTrial}
          assessingTrialId={pendingTrialId ?? assessingTrialId}
          isJobRunning={isJobRunning}
          t={t}
        />
      )}
    </>
  );

  return (
    <>
      {cachedLabel && <p role="status">{cachedLabel}</p>}
      {pdfExportTrialIds ? (
        <div className="print-report-root hidden print:block print:p-8 print:pt-0">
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
                value: new Date().toISOString().slice(0, 10),
              },
              {
                label: reportCopy.fields.trials,
                value: String(pdfExportTrials.length),
              },
            ]}
          />

          <section className="space-y-4 pt-6">
            <div className="rounded-md border border-amber-300 bg-amber-50 p-3">
              <h2 className="font-semibold text-sm">
                {t.eligibility.infoTitle}
              </h2>
              <p className="mt-1 text-muted-foreground text-xs leading-relaxed">
                {t.eligibility.infoDescription}
              </p>
            </div>
            <h2 className="font-semibold text-foreground text-lg">
              {t.share.selectedTrials}
            </h2>
            <div className="space-y-4">
              {pdfExportTrials.map((trial) => (
                <article
                  key={trial.id}
                  className="print-avoid-break rounded-lg border border-gray-200 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold text-base text-foreground">
                        {trial.title}
                      </h3>
                      <p className="mt-1 text-muted-foreground text-xs">
                        {t.detailModal.labels.nctId}:{" "}
                        <span className="font-mono">{trial.nctId}</span>
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-muted-foreground text-xs">
                        {t.eligibility.labels.score}
                      </p>
                      <p className="font-semibold text-base text-foreground">
                        {trial.rankingScore == null
                          ? "—"
                          : formatTemplate(
                              t.detailModal.labels.scoreValueTemplate,
                              {
                                score: String(Math.round(trial.rankingScore)),
                              },
                            )}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-3 grid grid-cols-[auto,1fr] gap-x-4 gap-y-1 text-xs">
                    {trial.phase ? (
                      <>
                        <dt className="text-muted-foreground">
                          {t.detailModal.labels.phase}
                        </dt>
                        <dd className="text-foreground">{trial.phase}</dd>
                      </>
                    ) : null}
                    {trial.location ? (
                      <>
                        <dt className="text-muted-foreground">
                          {t.detailModal.labels.location}
                        </dt>
                        <dd className="text-foreground">{trial.location}</dd>
                      </>
                    ) : null}
                    {trial.status ? (
                      <>
                        <dt className="text-muted-foreground">
                          {t.detailModal.labels.status}
                        </dt>
                        <dd className="text-foreground">
                          {trial.nctId} · {trial.status}
                        </dd>
                      </>
                    ) : null}
                    {trial.decision ? (
                      <>
                        <dt className="text-muted-foreground">
                          {t.detailModal.labels.decision}
                        </dt>
                        <dd className="text-foreground">{trial.decision}</dd>
                      </>
                    ) : null}
                  </dl>

                  {trial.rationale ? (
                    <div className="mt-3 space-y-1">
                      <p className="font-semibold text-foreground text-sm">
                        {t.detailModal.labels.rationale}
                      </p>
                      <p className="whitespace-pre-wrap text-muted-foreground text-sm">
                        {trial.rationale}
                      </p>
                    </div>
                  ) : null}

                  <p className="mt-3 text-xs">
                    <a
                      href={`https://clinicaltrials.gov/study/${trial.nctId}`}
                      className="text-info underline"
                    >
                      {t.detailModal.viewOnCtGov}
                    </a>
                  </p>
                </article>
              ))}
            </div>

            <PrintMedicalDisclaimer className="print:mt-12" />
          </section>
        </div>
      ) : null}

      <div
        className={cn(
          "flex flex-col gap-4 md:gap-8",
          pdfExportTrialIds ? "print:hidden" : undefined,
        )}
      >
        <MobilePageSummary
          summary={t.mobileSummary.text}
          nextStepLabel={t.mobileSummary.nextStep}
          nextStepOnClick={() => {
            if (!isJobRunning && !isMatchSubmitting) {
              const formData = new FormData();
              formData.append("_intent", "start-trial-matching");
              formData.append("language", language);
              matchFetcher.submit(formData, {
                method: "post",
                action: trialsBasePath,
              });
            }
          }}
        />
        {shouldShowReportActions ? (
          <div className="flex justify-end">
            <ReportActionMenu
              downloadHref={trialReportDownloadHref}
              onEmail={() => setIsEmailDialogOpen(true)}
              onPrint={handlePrintReportFallback}
              isPdfReady={isTrialPdfReady}
              isPdfGenerating={isTrialPdfGenerating}
              isPdfFailed={isTrialPdfFailed}
              labels={{
                downloadPdf: reportPdfActions.downloadPdf,
                emailReport: reportPdfActions.emailReport,
                printFallback: reportPdfActions.printFallback,
                generatingPdf: reportPdfActions.generatingPdf,
                pdfUnavailable: reportPdfActions.pdfUnavailable,
                menuAriaLabel: reportPdfActions.menuAriaLabel,
              }}
            />
          </div>
        ) : null}
        <TrialsHero
          t={t}
          job={job}
          pageDescription={pageDescription}
          jobDescription={jobDescription}
          jobStatusLabel={jobStatusLabel}
          jobMatchesDescription={jobMatchesDescription}
          jobTiming={jobTiming}
          updatedLabelTemplate={updatedLabelTemplate}
          showJobProgress={showJobProgress}
          jobProgress={jobProgress}
          progressMessage={progressMessage}
          matchingButtonDisabled={matchingButtonDisabled}
          isJobRunning={isJobRunning}
          isMatchSubmitting={isMatchSubmitting}
          buttonCopy={buttonCopy}
          showAdvanced={showAdvanced}
          onToggleAdvanced={() => setShowAdvanced((prev) => !prev)}
          language={language}
          matchFetcher={matchFetcher}
          hideFormOnMobile
        />
        {paymentAlert}
        <TrialAssessmentProgress preview={loaderData.assessmentPreview} />
        {trialResults}
      </div>

      <ReportEmailDialog
        open={isEmailDialogOpen}
        onOpenChange={setIsEmailDialogOpen}
        endpoint={trialReportEmailEndpoint}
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

      <PurchaseCreditsDialog
        open={showPurchaseDialog}
        onOpenChange={setShowPurchaseDialog}
      />
    </>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
