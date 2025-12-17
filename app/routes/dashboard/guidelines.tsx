import { getRuntimeEnv } from "@workers/shared/bindings";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { eq } from "drizzle-orm";
import { AlertCircleIcon, BookOpenCheckIcon, SparklesIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  redirect,
  useFetcher,
  useLoaderData,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { PurchaseCreditsDialog } from "~/components/billing/PurchaseCreditsDialog";
import { DiagnosisTab } from "~/components/guideline/DiagnosisTab";
import { DoctorQuestionsTab } from "~/components/guideline/DoctorQuestionsTab";
import { ExecutiveSummaryTab } from "~/components/guideline/ExecutiveSummaryTab";
import { HolisticCareTab } from "~/components/guideline/HolisticCareTab";
import { ToxicityTab } from "~/components/guideline/ToxicityTab";
import { TreatmentStrategyTab } from "~/components/guideline/TreatmentStrategyTab";
import { GuidelineAnalysisProgressCard } from "~/components/patient/guideline/GuidelineAnalysisProgressCard";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "~/components/ui/responsive-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { userGuidelineSelections } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import {
  fetchGuidelineAnalyses,
  fetchGuidelineJobs,
  type GuidelineAnalysisView,
  type GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import {
  scheduleGuidelineAnalysisJob,
  scheduleGuidelineRecommendationJob,
} from "~/lib/services/guideline-worker.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { requireUser } from "~/middlewares/auth-guard";

import nccnGuidelines from "../../../config/nccn.json";

type LoaderData = {
  patient: { name: string | null };
  selectedGuidelineId: string | null;
  currentAnalysis: GuidelineAnalysisView | null;
  allAnalyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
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
      intent: "get-suggestions";
      error: "payment_required";
      creditBalance: number;
      freeTrialRemaining: number;
    }
  | {
      success: false;
      intent?: string;
      error: string;
    }
  | {
      success: false;
      intent: "run-analysis";
      error: "payment_required";
      creditBalance: number;
      freeTrialRemaining: number;
    };

type RouteLoaderContext = {
  cloudflare: {
    env: Env;
  };
};

type GuidelineRecommendation = {
  guidelineId: string;
  rationale: string;
  confidence: number;
};

const GUIDELINES_ROUTE = "/dashboard/guidelines" as const;

export const meta: MetaFunction = () => [{ title: "Guideline Analysis" }];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.guidelines.breadcrumb"),
    to: GUIDELINES_ROUTE,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }

  // Get user's selected guideline
  const selection = await db
    .select()
    .from(userGuidelineSelections)
    .where(eq(userGuidelineSelections.patientId, user.id))
    .limit(1);

  const selectedGuidelineId = selection[0]?.selectedGuidelineId ?? null;

  // Get all analyses
  const allAnalyses = await fetchGuidelineAnalyses(user.id);
  const jobs = await fetchGuidelineJobs(user.id);

  // Get current analysis for selected guideline
  const currentAnalysis = selectedGuidelineId
    ? (allAnalyses.find((a) => a.guidelineId === selectedGuidelineId) ?? null)
    : null;

  return data<LoaderData>({
    patient: { name: user.name ?? null },
    selectedGuidelineId,
    currentAnalysis,
    allAnalyses,
    jobs,
  });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & { context: RouteLoaderContext }) {
  try {
    const { user } = await requireUser(request.headers);
    if (!isPatientRole(user.role)) {
      throw redirect("/dashboard/caregiver");
    }

    // Defensive check for context
    if (!context?.cloudflare?.env) {
      console.error("Guidelines action: context.cloudflare.env is missing", {
        hasContext: !!context,
        hasCloudflare: !!context?.cloudflare,
        url: request.url,
        method: request.method,
      });
      return data<ActionData>(
        {
          success: false,
          error: "Server configuration error. Please try again.",
        },
        { status: 500 },
      );
    }

    const env = getRuntimeEnv();
    const formData = await request.formData();
    const intent = formData.get("intent");

    if (intent === "get-suggestions") {
      try {
        const languageResolution = await resolveEffectiveAiLanguageResolution({
          request,
          user,
        });
        recordAiLanguageResolution({
          env,
          feature: "guidelines.recommendation",
          userRole: user.role,
          resolution: languageResolution,
        });
        const language = languageResolution.language;
        const scheduled = await scheduleGuidelineRecommendationJob(env, {
          patientId: user.id,
          userId: user.id,
          userRole: user.role,
          language,
        });

        if (scheduled.cached && scheduled.result) {
          const cachedRecommendations = extractRecommendationResultsFromPayload(
            scheduled.result,
          );
          return data<ActionData>({
            success: true,
            intent,
            recommendations: cachedRecommendations,
            jobId: scheduled.jobId,
          });
        }

        return data<ActionData>({
          success: true,
          intent,
          recommendations: [],
          jobId: scheduled.jobId,
        });
      } catch (_error) {
        if (_error instanceof PaymentRequiredError) {
          return data<ActionData>(
            {
              success: false,
              intent: "get-suggestions",
              error: "payment_required",
              creditBalance: _error.creditBalance,
              freeTrialRemaining: _error.freeTrialRemaining,
            },
            { status: 402 },
          );
        }
        const message =
          _error instanceof Error ? _error.message : "unknown_error";
        const isSnapshotError =
          message.includes("snapshot_missing") ||
          message.includes("context snapshot");
        return data<ActionData>(
          {
            success: false,
            intent,
            error: isSnapshotError
              ? "snapshot_missing"
              : "ai_suggestion_failed",
          },
          { status: 500 },
        );
      }
    }

    if (intent === "select-guideline") {
      const guidelineId = parseString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          { success: false, intent, error: "missing_guideline" },
          { status: 400 },
        );
      }

      const now = new Date();
      await db
        .insert(userGuidelineSelections)
        .values({
          patientId: user.id,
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

      return data<ActionData>({ success: true, intent, guidelineId });
    }

    if (intent === "run-analysis") {
      const guidelineId = parseString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          { success: false, intent, error: "missing_guideline" },
          { status: 400 },
        );
      }
      try {
        const languageResolution = await resolveEffectiveAiLanguageResolution({
          request,
          user,
        });
        recordAiLanguageResolution({
          env,
          feature: "guidelines.analysis",
          userRole: user.role,
          resolution: languageResolution,
        });
        const language = languageResolution.language;
        const job = await scheduleGuidelineAnalysisJob(env, {
          patientId: user.id,
          guidelineId,
          userId: user.id,
          userRole: user.role,
          force: formData.get("force") === "1",
          language,
        });
        return data<ActionData>({
          success: true,
          intent,
          guidelineId,
          jobId: job.jobId,
        });
      } catch (analysisError) {
        if (analysisError instanceof PaymentRequiredError) {
          return data<ActionData>({
            success: false,
            intent: "run-analysis",
            error: "payment_required",
            creditBalance: analysisError.creditBalance,
            freeTrialRemaining: analysisError.freeTrialRemaining,
          });
        }
        throw analysisError;
      }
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
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
      },
      { status: 500 },
    );
  }
}

