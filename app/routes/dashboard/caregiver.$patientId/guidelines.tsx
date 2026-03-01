import type { GuidelineAnalysisPayload } from "@workers/guideline/types";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { BookOpenCheckIcon, SparklesIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData, useRevalidator } from "react-router";
import { toast } from "sonner";
import { DiagnosisTab } from "~/components/guideline/DiagnosisTab";
import { DoctorQuestionsTab } from "~/components/guideline/DoctorQuestionsTab";
import { ExecutiveSummaryTab } from "~/components/guideline/ExecutiveSummaryTab";
import { HolisticCareTab } from "~/components/guideline/HolisticCareTab";
import { ToxicityTab } from "~/components/guideline/ToxicityTab";
import { TreatmentStrategyTab } from "~/components/guideline/TreatmentStrategyTab";
import { PageHeader } from "~/components/layout/page-header";
import { GuidelineAnalysisProgressCard } from "~/components/patient/guideline/GuidelineAnalysisProgressCard";
import { WorkspaceViewToggle } from "~/components/patient/workspace/workspace-view-toggle";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "~/components/ui/responsive-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { useAuthUser } from "~/hooks/use-auth-user";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { db } from "~/lib/database/db.server";
import { userGuidelineSelections } from "~/lib/database/schema";
import type {
  NccnGuidelineSummary,
  NccnGuidelineView,
} from "~/lib/guidelines/nccn-data.server";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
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
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import {
  scheduleGuidelineAnalysisJob,
  scheduleGuidelineRecommendationJob,
} from "~/lib/services/guideline-worker.server";
import {
  ensureFeatureAccess,
  withAuditLog,
} from "~/lib/services/support-workspace-features.server";
import {
  getUserLanguage,
  getUserLanguagePreference,
} from "~/lib/services/user-language.server";
import type { SupportAiReportTranslationResponse } from "~/routes/api/support.translate-ai-report";

type LoaderData = {
  patientId: string;
  patientAiLanguage: LanguageCode;
  supportAiLanguage: LanguageCode;
  selectedGuidelineId: string | null;
  selectedGuidelineReference: NccnGuidelineView | null;
  currentAnalysis: GuidelineAnalysisView | null;
  allAnalyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
  canManage: boolean;
  guidelineSummaries: NccnGuidelineSummary[];
};

type ActionData =
  | {
      success: true;
      intent: "get-suggestions";
      recommendations: GuidelineRecommendation[];
      jobId?: string;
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
    }
  | {
      success: false;
      intent?: string;
      error: string;
    };

type GuidelineRecommendation = {
  guidelineId: string;
  rationale: string;
  confidence: number;
};

