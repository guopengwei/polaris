import { getRuntimeEnv } from "@workers/shared/bindings";
import {
  BeakerIcon,
  CompassIcon,
  Loader2Icon,
  SparklesIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  data,
  useFetcher,
  useLoaderData,
  useNavigate,
  useOutletContext,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { ClinicalTrialResultsExperience } from "~/components/dashboard/trials/clinical-trial-results-experience";
import { PageHeader } from "~/components/layout/page-header";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Label } from "~/components/ui/label";
import { Markdown } from "~/components/ui/markdown";
import { Progress } from "~/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useAuthUser } from "~/hooks/use-auth-user";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { analysisReportManifestV2Schema } from "~/lib/analysis-report/manifest";
import {
  isAnalysisReportV2Enabled,
  resolveAnalysisReportCompatibility,
} from "~/lib/analysis-report/versioning";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { db } from "~/lib/database/db.server";
import { useForegroundTask } from "~/lib/hooks/use-foreground-task";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTrialAssessmentJob } from "~/lib/hooks/use-trial-assessment-job";
import { useTrialRunSelection } from "~/lib/hooks/use-trial-run-selection";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { createLogger } from "~/lib/observability/logger";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import {
  getPublishedPatientTrialMatches,
  type TrialMatch,
} from "~/lib/services/clinical-trials.server";
import {
  ensureFeatureAccess,
  withAuditLog,
} from "~/lib/services/support-workspace-features.server";
import { loadLatestTrialCandidateAssessmentPresentation } from "~/lib/services/trial-candidate-assessment-read.server";
import {
  canRequestCurrentTrialCandidateAssessment,
  scheduleCurrentTrialCandidateAssessment,
} from "~/lib/services/trial-candidate-assessment-request.server";
import { clampTrialAssessmentLimit } from "~/lib/services/trial-matching/constants";
import { trialRunSelection } from "~/lib/services/trial-matching/selection.server";
import {
  getTrialMatchingProgress,
  normalizeTrialPhase,
  phaseComparator,
} from "~/lib/services/trial-matching/view-utils";
import {
  type TrialMatchingJobSummary,
  triggerTrialMatchingJob,
} from "~/lib/services/trial-matching.worker.server";
import { resolveAssessmentPresentationPermissions } from "~/lib/trial-candidate-assessment";
import type { AssessmentPresentation } from "~/lib/trial-candidate-assessment/contracts";
import { isClinicalTrialResultsExperienceEnabled } from "~/lib/trial-results/activation";
import { resolveTrialResultsExecution } from "~/lib/trial-results/execution";
import { buildLegacyTrialResultsPresentation } from "~/lib/trial-results/presentation";
import {
  resolveStagingTrialResultsQaView,
  type StagingTrialResultsQaView,
} from "~/lib/trial-results/staging-qa.server";

const logger = /* @__PURE__ */ createLogger(
  "dashboard.support.patients.$patientId.trials",
);

type TrialFilters = {
  countries: string[];
  decisions: string[];
  phases: string[];
};

type LoaderData = {
  patientId: string;
  trials: TrialMatch[];
  filters: TrialFilters;
  job: TrialMatchingJobSummary | null;
  canManage: boolean;
  analysisReportV2Enabled: boolean;
  candidateAssessment: AssessmentPresentation | null;
  trialResultsQaView: StagingTrialResultsQaView | null;
  trialResultsExperienceEnabled: boolean;
  canGenerateCurrentAssessment: boolean;
};

type ActionData = {
  success: boolean;
  error?: string;
  assessmentId?: string;
  jobId?: string;
  assessmentFormat?: "current" | "legacy";
  status?: "queued" | "processing" | "completed" | "failed";
  cached?: boolean;
  assessmentLimit?: number;
};

