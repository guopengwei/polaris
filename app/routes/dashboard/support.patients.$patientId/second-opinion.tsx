import { getRuntimeEnv } from "@workers/shared/bindings";
import { BookOpenCheckIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData, useRevalidator } from "react-router";
import { toast } from "sonner";
import { PageHeader } from "~/components/layout/page-header";
import { SecondOpinionProgressCard } from "~/components/patient/second-opinion/SecondOpinionProgressCard";
import { WorkspaceViewToggle } from "~/components/patient/workspace/workspace-view-toggle";
import { DeferredAnalysisReportWorkspace as VersionedAnalysisReportWorkspace } from "~/components/reports/deferred-analysis-report-workspace";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { ActionPlanTab } from "~/components/second-opinion/ActionPlanTab";
import { CandidAssessmentTab } from "~/components/second-opinion/CandidAssessmentTab";
import { CriticalIssuesTab } from "~/components/second-opinion/CriticalIssuesTab";
import { DiagnosticReviewTab } from "~/components/second-opinion/DiagnosticReviewTab";
import { ExecutiveSummaryTab } from "~/components/second-opinion/ExecutiveSummaryTab";
import { TreatmentOptionsTab } from "~/components/second-opinion/TreatmentOptionsTab";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Textarea } from "~/components/ui/textarea";
import { useAuthUser } from "~/hooks/use-auth-user";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { consumeFetcherDataOnce } from "~/lib/fetcher/consume-fetcher-data-once";
import { queuedJobInterval } from "~/lib/hooks/use-foreground-task";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useSupportObservation } from "~/lib/hooks/use-support-observation";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import {
  type EffectiveAiLanguageResolution,
  resolveEffectiveAiLanguageResolution,
} from "~/lib/i18n/effective-language.server";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import {
  resolveLanguagePreference,
  resolveRequestLanguage,
} from "~/lib/i18n/server";
import type { LanguageCode } from "~/lib/i18n/types";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { createLogger } from "~/lib/observability/logger";
import type {
  SecondOpinionJobView,
  SecondOpinionReportView,
} from "~/lib/queries/second-opinion.server";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import type { SecondOpinionPayload } from "~/lib/second-opinion/contract";
import { normalizeSecondOpinionPayload } from "~/lib/second-opinion/contract";
import { normalizeSecondOpinionReport } from "~/lib/second-opinion/report";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import { scheduleSecondOpinionJob } from "~/lib/services/second-opinion-worker.server";
import { getSupportSecondOpinionView } from "~/lib/services/support-second-opinion-observation.server";
import {
  ensureFeatureAccess,
  withAuditLog,
} from "~/lib/services/support-workspace-features.server";
import {
  getUserLanguage,
  getUserLanguagePreference,
} from "~/lib/services/user-language.server";
import { parseFormString } from "~/lib/utils";
import type { SupportAiReportTranslationResponse } from "~/routes/api/support.translate-ai-report";

const logger = /* @__PURE__ */ createLogger(
  "dashboard.support.patients.$patientId.second-opinion",
);

type LoaderData = {
  patientId: string;
  patientAiLanguage: LanguageCode;
  supportAiLanguage: LanguageCode;
  reports: SecondOpinionReportView[];
  jobs: SecondOpinionJobView[];
  conditionLabel: string | null;
  latestSnapshotHash: string | null;
  signature: string;
  canManage: boolean;
  analysisReportV2Enabled: boolean;
};