const _GUIDELINES_ROUTE = "/dashboard/guidelines" as const;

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
    feature: "guidelines",
    requireManage: false,
  });

  // Log workspace view
  await logWorkspaceView({
    actorId: context.user.id,
    patientId,
    tab: "guidelines",
  });

  const [patientLanguageResolution, supportLanguageResolution] =
    await Promise.all([
      resolveSupportPatientAiLanguage(request, patientId),
      resolveEffectiveAiLanguageResolution({ request, user: context.user }),
    ]);
  const patientAiLanguage = patientLanguageResolution.language;
  const supportAiLanguage = supportLanguageResolution.language;

  // Get patient's selected guideline
  const selection = await db
    .select()
    .from(userGuidelineSelections)
    .where(eq(userGuidelineSelections.patientId, patientId))
    .limit(1);

  const selectedGuidelineId = selection[0]?.selectedGuidelineId ?? null;

  // Get all analyses and jobs for this patient
  const allAnalyses = await fetchGuidelineAnalyses(patientId, {
    language: patientAiLanguage,
  });
  const jobs = await fetchGuidelineJobs(patientId, {
    language: patientAiLanguage,
  });

  // Get current analysis for selected guideline
  const currentAnalysis = selectedGuidelineId
    ? (allAnalyses.find((a) => a.guidelineId === selectedGuidelineId) ?? null)
    : null;

  const { getNccnGuidelineReference, getNccnGuidelineSummaries } = await import(
    "~/lib/guidelines/nccn.server"
  );
  const guidelineSummaries = getNccnGuidelineSummaries();
  const selectedGuidelineReference = selectedGuidelineId
    ? getNccnGuidelineReference(selectedGuidelineId)
    : null;

  return data<LoaderData>({
    patientId,
    patientAiLanguage,
    supportAiLanguage,
    selectedGuidelineId,
    selectedGuidelineReference,
    currentAnalysis,
    allAnalyses,
    jobs,
    canManage: context.canManage,
    guidelineSummaries,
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

  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);

  try {
    const env = getRuntimeEnv();
    const formData = await request.formData();
    const intent = formData.get("intent");

    if (intent === "get-suggestions") {
      // Require manage permission to trigger AI jobs
      const context = await ensureFeatureAccess({
        request,
        patientId,
        feature: "guidelines",
        requireManage: true,
      });

      try {
        const languageResolution = await resolveSupportPatientAiLanguage(
          request,
          patientId,
        );
        recordAiLanguageResolution({
          env,
          feature: "guidelines.recommendation.support",
          userRole: context.user.role,
          resolution: languageResolution,
        });
        const language = languageResolution.language;
        const result = await withAuditLog(
          {
            context,
            action: "trigger_guideline_recommendation",
            resourceType: "guideline",
            metadata: { language },
          },
          async () => {
            return await scheduleGuidelineRecommendationJob(env, {
              patientId,
              userId: context.user.id,
              userRole: context.user.role,
              language,
            });
          },
        );

        if (result.cached && result.result) {
          const cachedRecommendations = extractRecommendationResultsFromPayload(
            result.result,
          );
          return data<ActionData>({
            success: true,
            intent: "get-suggestions",
            recommendations: cachedRecommendations,
            jobId: result.jobId,
          });
        }

        return data<ActionData>({
          success: true,
          intent: "get-suggestions",
          recommendations: [],
          jobId: result.jobId,
        });
      } catch (_error) {
        const message =
          _error instanceof Error ? _error.message : "unknown_error";
        const isSnapshotError =
          message.includes("snapshot_missing") ||
          message.includes("context snapshot");
        return data<ActionData>(
          {
            success: false,
            intent: "get-suggestions",
            error: isSnapshotError
              ? uiCopy.dashboard.guidelines.selection.dialog
                  .snapshotMissingError
              : uiCopy.dashboard.guidelines.selection.dialog.genericError,
          },
          { status: 500 },
        );
      }
    }

    if (intent === "select-guideline") {
      // Require manage permission to select guideline
      const context = await ensureFeatureAccess({
        request,
        patientId,
        feature: "guidelines",
        requireManage: true,
      });

      const guidelineId = parseString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          {
            success: false,
            intent: "select-guideline",
            error: "missing_guideline",
          },
          { status: 400 },
        );
      }

      await withAuditLog(
        {
          context,
          action: "select_guideline",
          resourceType: "guideline",
          resourceId: guidelineId,
        },
        async () => {
          const now = new Date();
          await db
            .insert(userGuidelineSelections)
            .values({
              patientId,
              selectedGuidelineId: guidelineId,
              selectedAt: now,
              updatedAt: now,
            })
            .onConflictDoUpdate({
              target: [userGuidelineSelections.patientId],
              set: {
                selectedGuidelineId: guidelineId,
                selectedAt: now,
                updatedAt: now,
              },
            });
        },
      );

      return data<ActionData>({
        success: true,
        intent: "select-guideline",
        guidelineId,
      });
    }

    if (intent === "run-analysis") {
      // Require manage permission to run analysis
      const context = await ensureFeatureAccess({
        request,
        patientId,
        feature: "guidelines",
        requireManage: true,
      });

      const guidelineId = parseString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          {
            success: false,
            intent: "run-analysis",
            error: "missing_guideline",
          },
          { status: 400 },
        );
      }

      const languageResolution = await resolveSupportPatientAiLanguage(
        request,
        patientId,
      );
      recordAiLanguageResolution({
        env,
        feature: "guidelines.analysis.support",
        userRole: context.user.role,
        resolution: languageResolution,
      });
      const language = languageResolution.language;

      const job = await withAuditLog(
        {
          context,
          action: "trigger_guideline_analysis",
          resourceType: "guideline",
          resourceId: guidelineId,
          metadata: { language },
        },
        async () => {
          return await scheduleGuidelineAnalysisJob(env, {
            patientId,
            guidelineId,
            userId: context.user.id,
            userRole: context.user.role,
            force: formData.get("force") === "1",
            language,
          });
        },
      );

      return data<ActionData>({
        success: true,
        intent: "run-analysis",
        guidelineId,
        jobId: job.jobId,
      });
    }

    return data<ActionData>(
      { success: false, error: "unknown_intent" },
      { status: 400 },
    );
  } catch (error) {
    // Re-throw redirect responses
    if (error instanceof Response) {
      throw error;
    }

    console.error("Guidelines action error:", error);
    return data<ActionData>(
      {
        success: false,
        error:
          error instanceof Error ? error.message : uiCopy.errors.unexpected,
      },
      { status: 500 },
    );
  }
}