export default function GuidelinesPage() {
  const loaderData = useLoaderData<typeof loader>();
  const { selectedGuidelineId, currentAnalysis, allAnalyses, jobs } =
    loaderData;
  const t = useTranslations().dashboard.guidelines;
  const selection = t?.selection;
  const suggestionsFetcher = useFetcher<ActionData>();
  const selectionFetcher = useFetcher<ActionData>();
  const analysisFetcher = useFetcher<ActionData>();
  const revalidator = useRevalidator();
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

  const [showSuggestionsDialog, setShowSuggestionsDialog] = useState(false);
  const [showAllGuidelines, setShowAllGuidelines] = useState(false);
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);

  // Check if payment is required from analysis fetcher
  const paymentRequired =
    analysisFetcher.data?.success === false &&
    analysisFetcher.data?.error === "payment_required";
  const pendingJobs = useMemo(
    () => jobs.filter((job) => isGuidelineJobPending(job)),
    [jobs],
  );
  const selectedAnalysisJob = useMemo(
    () =>
      selectedGuidelineId
        ? (jobs.find(
            (job) =>
              job.type === "analysis" &&
              job.guidelineId === selectedGuidelineId,
          ) ?? null)
        : null,
    [jobs, selectedGuidelineId],
  );
  const pendingSelectedAnalysisJob = isGuidelineJobPending(selectedAnalysisJob);
  const latestRecommendationJob = useMemo(
    () => jobs.find((job) => job.type === "recommendation"),
    [jobs],
  );
  const pendingRecommendationJob = isGuidelineJobPending(
    latestRecommendationJob,
  );

  const suggestionsPaymentRequired =
    suggestionsFetcher.data?.success === false &&
    suggestionsFetcher.data.intent === "get-suggestions" &&
    suggestionsFetcher.data.error === "payment_required";

  useEffect(() => {
    if (suggestionsPaymentRequired) {
      setShowSuggestionsDialog(false);
      setShowPurchaseDialog(true);
      toast.error(
        selection?.dialog?.paymentRequiredToast ??
          "Add credits to continue using AI suggestions.",
      );
      return;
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
    selection?.dialog?.paymentRequiredToast,
    suggestionsFetcher.data,
    suggestionsPaymentRequired,
  ]);

  useEffect(() => {
    if (pendingJobs.length === 0) return;

    // Calculate longest running job duration
    const longestRunningJob = Math.max(
      ...pendingJobs.map(
        (job) => Date.now() - new Date(job.queuedAt).getTime(),
      ),
    );

    // Adaptive polling: 2s → 4s → 8s based on job duration
    const interval =
      longestRunningJob < 30000
        ? 2000
        : longestRunningJob < 90000
          ? 4000
          : 8000;

    const timer = setInterval(() => {
      revalidator.revalidate();
    }, interval);

    return () => clearInterval(timer);
  }, [pendingJobs, revalidator]);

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
    if (suggestionsPaymentRequired) {
      return (
        selection?.dialog?.paymentRequiredMessage ??
        "You need credits to get AI suggestions."
      );
    }
    if (
      suggestionsFetcher.data?.success === false &&
      suggestionsFetcher.data.intent === "get-suggestions"
    ) {
      const error = suggestionsFetcher.data.error;
      if (error === "snapshot_missing") {
        return (
          selection?.dialog?.snapshotMissingError ??
          "We couldn't find any processed documents yet. Please upload a medical record and wait for it to finish processing."
        );
      }
      if (error === "ai_suggestion_failed") {
        return (
          selection?.dialog?.genericError ??
          "Failed to get AI suggestions. Please try again."
        );
      }
      return error;
    }
    return null;
  })();

  const isLoadingSuggestions = suggestionsFetcher.state !== "idle";
  const isSelectingGuideline = selectionFetcher.state !== "idle";

  const handleGetSuggestions = () => {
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
    setShowSuggestionsDialog(false);
    setShowAllGuidelines(false);
    const template =
      selection?.toasts.guidelineSelectedTemplate ?? "Selected: {guideline}";
    toast.success(template.replace("{guideline}", guidelineId));
  };

  useEffect(() => {
    if (suggestionError) {
      toast.error(suggestionError);
    }
  }, [suggestionError]);

  return (
    <div className="space-y-8">
      <GuidelinesHero t={t} />

      {/* Step 1: Guideline Selection */}
      {!selectedGuidelineId ? (
        <Card>
          <CardHeader>
            <CardTitle>
              {selection?.step1Title ?? "Step 1: Select a Guideline"}
            </CardTitle>
            <CardDescription>
              {selection?.step1Description ??
                "Choose an NCCN clinical guideline to analyze your care plan against."}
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
                <SparklesIcon className="mr-2 size-4" />
                {isLoadingSuggestions || pendingRecommendationJob
                  ? (selection?.getSuggestionsLoading ??
                    "Getting AI Suggestions...")
                  : (selection?.getSuggestions ?? "Get AI Suggestions")}
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    {selection?.dividerLabel ?? "or"}
                  </span>
                </div>
              </div>

              <Button
                onClick={() => setShowAllGuidelines(true)}
                variant="outline"
                className="w-full"
                size="lg"
              >
                <BookOpenCheckIcon className="mr-2 size-4" />
                {(() => {
                  const count = Object.keys(nccnGuidelines).length;
                  const template =
                    selection?.browseAllLabelTemplate ??
                    "Browse All Guidelines ({count})";
                  return template.replace("{count}", String(count));
                })()}
              </Button>
            </div>

            {allAnalyses.length > 0 && (
              <div className="mt-6">
                <p className="mb-3 font-medium text-sm">
                  {selection?.previousAnalysesTitle ?? "Previous Analyses"}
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
                      className="w-full rounded-lg border p-3 text-left transition-colors hover:bg-accent"
                    >
                      <p className="font-medium text-sm">
                        {analysis.guidelineId}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {(() => {
                          const time = formatRelative(
                            analysis.generatedAt,
                            t?.common?.unknown ?? "unknown",
                          );
                          const template =
                            selection?.previousAnalysesAnalyzedTemplate ??
                            "Analyzed {time}";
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
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>
                    {selection?.selectedGuidelineTitle ?? "Selected Guideline"}
                  </CardTitle>
                  <CardDescription className="mt-2">
                    {selectedGuidelineId}
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAllGuidelines(true)}
                >
                  {selection?.changeButtonLabel ?? "Change"}
                </Button>
              </div>
            </CardHeader>
          </Card>

          {pendingSelectedAnalysisJob &&
            selectedAnalysisJob &&
            !currentAnalysis && (
              <GuidelineAnalysisProgressCard
                job={selectedAnalysisJob}
                guidelineId={selectedGuidelineId}
              />
            )}

          {/* Step 2: Analysis */}
          {currentAnalysis ? (
            <GuidelineAnalysisCard
              analysis={currentAnalysis}
              analysisFetcher={analysisFetcher}
              jobs={jobs}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>
                  {selection?.step2Title ?? "Step 2: Run Analysis"}
                </CardTitle>
                <CardDescription>
                  {(() => {
                    const template =
                      selection?.step2DescriptionTemplate ??
                      "Analyze your care plan against the NCCN {guideline} guidelines.";
                    return template.replace("{guideline}", selectedGuidelineId);
                  })()}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {paymentRequired && (
                  <Alert
                    variant="destructive"
                    className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950"
                  >
                    <AlertCircleIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <AlertTitle className="text-amber-800 dark:text-amber-200">
                      {selection?.creditsRequired?.title ?? "Credits Required"}
                    </AlertTitle>
                    <AlertDescription className="text-amber-700 dark:text-amber-300">
                      <p className="mb-3">
                        {(
                          selection?.creditsRequired?.descriptionTemplate ??
                          "You don't have enough credits to run this analysis. Each analysis costs {credits} credits."
                        ).replace("{credits}", String(CREDITS_PER_ANALYSIS))}
                      </p>
                      <Button
                        size="sm"
                        onClick={() => setShowPurchaseDialog(true)}
                        className="bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600"
                      >
                        <SparklesIcon className="mr-2 h-4 w-4" />
                        {selection?.creditsRequired?.button ??
                          "Purchase Credits"}
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}
                <analysisFetcher.Form method="post">
                  <input type="hidden" name="intent" value="run-analysis" />
                  <input
                    type="hidden"
                    name="guidelineId"
                    value={selectedGuidelineId}
                  />
                  <Button
                    type="submit"
                    disabled={analysisFetcher.state !== "idle"}
                    size="lg"
                    className="w-full"
                  >
                    {analysisFetcher.state !== "idle"
                      ? (selection?.runAnalysisLoading ??
                        "Starting Analysis...")
                      : (selection?.runAnalysis ?? "▶ Run Analysis")}
                  </Button>
                </analysisFetcher.Form>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Purchase Credits Dialog */}
      <PurchaseCreditsDialog
        open={showPurchaseDialog}
        onOpenChange={setShowPurchaseDialog}
      />

      {/* AI Suggestions Dialog */}
      <ResponsiveDialog
        open={showSuggestionsDialog}
        onOpenChange={setShowSuggestionsDialog}
      >
        <ResponsiveDialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>
              {selection?.dialog.title ?? "AI-Suggested Guidelines"}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {selection?.dialog.description ??
                "Based on your medical documents and health profile"}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          {isLoadingSuggestions || pendingRecommendationJob ? (
            <div className="py-8 text-center">
              <p className="text-muted-foreground">
                {selection?.dialog.analyzing ?? "Analyzing your health data..."}
              </p>
            </div>
          ) : suggestionError ? (
            <div className="py-8 text-center">
              <p className="text-destructive">{suggestionError}</p>
              <p className="text-muted-foreground text-sm">
                {selection?.dialog.errorHint ??
                  "Upload a medical document or wait for processing to finish, then try again."}
              </p>
            </div>
          ) : recommendations.length > 0 ? (
            <div className="space-y-3">
              {recommendations.map((rec) => (
                <div
                  key={rec.guidelineId}
                  className="flex items-start justify-between gap-4 rounded-lg border p-4"
                >
                  <div className="flex-1">
                    <p className="font-semibold">{rec.guidelineId}</p>
                    <p className="mt-1 text-muted-foreground text-sm">
                      {rec.rationale}
                    </p>
                    <p className="mt-2 text-xs">
                      {selection?.dialog.confidenceLabel ?? "Confidence:"}{" "}
                      <span className="font-medium">
                        {Math.round(rec.confidence * 100)}%
                      </span>
                    </p>
                  </div>
                  <Button
                    onClick={() => handleSelectGuideline(rec.guidelineId)}
                    disabled={isSelectingGuideline}
                  >
                    {selection?.dialog.select ?? "Select"}
                  </Button>
                </div>
              ))}

              <div className="mt-4 flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowSuggestionsDialog(false)}
                  className="flex-1"
                >
                  {selection?.dialog.cancel ?? "Cancel"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowSuggestionsDialog(false);
                    setShowAllGuidelines(true);
                  }}
                  className="flex-1"
                >
                  {selection?.dialog.browseAll ?? "Browse All Guidelines"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-muted-foreground">
                {pendingRecommendationJob
                  ? (selection?.dialog.emptyLoading ??
                    "Generating AI suggestions...")
                  : (selection?.dialog.emptyNoSuggestions ??
                    "No suggestions available. Please upload medical documents first.")}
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
        <ResponsiveDialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>
              {selection?.allGuidelines?.title ?? "All NCCN Guidelines"}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {selection?.allGuidelines?.description ??
                "Select the guideline that best matches your condition"}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <div className="space-y-2">
            {Object.keys(nccnGuidelines)
              .sort()
              .map((guidelineId) => (
                <button
                  key={guidelineId}
                  type="button"
                  onClick={() => handleSelectGuideline(guidelineId)}
                  disabled={isSelectingGuideline}
                  className="w-full rounded-lg border p-3 text-left transition-colors hover:bg-accent"
                >
                  <p className="font-medium">{guidelineId}</p>
                </button>
              ))}
          </div>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}

function GuidelineAnalysisCard({
  analysis,
  analysisFetcher,
  jobs,
}: {
  analysis: GuidelineAnalysisView;
  analysisFetcher: ReturnType<typeof useFetcher<ActionData>>;
  jobs: GuidelineJobView[];
}) {
  const t = useTranslations().dashboard.guidelines;
  const analysisCopy = t?.analysis;
  const [activeTab, setActiveTab] = useState("overview");
  const analysisJob = useMemo(
    () =>
      jobs.find(
        (job) =>
          job.type === "analysis" && job.guidelineId === analysis.guidelineId,
      ),
    [jobs, analysis.guidelineId],
  );
  const pendingAnalysisJob = isGuidelineJobPending(analysisJob);

  // Check if we have comprehensive report
  const hasComprehensiveReport =
    analysis.comprehensiveReport?.diagnosis &&
    analysis.comprehensiveReport.executiveSummary;

  return (
    <div className="space-y-6">
      {pendingAnalysisJob && analysisJob && (
        <GuidelineAnalysisProgressCard
          job={analysisJob}
          guidelineId={analysis.guidelineId}
        />
      )}

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>
                {analysisCopy?.reportTitle ?? "360-Degree Strategy Report"}
              </CardTitle>
              <CardDescription>
                {(() => {
                  const time = formatRelative(
                    analysis.generatedAt,
                    t?.common?.unknown ?? "unknown",
                  );
                  const template =
                    analysisCopy?.reportDescriptionTemplate ??
                    "{guideline} • {time}";
                  return template
                    .replace("{guideline}", analysis.guidelineId)
                    .replace("{time}", time);
                })()}
              </CardDescription>
            </div>
            <analysisFetcher.Form method="post">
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
                disabled={
                  analysisFetcher.state !== "idle" || pendingAnalysisJob
                }
              >
                {analysisCopy?.rerunButton ?? "🔄 Re-run Analysis"}
              </Button>
            </analysisFetcher.Form>
          </div>
        </CardHeader>

        {hasComprehensiveReport && analysis.comprehensiveReport ? (
          <CardContent>
            <Tabs
              value={activeTab}
              onValueChange={(value) => setActiveTab(value)}
              className="w-full"
            >
              <TabsList className="flex w-full flex-wrap gap-2 overflow-x-auto">
                <TabsTrigger
                  value="overview"
                  className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
                >
                  {analysisCopy?.tabs.overview ?? "Overview"}
                </TabsTrigger>
                <TabsTrigger
                  value="diagnosis"
                  className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
                >
                  {analysisCopy?.tabs.diagnosis ?? "Diagnosis"}
                </TabsTrigger>
                <TabsTrigger
                  value="treatment"
                  className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
                >
                  {analysisCopy?.tabs.treatment ?? "Treatment"}
                </TabsTrigger>
                <TabsTrigger
                  value="toxicity"
                  className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
                >
                  {analysisCopy?.tabs.toxicity ?? "Safety"}
                </TabsTrigger>
                <TabsTrigger
                  value="holistic"
                  className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
                >
                  {analysisCopy?.tabs.holistic ?? "Lifestyle"}
                </TabsTrigger>
                <TabsTrigger
                  value="questions"
                  className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
                >
                  {analysisCopy?.tabs.questions ?? "Questions"}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview">
                <ExecutiveSummaryTab report={analysis.comprehensiveReport} />
              </TabsContent>

              <TabsContent value="diagnosis">
                <DiagnosisTab
                  diagnosis={analysis.comprehensiveReport.diagnosis}
                />
              </TabsContent>

              <TabsContent value="treatment">
                <TreatmentStrategyTab
                  strategy={analysis.comprehensiveReport.treatmentStrategy}
                />
              </TabsContent>

              <TabsContent value="toxicity">
                <ToxicityTab
                  toxicity={analysis.comprehensiveReport.toxicityManagement}
                />
              </TabsContent>

              <TabsContent value="holistic">
                <HolisticCareTab
                  holistic={analysis.comprehensiveReport.holisticCare}
                />
              </TabsContent>

              <TabsContent value="questions">
                <DoctorQuestionsTab
                  questions={analysis.comprehensiveReport.questionsForDoctor}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        ) : (
          <CardContent>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center dark:border-amber-900 dark:bg-amber-950">
              <p className="font-semibold text-sm">
                {analysisCopy?.legacyBannerTitle ??
                  "Legacy Analysis Format Detected"}
              </p>
              <p className="mt-2 text-muted-foreground text-sm">
                {analysisCopy?.legacyBannerDescription ??
                  'This analysis was created with an older format. Click "Re-run Analysis" above to generate a comprehensive 360-degree strategy report with detailed sections on diagnosis, treatment, safety, and more.'}
              </p>
              <analysisFetcher.Form method="post" className="mt-4">
                <input type="hidden" name="intent" value="run-analysis" />
                <input
                  type="hidden"
                  name="guidelineId"
                  value={analysis.guidelineId}
                />
                <input type="hidden" name="force" value="1" />
                <Button
                  type="submit"
                  disabled={
                    analysisFetcher.state !== "idle" || pendingAnalysisJob
                  }
                >
                  {analysisCopy?.legacyBannerUpgradeButton ??
                    "Upgrade to Comprehensive Report"}
                </Button>
              </analysisFetcher.Form>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}

function parseString(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function isGuidelineJobPending(job: GuidelineJobView | null | undefined) {
  if (!job) return false;
  return job.status === "queued" || job.status === "processing";
}

function extractRecommendationResults(
  job: GuidelineJobView | null | undefined,
): GuidelineRecommendation[] {
  if (!job || !job.result) return [];
  try {
    return extractRecommendationResultsFromPayload(job.result);
  } catch {
    return [];
  }
}

function extractRecommendationResultsFromPayload(
  payload: unknown,
): GuidelineRecommendation[] {
  if (!payload || typeof payload !== "object") return [];
  const parsed = payload as { recommendations?: GuidelineRecommendation[] };
  return parsed.recommendations ?? [];
}

function GuidelinesHero({
  t,
}: {
  t: ReturnType<typeof useTranslations>["dashboard"]["guidelines"];
}) {
  return (
    <Card className="overflow-hidden border-slate-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 font-semibold text-emerald-800 text-xs shadow-sm ring-1 ring-emerald-100 dark:bg-slate-800/70 dark:text-emerald-100 dark:ring-slate-700">
              <BookOpenCheckIcon className="h-4 w-4" />
              {t?.breadcrumb ?? "Guidelines"}
            </div>
            <CardTitle className="text-2xl sm:text-3xl">
              {t?.pageTitle ?? "Guideline Analysis"}
            </CardTitle>
            <CardDescription className="max-w-3xl text-base text-slate-800 leading-relaxed dark:text-slate-200">
              {t?.pageDescription ??
                "Compare your current care plan against NCCN® Clinical Practice Guidelines to ensure you are receiving the standard of care."}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}

function formatRelative(
  date: string | Date | number | null | undefined,
  unknownLabel = "unknown",
) {
  if (!date) {
    return unknownLabel;
  }
  try {
    const parsed =
      typeof date === "string"
        ? parseISO(date)
        : date instanceof Date
          ? date
          : new Date(date);
    return formatDistanceToNowStrict(parsed, { addSuffix: true });
  } catch {
    return unknownLabel;
  }
}
