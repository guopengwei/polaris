import { getRuntimeEnv } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { BookOpenCheckIcon, SparklesIcon } from "lucide-react";
import { useEffect, useState } from "react";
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
import { db } from "~/lib/database/db.server";
import { userGuidelineSelections } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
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

type LoaderData = {
  patientId: string;
  selectedGuidelineId: string | null;
  currentAnalysis: GuidelineAnalysisView | null;
  allAnalyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
  canManage: boolean;
  guidelineIds: string[];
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

  // Get patient's selected guideline
  const selection = await db
    .select()
    .from(userGuidelineSelections)
    .where(eq(userGuidelineSelections.patientId, patientId))
    .limit(1);

  const selectedGuidelineId = selection[0]?.selectedGuidelineId ?? null;

  // Get all analyses and jobs for this patient
  const allAnalyses = await fetchGuidelineAnalyses(patientId);
  const jobs = await fetchGuidelineJobs(patientId);

  // Get current analysis for selected guideline
  const currentAnalysis = selectedGuidelineId
    ? (allAnalyses.find((a) => a.guidelineId === selectedGuidelineId) ?? null)
    : null;

  const { getNccnGuidelineIds } = await import("~/lib/guidelines/nccn.server");
  const guidelineIds = getNccnGuidelineIds();

  return data<LoaderData>({
    patientId,
    selectedGuidelineId,
    currentAnalysis,
    allAnalyses,
    jobs,
    canManage: context.canManage,
    guidelineIds,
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
        const languageResolution = await resolveEffectiveAiLanguageResolution({
          request,
          user: context.user,
        });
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

      const languageResolution = await resolveEffectiveAiLanguageResolution({
        request,
        user: context.user,
      });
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
    selectedGuidelineId,
    currentAnalysis,
    jobs,
    canManage,
    guidelineIds,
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
            selectedGuidelineId={selectedGuidelineId}
            currentAnalysis={currentAnalysis}
            jobs={jobs}
            canManage={canManage}
            guidelineIds={guidelineIds}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function GuidelinesContent({
  selectedGuidelineId,
  currentAnalysis,
  jobs,
  canManage,
  guidelineIds,
}: {
  selectedGuidelineId: string | null;
  currentAnalysis: GuidelineAnalysisView | null;
  jobs: GuidelineJobView[];
  canManage: boolean;
  guidelineIds: string[];
}) {
  const [showGuidelineSelector, setShowGuidelineSelector] = useState(false);
  const fetcher = useFetcher<ActionData>();
  const revalidator = useRevalidator();
  const translations = useTranslations();
  const t = translations.supportWorkspace.guidelines;
  const selectionToasts = translations.dashboard.guidelines.selection.toasts;

  // Handle action results
  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data) {
      if (fetcher.data.success && fetcher.data.intent === "select-guideline") {
        toast.success(
          selectionToasts.guidelineSelectedTemplate.replace(
            "{guideline}",
            fetcher.data.guidelineId,
          ),
        );
        revalidator.revalidate();
        setShowGuidelineSelector(false);
      } else if (
        fetcher.data.success &&
        fetcher.data.intent === "run-analysis"
      ) {
        toast.success(t.toasts.analysisStarted);
        revalidator.revalidate();
      } else if (!fetcher.data.success) {
        toast.error(fetcher.data.error || translations.errors.operationFailed);
      }
    }
  }, [
    fetcher.data,
    fetcher.state,
    revalidator,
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
          guidelineIds={guidelineIds}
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

  return <GuidelineAnalysisViewComponent analysis={currentAnalysis} />;
}

function GuidelineAnalysisViewComponent({
  analysis,
}: {
  analysis: GuidelineAnalysisView;
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const { dashboard, supportWorkspace } = useTranslations();
  const tabsT = dashboard.guidelines.analysis.tabs;
  const t = supportWorkspace.guidelines;

  if (!analysis.comprehensiveReport) {
    return <div className="text-muted-foreground">{t.noReport}</div>;
  }

  const report = analysis.comprehensiveReport;

  return (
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
        <ExecutiveSummaryTab report={report} />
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
        <DoctorQuestionsTab questions={report.questionsForDoctor || []} />
      </TabsContent>
    </Tabs>
  );
}

function GuidelineSelectorDialog({
  open,
  onOpenChange,
  canManage,
  guidelineIds,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canManage: boolean;
  guidelineIds: string[];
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
          {guidelineIds.map((guidelineId) => (
            <Button
              key={guidelineId}
              variant="outline"
              className="w-full justify-start text-left"
              onClick={() => handleSelect(guidelineId)}
              disabled={!canManage || fetcher.state !== "idle"}
            >
              {guidelineId}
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

function extractRecommendationResultsFromPayload(
  payload: unknown,
): GuidelineRecommendation[] {
  if (!payload || typeof payload !== "object") return [];
  if ("recommendations" in payload && Array.isArray(payload.recommendations)) {
    return payload.recommendations;
  }
  return [];
}
