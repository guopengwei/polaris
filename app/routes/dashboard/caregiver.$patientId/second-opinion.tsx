import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { BookOpenCheckIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData, useRevalidator } from "react-router";
import { toast } from "sonner";
import { PageHeader } from "~/components/layout/page-header";
import { SecondOpinionProgressCard } from "~/components/patient/second-opinion/SecondOpinionProgressCard";
import { WorkspaceViewToggle } from "~/components/patient/workspace/workspace-view-toggle";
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
import { useAdaptivePolling } from "~/lib/hooks/use-adaptive-polling";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync";
import {
  type EffectiveAiLanguageResolution,
  resolveEffectiveAiLanguageResolution,
} from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  fetchGuidelineAnalyses,
  fetchGuidelineJobs,
  type GuidelineAnalysisView,
  type GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import { normalizeSecondOpinionReport } from "~/lib/second-opinion/report";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import { scheduleSecondOpinionJob } from "~/lib/services/second-opinion-worker.server";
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

type LoaderData = {
  patientId: string;
  patientAiLanguage: LanguageCode;
  supportAiLanguage: LanguageCode;
  analyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
  canManage: boolean;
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

  const [analyses, jobs] = await Promise.all([
    fetchGuidelineAnalyses(patientId, { language: patientAiLanguage }),
    fetchGuidelineJobs(patientId, { language: patientAiLanguage }),
  ]);

  return data<LoaderData>({
    patientId,
    patientAiLanguage,
    supportAiLanguage,
    analyses,
    jobs,
    canManage: context.canManage,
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

  return {
    language,
    requestLanguage: requestResolution.language,
    requestSource: requestResolution.source,
    storedPreference,
    effectiveSource: storedPreference ? "stored" : "default",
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
      console.error("Second opinion action missing env context", {
        error: runtimeError instanceof Error ? runtimeError.message : null,
      });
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
    if (!contextHash) {
      return data<ActionData>(
        {
          success: false,
          intent: "second-opinion",
          error: "missing_analysis_context",
        },
        { status: 400 },
      );
    }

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
        metadata: { contextHash, hasQuestion: !!question },
      },
      async () => {
        return await scheduleSecondOpinionJob(env, {
          patientId,
          guidelineId,
          userId: context.user.id,
          userRole: context.user.role,
          contextHash,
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
    if (error instanceof Response) {
      throw error;
    }
    console.error("Second opinion action error", error);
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
    analyses,
    jobs,
    canManage,
    patientId,
    patientAiLanguage,
    supportAiLanguage,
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
        description={t.cardDescription}
      />

      <Card>
        <CardContent>
          <SecondOpinionContent
            patientId={patientId}
            patientAiLanguage={patientAiLanguage}
            supportAiLanguage={supportAiLanguage}
            analyses={analyses}
            jobs={jobs}
            canManage={canManage}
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
  analyses,
  jobs,
  canManage,
}: {
  patientId: string;
  patientAiLanguage: LanguageCode;
  supportAiLanguage: LanguageCode;
  analyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
  canManage: boolean;
}) {
  const fetcher = useFetcher<ActionData>();
  const revalidator = useRevalidator();
  const { language } = useI18n();
  const translations = useTranslations();
  const t = translations.supportWorkspace.secondOpinion;
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(
    analyses[0]?.id ?? null,
  );
  const [question, setQuestion] = useState("");
  const analysisDateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(language, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return new Intl.DateTimeFormat("en", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }
  }, [language]);

  const selectedAnalysis = useMemo(
    () => analyses.find((a) => a.id === selectedAnalysisId) ?? null,
    [analyses, selectedAnalysisId],
  );

  const latestOpinion = useMemo(() => {
    if (!selectedAnalysis) return null;
    return selectedAnalysis.secondOpinions[0] ?? null;
  }, [selectedAnalysis]);

  // Find active or most recent second opinion job for selected analysis
  const relevantJob = useMemo(() => {
    if (!selectedAnalysis) return null;
    const filtered = jobs.filter((j) => {
      if (j.type !== "second-opinion") return false;
      if (j.guidelineId !== selectedAnalysis.guidelineId) return false;
      // Scope jobs to the selected analysis snapshot when available.
      if (
        selectedAnalysis.contextHash &&
        j.contextHash !== selectedAnalysis.contextHash
      ) {
        return false;
      }
      return true;
    });
    // First try to find active job
    const active = filtered.find(
      (j) => j.status === "queued" || j.status === "processing",
    );
    if (active) return active;
    // Otherwise return most recent completed job (fallback to latest attempt).
    return (
      filtered.find((j) => j.status === "completed") ?? filtered.at(0) ?? null
    );
  }, [jobs, selectedAnalysis]);

  const pendingJobs = useMemo(() => {
    if (!relevantJob) return [];
    if (
      relevantJob.status !== "queued" &&
      relevantJob.status !== "processing"
    ) {
      return [];
    }
    return [relevantJob];
  }, [relevantJob]);

  useAdaptivePolling({
    pendingItems: pendingJobs,
    poll: () => revalidator.revalidate(),
    isEnabled: pendingJobs.length > 0,
  });

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data) {
      if (fetcher.data.success) {
        if (fetcher.data.cached) {
          toast.info(t.toasts.alreadyLatest);
        } else {
          toast.success(t.toasts.started);
          revalidator.revalidate();
        }
        setQuestion("");
      } else {
        const errorCode = fetcher.data.error;
        const errorMessage =
          (errorCode && t.errors[errorCode as keyof typeof t.errors]) ||
          fetcher.data.message ||
          t.toasts.failed;
        toast.error(errorMessage);
      }
    }
  }, [fetcher.state, fetcher.data, revalidator, t]);

  if (analyses.length === 0) {
    return <div className="text-muted-foreground">{t.messages.noAnalyses}</div>;
  }

  const handleGenerate = () => {
    if (!selectedAnalysis || !canManage) return;
    const formData = new FormData();
    formData.append("intent", "second-opinion");
    formData.append("guidelineId", selectedAnalysis.guidelineId);
    formData.append("contextHash", selectedAnalysis.contextHash);
    if (question.trim()) {
      formData.append("question", question.trim());
    }
    fetcher.submit(formData, { method: "post" });
  };

  // Show progress if there's an active job
  if (
    relevantJob &&
    selectedAnalysis &&
    (relevantJob.status === "queued" || relevantJob.status === "processing")
  ) {
    return (
      <SecondOpinionProgressCard
        job={relevantJob}
        guidelineId={selectedAnalysis.guidelineId}
      />
    );
  }

  // Show completed report
  if (
    selectedAnalysis &&
    (latestOpinion || relevantJob?.status === "completed")
  ) {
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
    return (
      <SecondOpinionReport
        patientId={patientId}
        patientAiLanguage={patientAiLanguage}
        supportAiLanguage={supportAiLanguage}
        reportId={reportId}
        report={normalizedReport}
        analysis={selectedAnalysis}
      />
    );
  }

  // Show generation form
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <label
            htmlFor="guideline-analysis-select"
            className="mb-2 block font-medium text-sm"
          >
            {t.form.analysisLabel}
          </label>
          <select
            id="guideline-analysis-select"
            className="w-full rounded-md border border-input bg-background px-3 py-2"
            value={selectedAnalysisId ?? ""}
            onChange={(e) => setSelectedAnalysisId(e.target.value)}
          >
            {analyses.map((analysis) => (
              <option key={analysis.id} value={analysis.id}>
                {analysis.guidelineId} -{" "}
                {analysis.generatedAt
                  ? (() => {
                      const parsed = parseIsoDateTime(analysis.generatedAt);
                      return parsed
                        ? analysisDateFormatter.format(parsed)
                        : analysis.generatedAt;
                    })()
                  : t.form.notAvailable}
              </option>
            ))}
          </select>
        </div>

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
            disabled={!selectedAnalysis || fetcher.state !== "idle"}
          >
            {t.actions.generate}
          </Button>
        )}
      </div>

      {!canManage && (
        <p className="text-muted-foreground text-sm">
          {t.messages.manageRequired}
        </p>
      )}
    </div>
  );
}