const ASSESSMENT_LIMIT_OPTIONS = [1, 2, 3, 5, 8, 10, 15, 20, 25] as const;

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
    feature: "trials",
    requireManage: false,
  });
  let runtimeEnv: Env | undefined;
  try {
    runtimeEnv = getRuntimeEnv();
  } catch {
    runtimeEnv = undefined;
  }

  const [{ job, publishedJob, selected }] = await Promise.all([
    trialRunSelection(request, patientId),
    logWorkspaceView({
      actorId: context.user.id,
      patientId,
      tab: "trials",
    }),
  ]);
  const allTrials = await getPublishedPatientTrialMatches(
    patientId,
    publishedJob ? { ...publishedJob, resultSetId: publishedJob.id } : null,
  );
  const trialResultsExperienceEnabled = isClinicalTrialResultsExperienceEnabled(
    runtimeEnv ?? {},
  );
  const canGenerateCurrentAssessment =
    canRequestCurrentTrialCandidateAssessment(context.user.role);
  const assessmentPermissions = resolveAssessmentPresentationPermissions({
    role: context.user.role,
    patientId,
  });
  const candidateAssessment =
    !selected && trialResultsExperienceEnabled
      ? await loadLatestTrialCandidateAssessmentPresentation({
          patientId,
          actorRole: context.user.role,
          audience: "support",
          canViewSensitiveEvidence:
            assessmentPermissions.canViewSensitiveEvidence,
          canAppendDisposition: assessmentPermissions.canAppendDisposition,
        })
      : null;
  const trialResultsQaView = resolveStagingTrialResultsQaView({
    request,
    environment: runtimeEnv?.ENVIRONMENT,
    actorId: context.user.id,
    patientId,
    audience: "support",
  });

  // Extract unique countries, decisions, and phases for filters
  const countries = Array.from(
    new Set(
      allTrials
        .flatMap((trial) => trial.recruitingCountries ?? [])
        .filter((country): country is string => Boolean(country)),
    ),
  ).sort();
  const decisions = Array.from(
    new Set(allTrials.map((t) => t.decision).filter(Boolean)),
  ).sort() as string[];
  const phases = Array.from(
    new Set(
      allTrials
        .map((trial) => normalizeTrialPhase(trial.phase))
        .filter((phase): phase is string => Boolean(phase)),
    ),
  ).sort(phaseComparator);

  return data<LoaderData>({
    patientId,
    trials: allTrials,
    filters: { countries, decisions, phases },
    job,
    canManage: context.canManage,
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      runtimeEnv ?? {},
      "trial_matcher",
    ),
    candidateAssessment,
    trialResultsQaView,
    trialResultsExperienceEnabled,
    canGenerateCurrentAssessment,
  });
}

export async function action({ request, params }: ActionFunctionArgs) {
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

  // Require manage permission to trigger trial matching
  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "trials",
    requireManage: true,
  });

  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const dictionary = getMergedDictionary(uiLanguage);
  const uiCopy = dictionary.supportWorkspace.trials;

  try {
    const env = getRuntimeEnv();
    const formData = await request.formData();
    const languageResolution = await resolveEffectiveAiLanguageResolution({
      request,
      user: context.user,
    });
    recordAiLanguageResolution({
      env,
      feature: "trials.support",
      userRole: context.user.role,
      resolution: languageResolution,
    });
    const language = languageResolution.language;

    const limitParam = formData.get("assessmentLimit");
    const limit = clampTrialAssessmentLimit(
      limitParam ? Number.parseInt(String(limitParam), 10) : 5,
    );

    const currentAssessment = canRequestCurrentTrialCandidateAssessment(
      context.user.role,
    );
    const result = await withAuditLog(
      {
        context,
        action: currentAssessment
          ? "generate_trial_candidate_assessment"
          : "trigger_trial_matching",
        resourceType: currentAssessment
          ? "trial_candidate_assessment"
          : "trial_matching",
        metadata: { language, assessmentLimit: limit },
      },
      async () => {
        if (currentAssessment) {
          const generated = await scheduleCurrentTrialCandidateAssessment(db, {
            patientId,
            actorId: context.user.id,
            actorRole: context.user.role,
            assessmentLimit: limit,
          });
          return {
            assessmentId: generated.assessmentId,
            jobId: generated.jobId,
            status: generated.status,
            cached: generated.cached,
            assessmentLimit: limit,
            assessmentFormat: "current" as const,
          };
        }
        const legacy = await triggerTrialMatchingJob(env, {
          patientId,
          requestedBy: context.user.id,
          userRole: context.user.role,
          language,
          assessmentLimit: limit,
        });
        return {
          jobId: legacy.jobId,
          cached: legacy.cached,
          assessmentLimit: limit,
          assessmentFormat: "legacy" as const,
        };
      },
    );

    return data<ActionData>({ success: true, ...result });
  } catch (error) {
    logger.error("Trial assessment action error", undefined, error);
    return data<ActionData>(
      {
        success: false,
        error:
          error instanceof Error &&
          error.message.startsWith("current-trial-assessment-")
            ? dictionary.dashboard.trials.actions.currentAssessmentUnavailable
            : error instanceof Error
              ? error.message
              : uiCopy.toasts.failed,
      },
      { status: 500 },
    );
  }
}