export default function SupportPatientGuidelinesRoute() {
  const {
    patientId,
    patientAiLanguage,
    supportAiLanguage,
    selectedGuidelineId,
    selectedGuidelineReference,
    currentAnalysis,
    jobs,
    canManage,
    guidelineSummaries,
  } = useLoaderData<typeof loader>();
  const { supportWorkspace } = useTranslations();
  const t = supportWorkspace.guidelines;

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
            <BookOpenCheckIcon className="size-5" aria-hidden />
            {t.cardTitle}
          </span>
        }
        description={t.cardDescription}
      />

      <Card>
        <CardContent>
          <GuidelinesContent
            patientId={patientId}
            patientAiLanguage={patientAiLanguage}
            supportAiLanguage={supportAiLanguage}
            selectedGuidelineId={selectedGuidelineId}
            selectedGuidelineReference={selectedGuidelineReference}
            currentAnalysis={currentAnalysis}
            jobs={jobs}
            canManage={canManage}
            guidelineSummaries={guidelineSummaries}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function GuidelinesContent({
  patientId,
  patientAiLanguage,
  supportAiLanguage,
  selectedGuidelineId,
  selectedGuidelineReference,
  currentAnalysis,
  jobs,
  canManage,
  guidelineSummaries,
}: {
  patientId: string;
  patientAiLanguage: LanguageCode;
  supportAiLanguage: LanguageCode;
  selectedGuidelineId: string | null;
  selectedGuidelineReference: NccnGuidelineView | null;
  currentAnalysis: GuidelineAnalysisView | null;
  jobs: GuidelineJobView[];
  canManage: boolean;
  guidelineSummaries: NccnGuidelineSummary[];
}) {
  const [showGuidelineSelector, setShowGuidelineSelector] = useState(false);
  const fetcher = useFetcher<ActionData>();
  const revalidator = useRevalidator();
  const translations = useTranslations();
  const t = translations.supportWorkspace.guidelines;
  const selectionToasts = translations.dashboard.guidelines.selection.toasts;
  const guidelineLookup = useMemo(
    () =>
      new Map(guidelineSummaries.map((guideline) => [guideline.id, guideline])),
    [guidelineSummaries],
  );

  const lastDataRef = useRef(fetcher.data);

  // Handle action results
  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return;
    }

    if (fetcher.data === lastDataRef.current) {
      return;
    }
    lastDataRef.current = fetcher.data;

    if (fetcher.data.success && fetcher.data.intent === "select-guideline") {
      const guidelineLabel =
        guidelineLookup.get(fetcher.data.guidelineId)?.title ??
        fetcher.data.guidelineId;
      toast.success(
        selectionToasts.guidelineSelectedTemplate.replace(
          "{guideline}",
          guidelineLabel,
        ),
      );
      revalidator.revalidate();
      setShowGuidelineSelector(false);
    } else if (fetcher.data.success && fetcher.data.intent === "run-analysis") {
      toast.success(t.toasts.analysisStarted);
      revalidator.revalidate();
    } else if (!fetcher.data.success) {
      toast.error(fetcher.data.error || translations.errors.operationFailed);
    }
  }, [
    fetcher.data,
    fetcher.state,
    revalidator,
    guidelineLookup,
    selectionToasts.guidelineSelectedTemplate,
    t.toasts.analysisStarted,
    translations.errors.operationFailed,
  ]);

  if (!selectedGuidelineId) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">
          {t.emptyState.noGuidelineSelected}
        </p>
        {canManage && (
          <Button onClick={() => setShowGuidelineSelector(true)}>
            {t.emptyState.selectGuidelineButton}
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

  const activeJob = jobs.find(
    (j) =>
      j.guidelineId === selectedGuidelineId &&
      (j.status === "queued" || j.status === "processing"),
  );

  if (activeJob) {
    return (
      <GuidelineAnalysisProgressCard
        job={activeJob}
        guidelineId={selectedGuidelineId}
      />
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
    <GuidelineAnalysisViewComponent
      patientId={patientId}
      patientAiLanguage={patientAiLanguage}
      supportAiLanguage={supportAiLanguage}
      analysis={currentAnalysis}
      guidelineReference={selectedGuidelineReference}
    />
  );
}

function GuidelineAnalysisViewComponent({
  patientId,
  patientAiLanguage,
  supportAiLanguage,
  analysis,
  guidelineReference,
}: {
  patientId: string;
  patientAiLanguage: LanguageCode;
  supportAiLanguage: LanguageCode;
  analysis: GuidelineAnalysisView;
  guidelineReference: NccnGuidelineView | null;
}) {
  const [activeTab, setActiveTab] = useState("overview");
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
  const tabsT = dashboard.guidelines.analysis.tabs;
  const t = supportWorkspace.guidelines;
  const baseReport = analysis.comprehensiveReport;
  const isPdfReady = Boolean(analysis.pdfKey && analysis.pdfKey !== "failed");
  const isPdfFailed = analysis.pdfKey === "failed";
  const isPdfGenerating = !analysis.pdfKey;
  const reportDownloadHref = buildReportPdfDownloadPath(
    "guideline",
    analysis.id,
  );
  const reportEmailEndpoint = buildReportPdfEmailPath("guideline", analysis.id);

  const canTranslateForDisplay = patientAiLanguage !== supportAiLanguage;
  const translatedReport = translatedByRunId[analysis.id];
  const shouldUseTranslated =
    displayLanguageMode === "my" && canTranslateForDisplay;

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

  if (!baseReport) {
    return <div className="text-muted-foreground">{t.noReport}</div>;
  }

  const report = shouldUseTranslated
    ? (translatedReport ?? baseReport)
    : baseReport;

  const handlePrintReport = () => {
    if (typeof window === "undefined") return;
    window.setTimeout(() => window.print(), 0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-3 print:hidden">
        {canTranslateForDisplay ? (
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
                {tabsT.overview}
              </TabsTrigger>
              <TabsTrigger
                value="diagnosis"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {tabsT.diagnosis}
              </TabsTrigger>
              <TabsTrigger
                value="treatment"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {tabsT.treatment}
              </TabsTrigger>
              <TabsTrigger
                value="toxicity"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {tabsT.toxicity}
              </TabsTrigger>
              <TabsTrigger
                value="holistic"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {tabsT.holistic}
              </TabsTrigger>
              <TabsTrigger
                value="questions"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {tabsT.questions}
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="overview" className="mt-4">
            <ExecutiveSummaryTab
              report={report}
              guidelineReference={guidelineReference}
            />
          </TabsContent>
          <TabsContent value="diagnosis" className="mt-4">
            <DiagnosisTab diagnosis={report.diagnosis} />
          </TabsContent>
          <TabsContent value="treatment" className="mt-4">
            <TreatmentStrategyTab strategy={report.treatmentStrategy} />
          </TabsContent>
          <TabsContent value="toxicity" className="mt-4">
            <ToxicityTab toxicity={report.toxicityManagement} />
          </TabsContent>
          <TabsContent value="holistic" className="mt-4">
            <HolisticCareTab holistic={report.holisticCare} />
          </TabsContent>
          <TabsContent value="questions" className="mt-4">
            <DoctorQuestionsTab
              questions={report.questionsForDoctor || []}
              guidelineReference={guidelineReference}
            />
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
  const fetcher = useFetcher<ActionData>();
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

function parseString(value: FormDataEntryValue | null): string | null {
  if (typeof value === "string") return value;
  return null;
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

function extractRecommendationResultsFromPayload(
  payload: unknown,
): GuidelineRecommendation[] {
  if (!payload || typeof payload !== "object") return [];
  if ("recommendations" in payload && Array.isArray(payload.recommendations)) {
    return payload.recommendations;
  }
  return [];
}
