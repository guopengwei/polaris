import type { GuidelineAnalysisPayload } from "@workers/guideline/types";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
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
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData, useRevalidator } from "react-router";
import { toast } from "sonner";
import { DiagnosisTab } from "~/components/guideline/DiagnosisTab";
import { TreatmentStrategyTab } from "~/components/guideline/TreatmentStrategyTab";
import { PriorityBadge, UrgencyBadge } from "~/components/guideline/utils";
import { PageHeader } from "~/components/layout/page-header";
import { GuidelineAnalysisProgressCard } from "~/components/patient/guideline/GuidelineAnalysisProgressCard";
import { WorkspaceViewToggle } from "~/components/patient/workspace/workspace-view-toggle";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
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
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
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
    audience: "caregiver",
  });
  const jobs = await fetchGuidelineJobs(patientId, {
    language: patientAiLanguage,
    audience: "caregiver",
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
            audience: "caregiver",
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
  const pollingSignatureRef = useRef<string | null>(null);
  const pendingJobs = useMemo(
    () => jobs.filter((job) => isGuidelineJobPending(job)),
    [jobs],
  );
  const guidelineJobsPollUrl = `/api/poll/guideline-jobs?patientId=${encodeURIComponent(
    patientId,
  )}&audience=caregiver`;

  useEffect(() => {
    if (pendingJobs.length === 0) {
      pollingSignatureRef.current = null;
    }
  }, [pendingJobs.length]);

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

  useTargetedPolling<{ signature: string }, (typeof pendingJobs)[number]>({
    url: pendingJobs.length > 0 ? guidelineJobsPollUrl : null,
    isEnabled: pendingJobs.length > 0,
    pendingItems: pendingJobs,
    onData: (payload) => {
      if (!payload?.signature) return;
      if (pollingSignatureRef.current === null) {
        pollingSignatureRef.current = payload.signature;
        return;
      }
      if (pollingSignatureRef.current !== payload.signature) {
        pollingSignatureRef.current = payload.signature;
        revalidator.revalidate();
      }
    },
  });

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
    (j) => j.guidelineId === selectedGuidelineId && isGuidelineJobPending(j),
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
  const [displayLanguageMode, setDisplayLanguageMode] = useState<
    "patient" | "my"
  >("patient");
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const translationFetcher = useFetcher<SupportAiReportTranslationResponse>();
  const [translatedByRunId, setTranslatedByRunId] = useState<
    Record<string, GuidelineAnalysisPayload>
  >({});
  const { user } = useAuthUser();
  const { common, supportWorkspace } = useTranslations();
  const reportPdfActions = common.reportPdfActions;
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
        <CaregiverGuidelineReport
          report={report}
          guidelineReference={guidelineReference}
        />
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

function CaregiverGuidelineReport({
  report,
  guidelineReference,
}: {
  report: GuidelineAnalysisPayload;
  guidelineReference: NccnGuidelineView | null;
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
            <Markdown className="max-w-3xl text-sm leading-relaxed">
              {report.executiveSummary}
            </Markdown>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="secondary">
              {t.readinessTemplate.replace(
                "{score}",
                String(report.complianceScore),
              )}
            </Badge>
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
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary text-xs">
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
            {guidelineReference?.sections.keyPoints ? (
              <div className="rounded-md border border-border/60 bg-muted/20 p-3">
                <p className="font-medium text-sm">
                  {guidelineReference.sections.keyPoints.heading}
                </p>
                <Markdown className="mt-2 line-clamp-6 text-muted-foreground text-sm">
                  {guidelineReference.sections.keyPoints.content}
                </Markdown>
              </div>
            ) : null}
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
  if (!job) return false;
  return job.status === "queued" || job.status === "processing";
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