function SecondOpinionReport({
  patientId,
  patientAiLanguage,
  supportAiLanguage,
  reportId,
  report,
  analysis,
}: {
  patientId: string;
  patientAiLanguage: LanguageCode;
  supportAiLanguage: LanguageCode;
  reportId: string | null;
  report: SecondOpinionPayload;
  analysis: GuidelineAnalysisView;
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [displayLanguageMode, setDisplayLanguageMode] = useState<
    "patient" | "my"
  >("patient");
  const translationFetcher = useFetcher<SupportAiReportTranslationResponse>();
  const [translatedByReportId, setTranslatedByReportId] = useState<
    Record<string, SecondOpinionPayload>
  >({});
  const translations = useTranslations();
  const t = translations.supportWorkspace.secondOpinion;
  const tabs = translations.dashboard.secondOpinionPage.tabs;

  const canTranslateForDisplay =
    Boolean(reportId) && patientAiLanguage !== supportAiLanguage;
  const translatedReport = reportId
    ? translatedByReportId[reportId]
    : undefined;
  const shouldUseTranslated =
    displayLanguageMode === "my" && canTranslateForDisplay;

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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-lg">{t.report.title}</h3>
          <p className="text-muted-foreground text-sm">
            {t.report.subtitleTemplate.replace(
              "{guideline}",
              analysis.guidelineId,
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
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
        </div>
      </div>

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
    return isRecord(report) ? (report as SecondOpinionPayload) : null;
  }
  return result as SecondOpinionPayload;
}