type ActionData =
  | {
      success: true;
      intent: "second-opinion";
      guidelineId: string;
      jobId?: string;
      cached?: boolean;
    }
  | {
      success: false;
      intent?: string;
      error: string;
      message?: string;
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
    feature: "second-opinion",
    requireManage: false,
  });

  // Log workspace view
  await logWorkspaceView({
    actorId: context.user.id,
    patientId,
    tab: "second-opinion",
  });

  const [patientLanguageResolution, supportLanguageResolution] =
    await Promise.all([
      resolveSupportPatientAiLanguage(request, patientId),
      resolveEffectiveAiLanguageResolution({ request, user: context.user }),
    ]);
  const patientAiLanguage = patientLanguageResolution.language;
  const supportAiLanguage = supportLanguageResolution.language;
  let runtimeEnv: Env | undefined;
  try {
    runtimeEnv = getRuntimeEnv();
  } catch {
    runtimeEnv = undefined;
  }

  const view = await getSupportSecondOpinionView(
    patientId,
    patientAiLanguage,
    context.canManage,
  );

  return data<LoaderData>({
    patientId,
    patientAiLanguage,
    supportAiLanguage,
    ...view,
    canManage: context.canManage,
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      runtimeEnv ?? {},
      "second_opinion",
    ),
  });
}

function parseIsoDateTime(value: string) {
  const dateOnlyMatch = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]) - 1;
    const day = Number(dateOnlyMatch[3]);
    const date = new Date(year, month, day);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : new Date(timestamp);
}