export default function SupportPatientTrialsRoute() {
  const { patientId } = useLoaderData<typeof loader>();
  return <SupportPatientTrialsContent key={patientId} />;
}

function SupportPatientTrialsContent() {
  const {
    trials: rawTrials,
    filters,
    job,
    canManage,
    analysisReportV2Enabled,
    candidateAssessment,
    trialResultsQaView,
    trialResultsExperienceEnabled,
    canGenerateCurrentAssessment,
    patientId,
  } = useLoaderData<typeof loader>();
  const { supportWorkspace } = useTranslations();
  const t = supportWorkspace.trials;
  const isRunning = isActiveOrPendingLlmJobStatus(job?.status);
  // Hide stale results while a new matching run is in progress
  const trials = isRunning && !trialResultsExperienceEnabled ? [] : rawTrials;
  const { selectRun, cachedLabel } = useTrialRunSelection(patientId);
  const redesignFetcher = useFetcher<ActionData>();
  const redesignRevalidator = useRevalidator();
  const workspace = useOutletContext<{
    patient: {
      name: string;
      preferredName: string | null;
      diagnosis: string | null;
    };
  }>();
  const wasRedesignSubmitting = useRef(false);
  const navigate = useNavigate();
  const [pendingAssessmentId, setPendingAssessmentId] = useState<string | null>(
    null,
  );
  const [assessmentFailed, setAssessmentFailed] = useState(false);
  const onAssessmentCompleted = useCallback(
    (assessmentId: string) => {
      setPendingAssessmentId(null);
      navigate(
        `/dashboard/support/patients/${patientId}/trial-candidate-assessments/${assessmentId}`,
      );
    },
    [navigate, patientId],
  );
  const onAssessmentFailed = useCallback(() => {
    setPendingAssessmentId(null);
    setAssessmentFailed(true);
    toast.error(t.toasts.failed);
  }, [t.toasts.failed]);
  const assessmentStatus = useTrialAssessmentJob({
    patientId,
    assessmentId: pendingAssessmentId,
    onCompleted: onAssessmentCompleted,
    onFailed: onAssessmentFailed,
  });

  useForegroundTask({
    scope: isRunning ? patientId : null,
    intervalMs: 5_000,
    pauseWhenHidden: false,
    run: () => {
      void redesignRevalidator.revalidate();
    },
  });

  useEffect(() => {
    const submitting = redesignFetcher.state !== "idle";
    if (submitting) setAssessmentFailed(false);
    if (wasRedesignSubmitting.current && !submitting) {
      if (!redesignFetcher.data?.success) {
        setAssessmentFailed(true);
        toast.error(redesignFetcher.data?.error || t.toasts.failed);
      } else if (
        redesignFetcher.data.status !== "completed" &&
        !redesignFetcher.data.cached
      ) {
        toast.success(t.toasts.started);
      }
      if (
        redesignFetcher.data?.success &&
        redesignFetcher.data.assessmentFormat === "current" &&
        redesignFetcher.data.assessmentId
      ) {
        if (redesignFetcher.data.status === "completed") {
          onAssessmentCompleted(redesignFetcher.data.assessmentId);
        } else {
          setPendingAssessmentId(redesignFetcher.data.assessmentId);
        }
      } else if (redesignFetcher.data?.success && redesignFetcher.data.jobId) {
        selectRun(redesignFetcher.data.jobId, redesignFetcher.data.cached);
      }
    }
    wasRedesignSubmitting.current = submitting;
  }, [
    redesignFetcher.data,
    redesignFetcher.state,
    selectRun,
    onAssessmentCompleted,
    t.toasts.failed,
    t.toasts.started,
  ]);
  const trialResultsPresentation = useMemo(
    () =>
      trialResultsQaView?.presentation ??
      candidateAssessment ??
      buildLegacyTrialResultsPresentation({
        patientId,
        audience: "support",
        trials: rawTrials,
        canRerun: canManage,
        canExport: true,
        canShortlist: true,
      }),
    [candidateAssessment, canManage, patientId, rawTrials, trialResultsQaView],
  );

  const waitingForCurrent =
    Boolean(pendingAssessmentId) ||
    (canGenerateCurrentAssessment && redesignFetcher.state !== "idle");
  if (trialResultsExperienceEnabled) {
    const execution = resolveTrialResultsExecution(
      waitingForCurrent
        ? { status: assessmentStatus ?? "queued" }
        : assessmentFailed
          ? { status: "failed" }
          : (job ?? {}),
    );
    return (
      <div className="space-y-4">
        {cachedLabel && <p role="status">{cachedLabel}</p>}
        {!canManage ? (
          <Alert>
            <AlertTitle>{t.viewOnlyTitle}</AlertTitle>
            <AlertDescription>{t.viewOnlyDescription}</AlertDescription>
          </Alert>
        ) : null}
        {redesignFetcher.data?.error ? (
          <Alert variant="destructive" role="alert">
            <AlertTitle>{t.cardTitle}</AlertTitle>
            <AlertDescription>{redesignFetcher.data.error}</AlertDescription>
          </Alert>
        ) : null}
        <ClinicalTrialResultsExperience
          headingLevel="h2"
          presentation={trialResultsPresentation}
          patientName={
            workspace.patient.preferredName ?? workspace.patient.name
          }
          condition={workspace.patient.diagnosis}
          executionState={trialResultsQaView?.executionState ?? execution.state}
          attempt={trialResultsQaView?.attempt ?? execution.attempt}
          priorSnapshot={
            trialResultsQaView?.priorSnapshot ??
            (waitingForCurrent ||
              assessmentFailed ||
              Boolean(
                isRunning &&
                  trialResultsPresentation.candidatePage.items.length > 0 &&
                  job?.snapshotId !== trialResultsPresentation.snapshotId,
              ))
          }
          canRerun={
            canManage &&
            !trialResultsQaView &&
            !isRunning &&
            !waitingForCurrent &&
            redesignFetcher.state === "idle" &&
            (canGenerateCurrentAssessment ||
              trialResultsPresentation.lifecycle === "legacy")
          }
          rerunCreatesCurrentAssessment={canGenerateCurrentAssessment}
          onRerun={() => {
            const formData = new FormData();
            formData.append("assessmentLimit", "5");
            redesignFetcher.submit(formData, { method: "post" });
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {cachedLabel && <p role="status">{cachedLabel}</p>}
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
            <BeakerIcon className="size-5" aria-hidden />
            {t.cardTitle}
          </span>
        }
      />

      {waitingForCurrent ? (
        <Alert role="status">
          <AlertTitle>{t.status.running}</AlertTitle>
          <AlertDescription>{t.status.processing}</AlertDescription>
        </Alert>
      ) : null}
      {assessmentFailed && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>{t.status.failed}</AlertTitle>
          <AlertDescription>
            {redesignFetcher.data?.error || t.toasts.failed}
          </AlertDescription>
        </Alert>
      )}
      <Card>
        <CardContent>
          <TrialMatchingSection
            submitting={redesignFetcher.state !== "idle" || waitingForCurrent}
            onStart={(form) => redesignFetcher.submit(form, { method: "post" })}
            job={waitingForCurrent ? null : job}
            trialsCount={waitingForCurrent ? 0 : trials.length}
            canManage={canManage}
            analysisReportV2Enabled={analysisReportV2Enabled}
          />
        </CardContent>
      </Card>

      {!waitingForCurrent && trials.length > 0 ? (
        <TrialsList trials={trials} filters={filters} />
      ) : null}
    </div>
  );
}

function TrialMatchingSection({
  submitting,
  onStart,
  job,
  trialsCount,
  canManage,
  analysisReportV2Enabled,
}: {
  job: TrialMatchingJobSummary | null;
  trialsCount: number;
  submitting: boolean;
  onStart: (form: FormData) => void;
  canManage: boolean;
  analysisReportV2Enabled: boolean;
}) {
  const { user } = useAuthUser();
  const { language } = useI18n();
  const { supportWorkspace } = useTranslations();
  const t = supportWorkspace.trials;
  const reportPdfActions = useTranslations().common.reportPdfActions;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const dashboardTrials = useTranslations().dashboard.trials;
  const matchingButtons = dashboardTrials.matching.buttons;
  const statusLabels = dashboardTrials.matching.statusLabels;
  const [assessmentLimit, setAssessmentLimit] = useState(5);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);

  const isRunning = isActiveOrPendingLlmJobStatus(job?.status);
  const reportActionsAllowed = useMemo(() => {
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
  const showReportActions = Boolean(
    job && job.status === "completed" && reportActionsAllowed,
  );
  const reportDownloadHref = job
    ? buildReportPdfDownloadPath("trial-search", job.id)
    : null;
  const reportEmailEndpoint = job
    ? buildReportPdfEmailPath("trial-search", job.id)
    : null;
  const trialPdfKey = job?.trialSearchPdfKey ?? null;
  const pdfState = resolveReportPdfState({
    reportStatus: job?.status ?? null,
    pdfKey: trialPdfKey,
  });
  const isPdfReady = pdfState === "ready";
  const isPdfFailed = pdfState === "failed";
  const isPdfGenerating = pdfState === "generating";

  useReportPdfPolling({
    reportType: "trial-search",
    reportId: job?.id ?? null,
    reportStatus: job?.status ?? null,
    pdfKey: trialPdfKey,
  });
  const progressInfo = job
    ? getTrialMatchingProgress(
        job.status,
        job.liveMatchCount,
        job.assessmentLimit,
      )
    : null;
  const jobProgress = progressInfo?.percent ?? 0;

  const handleStartMatching = () => {
    if (!canManage) return;
    const formData = new FormData();
    formData.append("language", language);
    formData.append("assessmentLimit", String(assessmentLimit));
    onStart(formData);
  };

  const handlePrintReportFallback = () => {
    if (typeof window === "undefined") return;
    window.setTimeout(() => window.print(), 0);
  };

  return (
    <div className="space-y-4">
      {/* Job Status */}
      {job && (
        <div className="rounded-lg border bg-muted/50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">
                {isRunning ? t.status.running : t.status.lastRun}
              </div>
              <div className="text-muted-foreground text-sm">
                {job.status === "completed" &&
                  job.updatedAt &&
                  t.status.completedTemplate.replace(
                    "{distance}",
                    formatRelativeTime(job.updatedAt),
                  )}
                {job.status === "failed" && t.status.failed}
                {isRunning && t.status.processing}
              </div>
            </div>
            <Badge
              variant={
                job.status === "completed"
                  ? "default"
                  : job.status === "failed"
                    ? "destructive"
                    : "secondary"
              }
            >
              {statusLabels[job.status]}
            </Badge>
          </div>
          {isRunning && <Progress value={jobProgress} className="mt-3" />}
          {showReportActions ? (
            <div className="mt-3 flex justify-end">
              <ReportActionMenu
                downloadHref={reportDownloadHref}
                onEmail={() => setIsEmailDialogOpen(true)}
                onPrint={handlePrintReportFallback}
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
            </div>
          ) : null}
        </div>
      )}

      {/* Matching Info */}
      <div className="text-muted-foreground text-sm">
        {trialsCount === 0 && t.matches.none}
        {trialsCount === 1 && t.matches.singular}
        {trialsCount > 1 &&
          t.matches.plural.replace("{count}", String(trialsCount))}
      </div>

      {/* Start/Rerun Matching */}
      {canManage && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="assessment-limit">{t.assessment.label}</Label>
            <Select
              value={String(assessmentLimit)}
              onValueChange={(v) => setAssessmentLimit(Number(v))}
            >
              <SelectTrigger id="assessment-limit" className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASSESSMENT_LIMIT_OPTIONS.map((limit) => (
                  <SelectItem key={limit} value={String(limit)}>
                    {t.assessment.optionTemplate
                      .replace("{count}", String(limit))
                      .replace("{s}", limit > 1 ? "s" : "")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">
              {t.assessment.description.replace(
                "{limit}",
                String(assessmentLimit),
              )}
            </p>
          </div>

          <Button
            onClick={handleStartMatching}
            disabled={isRunning || submitting}
          >
            {isRunning ? (
              <>
                <Loader2Icon className="me-2 size-4 animate-spin motion-reduce:animate-none" />
                {matchingButtons.running}
              </>
            ) : (
              <>
                <SparklesIcon className="me-2 size-4" />
                {job ? matchingButtons.rerun : matchingButtons.start}
              </>
            )}
          </Button>
        </div>
      )}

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

function TrialsList({
  trials,
  filters,
}: {
  trials: TrialMatch[];
  filters: TrialFilters;
}) {
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [decisionFilter, setDecisionFilter] = useState<string>("all");
  const [phaseFilter, setPhaseFilter] = useState<string>("all");
  const { dashboard, supportWorkspace } = useTranslations();
  const filterBar = dashboard.trials.filterBar;
  const emptyCopy = dashboard.trials.filters.empty;
  const supportCopy = supportWorkspace.trials;

  const filteredTrials = useMemo(() => {
    return trials.filter((trial) => {
      const countryMatches =
        countryFilter === "all" ||
        trial.recruitingCountries?.includes(countryFilter);
      if (!countryMatches) {
        return false;
      }
      if (decisionFilter !== "all" && trial.decision !== decisionFilter) {
        return false;
      }
      const trialPhase = normalizeTrialPhase(trial.phase);
      if (
        phaseFilter !== "all" &&
        trialPhase?.toLowerCase() !== phaseFilter.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
  }, [trials, countryFilter, decisionFilter, phaseFilter]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{supportCopy.cardTitle}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          {filters.countries.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="country-filter">{filterBar.country}</Label>
              <Select value={countryFilter} onValueChange={setCountryFilter}>
                <SelectTrigger id="country-filter" className="w-full sm:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{filterBar.all}</SelectItem>
                  {filters.countries.map((country) => (
                    <SelectItem key={country} value={country}>
                      {country}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {filters.decisions.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="decision-filter">{filterBar.decision}</Label>
              <Select value={decisionFilter} onValueChange={setDecisionFilter}>
                <SelectTrigger id="decision-filter" className="w-full sm:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{filterBar.all}</SelectItem>
                  {filters.decisions.map((decision) => (
                    <SelectItem key={decision} value={decision}>
                      {decision}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {filters.phases.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="phase-filter">{filterBar.phase}</Label>
              <Select value={phaseFilter} onValueChange={setPhaseFilter}>
                <SelectTrigger id="phase-filter" className="w-full sm:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{filterBar.all}</SelectItem>
                  {filters.phases.map((phase) => (
                    <SelectItem key={phase} value={phase}>
                      {phase}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {/* Trial Cards */}
        <div className="space-y-3">
          {filteredTrials.length === 0 && (
            <div className="text-center text-muted-foreground">{emptyCopy}</div>
          )}
          {filteredTrials.map((trial) => (
            <TrialCard key={trial.nctId} trial={trial} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function TrialCard({ trial }: { trial: TrialMatch }) {
  const normalizedPhase = normalizeTrialPhase(trial.phase);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <div className="font-medium">{trial.title}</div>
            <div className="text-muted-foreground text-sm">{trial.nctId}</div>
          </div>
          <div className="flex gap-2">
            {normalizedPhase && (
              <Badge variant="outline">{normalizedPhase}</Badge>
            )}
            {trial.decision && (
              <Badge
                variant={trial.decision === "match" ? "default" : "secondary"}
              >
                {trial.decision}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {trial.rationale && (
          <Markdown className="[&>*]:overflow-wrap-anywhere text-sm">
            {trial.rationale}
          </Markdown>
        )}
        {trial.location && (
          <div className="text-muted-foreground text-xs">
            <CompassIcon className="me-1 inline size-3" />
            {trial.location}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