async function resolveSupportPatientAiLanguage(
  request: Request,
  patientId: string,
): Promise<EffectiveAiLanguageResolution> {
  const [requestResolution, storedPreference, language] = await Promise.all([
    resolveRequestLanguage(request),
    getUserLanguagePreference(patientId),
    getUserLanguage(patientId),
  ]);
  const effectiveSource = storedPreference ? "stored" : "default";

  return {
    ...resolveLanguagePreference(language, effectiveSource),
    requestLanguage: requestResolution.effectiveLanguage,
    requestSource: requestResolution.source,
    storedPreference,
    effectiveSource,
  };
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

  try {
    // Require manage permission to generate second opinions
    const context = await ensureFeatureAccess({
      request,
      patientId,
      feature: "second-opinion",
      requireManage: true,
    });

    let env: Env | undefined;
    try {
      env = getRuntimeEnv();
    } catch (runtimeError) {
      logger.error(
        "Second opinion action missing env context",
        undefined,
        runtimeError,
      );
      return data<ActionData>(
        {
          success: false,
          error: "server_config",
        },
        { status: 500 },
      );
    }

    const languageResolution = await resolveSupportPatientAiLanguage(
      request,
      patientId,
    );
    recordAiLanguageResolution({
      env,
      feature: "second-opinion.support",
      userRole: context.user.role,
      resolution: languageResolution,
    });
    const requestLanguage = languageResolution.language;
    const formData = await request.formData();
    const intent = formData.get("intent");

    if (intent !== "second-opinion") {
      return data<ActionData>(
        { success: false, error: "unknown_intent" },
        { status: 400 },
      );
    }

    const guidelineId = parseFormString(formData.get("guidelineId"));
    if (!guidelineId) {
      return data<ActionData>(
        {
          success: false,
          intent: "second-opinion",
          error: "missing_guideline",
        },
        { status: 400 },
      );
    }

    const contextHash = parseFormString(formData.get("contextHash"));

    const question = parseFormString(formData.get("question"));
    const questions = question ? [question] : undefined;

    if (!env) {
      return data<ActionData>(
        {
          success: false,
          error: "server_config",
        },
        { status: 500 },
      );
    }

    const job = await withAuditLog(
      {
        context,
        action: "trigger_second_opinion",
        resourceType: "second_opinion",
        resourceId: guidelineId,
        metadata: {
          contextHash: contextHash ?? null,
          hasQuestion: !!question,
        },
      },
      async () => {
        return await scheduleSecondOpinionJob(env, {
          patientId,
          guidelineId,
          userId: context.user.id,
          userRole: context.user.role,
          contextHash: contextHash ?? undefined,
          questions,
          force: formData.get("force") === "1",
          language: requestLanguage,
        });
      },
    );

    return data<ActionData>({
      success: true,
      intent: "second-opinion",
      guidelineId,
      jobId: job.jobId ?? undefined,
      cached: job.cached ?? false,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "condition_confirmation_required"
    )
      return data<ActionData>(
        {
          success: false,
          intent: "second-opinion",
          error: "missing_guideline",
        },
        { status: 409 },
      );

    if (error instanceof Response) {
      throw error;
    }
    logger.error("Second opinion action error", undefined, error);
    return data<ActionData>(
      {
        success: false,
        error: "unexpected_error",
        message: error instanceof Error ? error.message : undefined,
      },
      { status: 500 },
    );
  }
}

export default function SupportPatientSecondOpinionRoute() {
  const {
    reports,
    jobs,
    conditionLabel,
    latestSnapshotHash,
    canManage,
    patientId,
    patientAiLanguage,
    supportAiLanguage,
    analysisReportV2Enabled,
    signature,
  } = useLoaderData<typeof loader>();
  const translations = useTranslations();
  const t = translations.supportWorkspace.secondOpinion;

  return (
    <div className="space-y-6">
      {!canManage && (
        <Alert>
          <AlertTitle>{t.viewOnly.title}</AlertTitle>
          <AlertDescription>{t.viewOnly.description}</AlertDescription>
        </Alert>
      )}

      <PageHeader
        as="h2"
        size="md"
        title={
          <span className="inline-flex items-center gap-2">
            <BookOpenCheckIcon className="size-5" aria-hidden />
            {t.cardTitle}
          </span>
        }
        description={translations.dashboard.secondOpinionPage.description}
      />

      <Card>
        <CardContent>
          <SecondOpinionContent
            patientId={patientId}
            patientAiLanguage={patientAiLanguage}
            supportAiLanguage={supportAiLanguage}
            reports={reports}
            jobs={jobs}
            conditionLabel={conditionLabel}
            latestSnapshotHash={latestSnapshotHash}
            signature={signature}
            canManage={canManage}
            analysisReportV2Enabled={analysisReportV2Enabled}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function SecondOpinionContent({
  patientId,
  patientAiLanguage,
  supportAiLanguage,
  reports,
  jobs,
  conditionLabel,
  latestSnapshotHash,
  canManage,
  analysisReportV2Enabled,
  signature,
}: {
  patientId: string;
  patientAiLanguage: LanguageCode;
  supportAiLanguage: LanguageCode;
  reports: SecondOpinionReportView[];
  jobs: SecondOpinionJobView[];
  conditionLabel: string | null;
  latestSnapshotHash: string | null;
  signature: string;
  canManage: boolean;
  analysisReportV2Enabled: boolean;
}) {
  const fetcher = useFetcher<ActionData>({
    key: `support-second-opinion-${patientId}`,
  });
  const revalidator = useRevalidator();
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);
  const translations = useTranslations();
  const t = translations.supportWorkspace.secondOpinion;
  const [selectedReportId, setSelectedReportId] = useState<string | null>(
    reports[0]?.id ?? null,
  );
  const [question, setQuestion] = useState("");

  useEffect(() => {
    if (reports.length === 0) {
      if (selectedReportId !== null) {
        setSelectedReportId(null);
      }
      return;
    }

    const hasSelection = selectedReportId
      ? reports.some((entry) => entry.id === selectedReportId)
      : false;

    if (!hasSelection) {
      setSelectedReportId(reports[0]?.id ?? null);
    }
  }, [reports, selectedReportId]);

  const analysisDateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return new Intl.DateTimeFormat(getIntlLocaleTag(undefined), {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }
  }, [localeTag]);

  const selectedReport = useMemo(
    () => reports.find((entry) => entry.id === selectedReportId) ?? null,
    [reports, selectedReportId],
  );

  const conditionForRequest = conditionLabel;
  const targetContextHash = latestSnapshotHash;
  const latestOpinion =
    selectedReport?.status === "completed" ? selectedReport : null;

  // Find active or most recent second opinion job for selected report context.
  const relevantJob = useMemo(() => {
    if (!conditionForRequest) {
      return jobs[0] ?? null;
    }
    const filtered = jobs.filter((j) => {
      if (j.guidelineId !== conditionForRequest) return false;
      if (targetContextHash && j.contextHash !== targetContextHash) {
        return false;
      }
      return true;
    });
    // First try to find active job
    const active = filtered.find((j) =>
      isActiveOrPendingLlmJobStatus(j.status),
    );
    if (active) return active;
    // Otherwise return most recent completed job (fallback to latest attempt).
    return (
      filtered.find((j) => j.status === "completed") ?? filtered.at(0) ?? null
    );
  }, [jobs, targetContextHash, conditionForRequest]);

  useSupportObservation(
    "/api/poll/support-second-opinion?" + new URLSearchParams({ patientId }),
    signature,
    relevantJob && isActiveOrPendingLlmJobStatus(relevantJob.status)
      ? (queuedJobInterval([relevantJob]) ?? 8000)
      : 15000,
    revalidator.revalidate,
  );

  const lastDataRef = useRef({ current: fetcher.data, scope: patientId });
  useEffect(() => {
    const completed = consumeFetcherDataOnce(
      fetcher.state,
      fetcher.data,
      lastDataRef.current,
      patientId,
    );
    if (!completed) return;
    if (completed.success) {
      if (completed.cached) {
        toast.info(t.toasts.alreadyLatest);
      } else {
        toast.success(t.toasts.started);
        revalidator.revalidate();
      }
      setQuestion("");
    } else {
      const errorCode = completed.error;
      const errorMessage =
        (errorCode && t.errors[errorCode as keyof typeof t.errors]) ||
        completed.message ||
        t.toasts.failed;
      toast.error(errorMessage);
    }
  }, [patientId, fetcher.state, fetcher.data, revalidator, t]);

  const handleGenerate = () => {
    if (!conditionForRequest || !canManage) return;
    const formData = new FormData();
    formData.append("intent", "second-opinion");
    formData.append("guidelineId", conditionForRequest);
    if (targetContextHash) {
      formData.append("contextHash", targetContextHash);
    }
    if (question.trim()) {
      formData.append("question", question.trim());
    }
    fetcher.submit(formData, { method: "post" });
  };

  let progress: React.ReactNode = null;
  let reportWorkspace: React.ReactNode = null;
  // Progress is independent of the deliberately selected history item.
  if (relevantJob && isActiveOrPendingLlmJobStatus(relevantJob.status)) {
    progress = (
      <SecondOpinionProgressCard
        job={relevantJob}
        guidelineId={
          conditionForRequest ?? relevantJob.guidelineId ?? t.form.notAvailable
        }
      />
    );
  }

  // Show completed report
  if (selectedReport && selectedReport.status === "completed") {
    const jobPayload = extractSecondOpinionPayloadFromJobResult(
      relevantJob?.result,
    );
    const opinionPayload = latestOpinion?.report ?? null;
    const reportPayload = opinionPayload ?? jobPayload;
    const normalizedReport = normalizeSecondOpinionReport(
      reportPayload,
      translations.dashboard.secondOpinionPage.report.fallback,
    );
    const reportId = latestOpinion?.id ?? null;
    const reportView = (
      <SecondOpinionReport
        patientId={patientId}
        patientAiLanguage={patientAiLanguage}
        supportAiLanguage={supportAiLanguage}
        reportId={reportId}
        report={normalizedReport}
        reportRecord={selectedReport}
      />
    );
    const embeddedReportView = (
      <SecondOpinionReport
        patientId={patientId}
        patientAiLanguage={patientAiLanguage}
        supportAiLanguage={supportAiLanguage}
        reportId={reportId}
        report={normalizedReport}
        reportRecord={selectedReport}
        embeddedInWorkspace
      />
    );
    reportWorkspace = (
      <VersionedAnalysisReportWorkspace
        headingLevel="h2"
        enabled={analysisReportV2Enabled}
        artifact={{
          id: selectedReport.id,
          engine: "second_opinion",
          promptVersion: selectedReport.promptVersion,
          schemaVersion: selectedReport.schemaVersion,
          reportManifest: selectedReport.reportManifest,
        }}
        legacyViewer={reportView}
        title={t.report.title}
        defaultView="clinical"
        productSections={[
          {
            id: "clinical-report",
            title: t.report.title,
            content: embeddedReportView,
            clinicalOnly: true,
            showTitle: false,
          },
        ]}
      />
    );
  }

  // Show generation form
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {reports.length > 0 ? (
          <div>
            <label
              htmlFor="second-opinion-report-select"
              className="mb-2 block font-medium text-sm"
            >
              {t.report.title}
            </label>
            <select
              id="second-opinion-report-select"
              className="w-full rounded-md border border-input bg-background px-3 py-2"
              value={selectedReportId ?? ""}
              onChange={(e) => setSelectedReportId(e.target.value)}
            >
              {reports.map((report) => (
                <option key={report.id} value={report.id}>
                  {report.guidelineId} -{" "}
                  {report.generatedAt
                    ? (() => {
                        const parsed = parseIsoDateTime(report.generatedAt);
                        return parsed
                          ? analysisDateFormatter.format(parsed)
                          : report.generatedAt;
                      })()
                    : t.form.notAvailable}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div>
          <label
            htmlFor="optional-question-textarea"
            className="mb-2 block font-medium text-sm"
          >
            {t.form.questionLabel}
          </label>
          <Textarea
            id="optional-question-textarea"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t.form.questionPlaceholder}
            className="min-h-24"
            disabled={!canManage}
          />
        </div>

        {canManage && (
          <Button
            onClick={handleGenerate}
            disabled={!conditionForRequest || fetcher.state !== "idle"}
          >
            {t.actions.generate}
          </Button>
        )}

        {!conditionForRequest && (
          <p className="text-muted-foreground text-sm">
            {t.errors.missing_guideline}
          </p>
        )}
      </div>

      {!canManage && (
        <p className="text-muted-foreground text-sm">
          {t.messages.manageRequired}
        </p>
      )}
      {progress}
      {reportWorkspace}
    </div>
  );
}

function SecondOpinionReport({
  patientId,
  patientAiLanguage,
  supportAiLanguage,
  reportId,
  report,
  reportRecord,
  embeddedInWorkspace = false,
}: {
  patientId: string;
  patientAiLanguage: LanguageCode;
  supportAiLanguage: LanguageCode;
  reportId: string | null;
  report: SecondOpinionPayload;
  reportRecord: SecondOpinionReportView;
  embeddedInWorkspace?: boolean;
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [displayLanguageMode, setDisplayLanguageMode] = useState<
    "patient" | "my"
  >("patient");
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const translationFetcher = useFetcher<SupportAiReportTranslationResponse>();
  const [translatedByReportId, setTranslatedByReportId] = useState<
    Record<string, SecondOpinionPayload>
  >({});
  const { user } = useAuthUser();
  const translations = useTranslations();
  const t = translations.supportWorkspace.secondOpinion;
  const reportPdfActions = translations.common.reportPdfActions;
  const tabs = translations.dashboard.secondOpinionPage.tabs;
  const pdfState = resolveReportPdfState({
    reportStatus: reportRecord.status,
    pdfKey: reportRecord.pdfKey,
  });
  const isPdfReady = pdfState === "ready";
  const isPdfFailed = pdfState === "failed";
  const isPdfGenerating = pdfState === "generating";
  const reportDownloadHref = buildReportPdfDownloadPath(
    "second-opinion",
    reportRecord.id,
  );
  const reportEmailEndpoint = buildReportPdfEmailPath(
    "second-opinion",
    reportRecord.id,
  );

  const canTranslateForDisplay =
    Boolean(reportId) && patientAiLanguage !== supportAiLanguage;
  const translatedReport = reportId
    ? translatedByReportId[reportId]
    : undefined;
  const shouldUseTranslated =
    displayLanguageMode === "my" && canTranslateForDisplay;

  useReportPdfPolling({
    reportType: "second-opinion",
    reportId: reportRecord.id,
    reportStatus: reportRecord.status,
    pdfKey: reportRecord.pdfKey,
  });

  useEffect(() => {
    const payload = translationFetcher.data;
    if (!payload) return;

    if (!payload.ok) {
      toast.error(t.languageToggle.errors.translationFailed);
      setDisplayLanguageMode("patient");
      return;
    }

    if (payload.artifactType !== "second_opinion") {
      return;
    }

    setTranslatedByReportId((prev) => ({
      ...prev,
      [payload.artifactId]: payload.translated as SecondOpinionPayload,
    }));
  }, [translationFetcher.data, t.languageToggle.errors.translationFailed]);

  useEffect(() => {
    if (!shouldUseTranslated) return;
    if (!reportId) return;
    if (translatedReport) return;
    if (translationFetcher.state !== "idle") return;

    translationFetcher.submit(
      JSON.stringify({
        patientId,
        artifactType: "second_opinion",
        artifactId: reportId,
      }),
      {
        method: "POST",
        action: "/api/support/translate-ai-report",
        encType: "application/json",
      },
    );
  }, [
    patientId,
    reportId,
    shouldUseTranslated,
    translatedReport,
    translationFetcher,
  ]);

  const resolvedReport = normalizeSecondOpinionReport(
    shouldUseTranslated ? (translatedReport ?? report) : report,
    translations.dashboard.secondOpinionPage.report.fallback,
  );

  const handlePrintReport = () => {
    if (typeof window === "undefined") return;
    window.setTimeout(() => window.print(), 0);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          {!embeddedInWorkspace ? (
            <h3 className="font-semibold text-lg">{t.report.title}</h3>
          ) : null}
          <p className="text-muted-foreground text-sm">
            {reportRecord.guidelineId}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 print:hidden">
          {canTranslateForDisplay ? (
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
          ) : null}
          <Badge>{t.report.badge}</Badge>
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
        </div>
      </div>

      {shouldUseTranslated && translatedReport ? (
        <p className="rounded-md border bg-muted/50 px-3 py-2 text-muted-foreground text-sm">
          {t.languageToggle.automatedNotice}
        </p>
      ) : null}

      {shouldUseTranslated && !translatedReport ? (
        <div className="text-muted-foreground text-sm">
          {t.languageToggle.translating}
        </div>
      ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="border-b bg-muted/5 px-4 py-3">
            <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-2 overflow-x-auto bg-transparent p-0">
              <TabsTrigger
                value="overview"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {tabs.overview}
              </TabsTrigger>
              <TabsTrigger
                value="critical"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {tabs.critical}
              </TabsTrigger>
              <TabsTrigger
                value="diagnosis"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {tabs.diagnosis}
              </TabsTrigger>
              <TabsTrigger
                value="treatment"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {tabs.treatment}
              </TabsTrigger>
              <TabsTrigger
                value="candid"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {tabs.candid}
              </TabsTrigger>
              <TabsTrigger
                value="actions"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {tabs.actions}
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="overview" className="mt-4">
            <ExecutiveSummaryTab report={resolvedReport} />
          </TabsContent>
          <TabsContent value="critical" className="mt-4">
            <CriticalIssuesTab report={resolvedReport} />
          </TabsContent>
          <TabsContent value="diagnosis" className="mt-4">
            <DiagnosticReviewTab report={resolvedReport} />
          </TabsContent>
          <TabsContent value="treatment" className="mt-4">
            <TreatmentOptionsTab report={resolvedReport} />
          </TabsContent>
          <TabsContent value="candid" className="mt-4">
            <CandidAssessmentTab report={resolvedReport} />
          </TabsContent>
          <TabsContent value="actions" className="mt-4">
            <ActionPlanTab report={resolvedReport} />
          </TabsContent>
        </Tabs>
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function extractSecondOpinionPayloadFromJobResult(
  result: unknown,
): SecondOpinionPayload | null {
  if (!isRecord(result)) return null;
  // Worker jobs typically serialize the full opinion envelope with a `report`
  // field. Support the legacy shape where the payload may have been stored
  // directly as the job result.
  if ("report" in result) {
    const report = (result as { report?: unknown }).report;
    return normalizeSecondOpinionPayload(report);
  }
  return normalizeSecondOpinionPayload(result);
}
