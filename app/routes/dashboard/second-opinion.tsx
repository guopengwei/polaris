import { SECOND_OPINION_BASELINE_GUIDELINE_ID } from "@workers/second-opinion/types";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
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
import { Streamdown } from "streamdown";
import { PurchaseCreditsDialog } from "~/components/billing";
import { SecondOpinionProgressCard } from "~/components/patient/second-opinion/SecondOpinionProgressCard";
import { ActionPlanTab } from "~/components/second-opinion/ActionPlanTab";
import { CandidAssessmentTab } from "~/components/second-opinion/CandidAssessmentTab";
import { CriticalIssuesTab } from "~/components/second-opinion/CriticalIssuesTab";
import { DiagnosticReviewTab } from "~/components/second-opinion/DiagnosticReviewTab";
import { ExecutiveSummaryTab } from "~/components/second-opinion/ExecutiveSummaryTab";
import { TreatmentOptionsTab } from "~/components/second-opinion/TreatmentOptionsTab";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Textarea } from "~/components/ui/textarea";
import {
  CREDITS_PER_ANALYSIS,
  getRunsFromCredits,
} from "~/lib/constants/credits";
import { isPatientRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  fetchGuidelineAnalyses,
  fetchGuidelineJobs,
  type GuidelineAnalysisView,
  type GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import { normalizeSecondOpinionReport } from "~/lib/second-opinion/report";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { scheduleSecondOpinionJob } from "~/lib/services/second-opinion-worker.server";
import { requireUser } from "~/middlewares/auth-guard";

type LoaderData = {
  patient: { name: string | null };
  analyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
};

type ActionData =
  | {
      success: true;
      intent: "second-opinion";
      guidelineId: string;
      jobId?: string;
    }
  | {
      success: false;
      intent?: string;
      error: string;
    }
  | {
      success: false;
      intent: "second-opinion";
      error: "payment_required";
      creditBalance: number;
      freeTrialRemaining: number;
    };

type RouteLoaderContext = {
  cloudflare: {
    env: Env;
  };
};

const ROUTE_PATH = "/dashboard/second-opinion" as const;

export const meta: MetaFunction = () => [{ title: "Second Opinion" }];

export const handle = {
  breadcrumb: () => ({
    label: "Second Opinion",
    to: ROUTE_PATH,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }

  const [analyses, jobs] = await Promise.all([
    fetchGuidelineAnalyses(user.id),
    fetchGuidelineJobs(user.id),
  ]);

  return data<LoaderData>({
    patient: { name: user.name ?? null },
    analyses,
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

    let env = context.cloudflare?.env as Env | undefined;
    if (!env) {
      try {
        env = getRuntimeEnv();
      } catch (runtimeError) {
        console.error("Second opinion action missing env context", {
          hasContext: !!context,
          hasCloudflare: !!context?.cloudflare,
          error: runtimeError instanceof Error ? runtimeError.message : null,
        });
        return data<ActionData>(
          {
            success: false,
            error: "Server configuration error. Please try again.",
          },
          { status: 500 },
        );
      }
    }

    const { language: requestLanguage } = await resolveRequestLanguage(request);
    const formData = await request.formData();
    const intent = formData.get("intent");
    if (intent !== "second-opinion") {
      return data<ActionData>(
        { success: false, error: "unknown_intent" },
        { status: 400 },
      );
    }

    const guidelineId = parseString(formData.get("guidelineId"));
    if (!guidelineId) {
      return data<ActionData>(
        { success: false, intent, error: "missing_guideline" },
        { status: 400 },
      );
    }

    const contextHash = parseString(formData.get("contextHash"));

    const question = parseString(formData.get("question"));
    const questions = question ? [question] : undefined;

    const job = await scheduleSecondOpinionJob(env, {
      patientId: user.id,
      guidelineId,
      userId: user.id,
      userRole: user.role,
      contextHash: contextHash ?? undefined,
      questions,
      force: formData.get("force") === "1",
      language: requestLanguage,
    });

    return data<ActionData>({
      success: true,
      intent,
      guidelineId,
      jobId: job.jobId,
    });
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    if (error instanceof PaymentRequiredError) {
      return data<ActionData>({
        success: false,
        intent: "second-opinion",
        error: "payment_required",
        creditBalance: error.creditBalance,
        freeTrialRemaining: error.freeTrialRemaining,
      });
    }
    console.error("Second opinion action error", error);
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

export default function SecondOpinionPage() {
  const { analyses, jobs } = useLoaderData<typeof loader>();
  const revalidator = useRevalidator();
  const t = useTranslations().dashboard.secondOpinionPage;
  const latestAnalyses = useMemo(() => {
    const sortedAnalyses = [...analyses].sort((a, b) => {
      const aTime = a.generatedAt ? new Date(a.generatedAt).getTime() : 0;
      const bTime = b.generatedAt ? new Date(b.generatedAt).getTime() : 0;
      return bTime - aTime;
    });
    const seenGuidelines = new Set<string>();
    return sortedAnalyses.filter((analysis) => {
      if (seenGuidelines.has(analysis.guidelineId)) {
        return false;
      }
      seenGuidelines.add(analysis.guidelineId);
      return true;
    });
  }, [analyses]);
  const displayedAnalyses = useMemo(() => {
    const hasCurrentPlanAnalysis = latestAnalyses.some(
      (analysis) =>
        analysis.guidelineId === SECOND_OPINION_BASELINE_GUIDELINE_ID,
    );
    if (hasCurrentPlanAnalysis) {
      return latestAnalyses;
    }
    return [
      {
        id: "current-care-plan-placeholder",
        guidelineId: SECOND_OPINION_BASELINE_GUIDELINE_ID,
        contextHash: "",
        comprehensiveReport: null,
        executiveSummary: null,
        overallAssessment: null,
        complianceScore: null,
        status: "completed",
        currentStage: null,
        generatedAt: null,
        secondOpinions: [],
      },
      ...latestAnalyses,
    ];
  }, [latestAnalyses]);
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

  const secondOpinionJobs = useMemo(
    () => jobs.filter((job) => job.type === "second-opinion"),
    [jobs],
  );

  const pendingJobs = secondOpinionJobs.filter((job) =>
    isGuidelineJobPending(job),
  );

  const hasPendingJobs = pendingJobs.length > 0;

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
      longestRunningJob < 60000
        ? 2000
        : longestRunningJob < 120000
          ? 4000
          : 8000;

    const timer = setInterval(() => {
      revalidator.revalidate();
    }, interval);

    return () => clearInterval(timer);
  }, [pendingJobs, revalidator]);

  return (
    <div className="space-y-8">
      <header className="sr-only">
        <h1>{t?.title ?? "Independent Second Opinion"}</h1>
        <p>
          {t?.description ??
            "Request a candid second opinion on your current diagnosis and treatment plan—no separate guideline analysis required."}
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>{t?.title ?? "Independent Second Opinion"}</CardTitle>
          <CardDescription>
            {t?.description ??
              "Request a candid second opinion on your current diagnosis and treatment plan—no separate guideline analysis required."}
          </CardDescription>
        </CardHeader>
      </Card>

      {hasPendingJobs && (
        <div className="space-y-4">
          {pendingJobs.map((job) => (
            <SecondOpinionProgressCard
              key={job.id}
              job={job}
              guidelineId={
                job.guidelineId ??
                t?.progress?.unknownGuideline ??
                "Guideline analysis"
              }
            />
          ))}
        </div>
      )}

      {displayedAnalyses.map((analysis) => (
        <SecondOpinionSection
          key={analysis.id}
          analysis={analysis}
          jobs={secondOpinionJobs}
          onJobQueued={notifyJobQueued}
        />
      ))}
    </div>
  );
}

function SecondOpinionSection({
  analysis,
  jobs,
  onJobQueued,
}: {
  analysis: GuidelineAnalysisView;
  jobs: GuidelineJobView[];
  onJobQueued: (jobId?: string | null) => void;
}) {
  const t = useTranslations().dashboard.secondOpinionPage;
  const { language: uiLanguage } = useI18n();
  const isCurrentPlan =
    analysis.guidelineId === SECOND_OPINION_BASELINE_GUIDELINE_ID;
  const sectionExtras =
    (t?.section as {
      currentPlanLabel?: string;
      currentPlanDescription?: string;
      currentPlanTemplate?: string;
    }) ?? {};
  const guidelineLabel =
    (isCurrentPlan &&
      (sectionExtras.currentPlanLabel ?? "Current diagnosis & treatment")) ||
    analysis.guidelineId;
  const guidelineDescription = (() => {
    const time = formatRelative(analysis.generatedAt);
    if (isCurrentPlan && !analysis.generatedAt) {
      return (
        sectionExtras.currentPlanDescription ??
        "Uses your latest records—no prior guideline analysis required."
      );
    }
    const template = isCurrentPlan
      ? (sectionExtras.currentPlanTemplate ?? "Latest care context {time}")
      : (t?.section?.latestAnalysisTemplate ?? "Latest analysis {time}");
    return template.replace("{time}", time);
  })();
  const opinionFetcher = useFetcher<ActionData>();
  const latestOpinion = useMemo(() => {
    const match = analysis.secondOpinions.find(
      (opinion) => (opinion.language ?? "en") === uiLanguage,
    );
    return match ?? analysis.secondOpinions[0] ?? null;
  }, [analysis.secondOpinions, uiLanguage]);
  const latestRelevantJob = useMemo(() => {
    const matchByHash = jobs.find(
      (job) =>
        job.guidelineId === analysis.guidelineId &&
        (job.language ?? "en") === uiLanguage &&
        job.contextHash === analysis.contextHash,
    );
    if (matchByHash) return matchByHash;
    if (!analysis.contextHash) {
      return (
        jobs.find(
          (job) =>
            job.guidelineId === analysis.guidelineId &&
            (job.language ?? "en") === uiLanguage,
        ) ?? null
      );
    }
    return null;
  }, [analysis.contextHash, analysis.guidelineId, jobs, uiLanguage]);
  const pendingJob =
    latestRelevantJob && isGuidelineJobPending(latestRelevantJob)
      ? latestRelevantJob
      : null;

  const [question, setQuestion] = useState("");
  const [clearedOpinionId, setClearedOpinionId] = useState<string | null>(null);
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const handleOpinionSubmit = useCallback(() => {
    if (latestOpinion) {
      setClearedOpinionId(latestOpinion.id);
    }
  }, [latestOpinion]);
  const lastProcessedJobRef = useRef<string | null>(null);

  useEffect(() => {
    const result = opinionFetcher.data;
    if (result?.success && result.intent === "second-opinion") {
      // Only show toast if this is a new job we haven't processed yet
      if (result.jobId && result.jobId !== lastProcessedJobRef.current) {
        lastProcessedJobRef.current = result.jobId;
        onJobQueued(result.jobId);
        const toastTitle = t?.toasts.queuedTitle ?? "Second opinion requested";
        const template =
          t?.toasts.queuedDescriptionTemplate ??
          "{guideline} will refresh in a few minutes.";
        const description = template.replace("{guideline}", guidelineLabel);
        toast.success(toastTitle, { description });
        setQuestion("");
      }
    } else if (result?.success === false && opinionFetcher.state === "idle") {
      // Only show error when fetcher has finished loading
      // Don't show toast for payment_required - we show inline UI instead
      if (result.error !== "payment_required") {
        const errorTitle =
          t?.toasts.errorTitle ?? "Unable to queue second opinion";
        toast.error(errorTitle, {
          description: result.error,
        });
      }
      setClearedOpinionId(null);
    }
  }, [
    onJobQueued,
    opinionFetcher.data,
    opinionFetcher.state,
    t?.toasts?.queuedTitle,
    t?.toasts?.queuedDescriptionTemplate,
    t?.toasts?.errorTitle,
    guidelineLabel,
  ]);

  useEffect(() => {
    if (!clearedOpinionId) return;
    if (!latestOpinion) return;
    if (latestOpinion.id !== clearedOpinionId) {
      setClearedOpinionId(null);
      return;
    }
    if (latestRelevantJob && latestRelevantJob.status === "failed") {
      setClearedOpinionId(null);
    }
  }, [clearedOpinionId, latestOpinion, latestRelevantJob]);

  const hasPendingJob = Boolean(pendingJob);
  const isClearingOpinion = Boolean(
    clearedOpinionId && latestOpinion && clearedOpinionId === latestOpinion.id,
  );
  const isRefreshingOpinion = hasPendingJob || isClearingOpinion;
  const shouldShowOpinion = Boolean(latestOpinion) && !isRefreshingOpinion;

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

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="font-semibold text-xl">
              {guidelineLabel}
            </CardTitle>
            <CardDescription>{guidelineDescription}</CardDescription>
          </div>
          {pendingJob && (
            <Badge variant="outline" className="text-xs">
              {formatGuidelineJobStatus(pendingJob)}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {analysis.executiveSummary && (
          <div>
            <h3 className="mb-2 flex items-center gap-2 font-semibold text-sm">
              <BookOpenCheckIcon className="size-4 text-sky-600" />
              {t?.section.summaryHeading ?? "Guideline Summary"}
            </h3>
            <div className="text-muted-foreground text-sm leading-relaxed [&>*]:text-muted-foreground [&>*]:text-sm [&>*]:leading-relaxed">
              <Streamdown>{analysis.executiveSummary}</Streamdown>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <h3 className="mb-3 font-semibold text-sm">
              {t?.section.defaultQuestionsHeading ??
                "Default Clinical Questions"}
            </h3>
            <div className="space-y-2 rounded-lg border bg-muted/30 p-4">
              <p className="text-muted-foreground text-xs leading-relaxed">
                {t?.section.defaultQuestionsIntro ??
                  "Our comprehensive second opinion automatically addresses:"}
              </p>
              <ul className="ml-4 list-disc space-y-1.5 text-muted-foreground text-xs">
                <li>
                  <span className="font-medium text-foreground">
                    {t?.section.defaultQuestionsItems.diagnostic.title ??
                      "Diagnostic certainty:"}
                  </span>{" "}
                  {t?.section.defaultQuestionsItems.diagnostic.description ??
                    "Are there gaps in the diagnostic workup or additional tests that should be considered?"}
                </li>
                <li>
                  <span className="font-medium text-foreground">
                    {t?.section.defaultQuestionsItems.treatment.title ??
                      "Treatment alignment:"}
                  </span>{" "}
                  {t?.section.defaultQuestionsItems.treatment.description ??
                    "Does the current treatment plan align with evidence-based standards of care?"}
                </li>
                <li>
                  <span className="font-medium text-foreground">
                    {t?.section.defaultQuestionsItems.alternatives.title ??
                      "Alternative options:"}
                  </span>{" "}
                  {t?.section.defaultQuestionsItems.alternatives.description ??
                    "Are there other evidence-backed therapies or clinical trials that should be explored right now?"}
                </li>
                <li>
                  <span className="font-medium text-foreground">
                    {t?.section.defaultQuestionsItems.biomarkers.title ??
                      "Biomarker-driven opportunities:"}
                  </span>{" "}
                  {t?.section.defaultQuestionsItems.biomarkers.description ??
                    "Based on available biomarkers, are there targeted therapies or precision medicine approaches to consider?"}
                </li>
                <li>
                  <span className="font-medium text-foreground">
                    {t?.section.defaultQuestionsItems.gaps.title ??
                      "Critical gaps:"}
                  </span>{" "}
                  {t?.section.defaultQuestionsItems.gaps.description ??
                    "What are the most important next steps or information gaps that need to be addressed?"}
                </li>
              </ul>
            </div>
          </div>

          <opinionFetcher.Form
            method="post"
            className="space-y-4"
            onSubmit={handleOpinionSubmit}
          >
            <input type="hidden" name="intent" value="second-opinion" />
            <input
              type="hidden"
              name="guidelineId"
              value={analysis.guidelineId}
            />
            {analysis.contextHash ? (
              <input
                type="hidden"
                name="contextHash"
                value={analysis.contextHash}
              />
            ) : null}

            <details className="group">
              <summary className="cursor-pointer text-muted-foreground text-sm hover:text-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="text-xs">▸</span>
                  <span className="group-open:hidden">
                    Add a specific focus question (optional)
                  </span>
                  <span className="hidden group-open:inline">
                    Add a specific focus question (optional)
                  </span>
                </span>
              </summary>

              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    className="font-medium text-foreground text-sm"
                    htmlFor={`question-${analysis.id}`}
                  >
                    {t?.form.questionLabel ?? "Your specific question"}
                  </label>
                  <span className="text-muted-foreground text-xs">
                    {(
                      t?.form.counterTemplate ?? "{count} / 500 characters"
                    ).replace("{count}", String(question.length))}
                  </span>
                </div>

                <Textarea
                  id={`question-${analysis.id}`}
                  name="question"
                  value={question}
                  onChange={(event) =>
                    setQuestion(event.target.value.slice(0, 500))
                  }
                  placeholder={
                    t?.form.placeholder ??
                    "e.g. Should we consider switching to combination therapy given the recent scan results?"
                  }
                  rows={3}
                  className="resize-none"
                />

                <p className="text-muted-foreground text-xs">
                  {t?.form.helper ??
                    "This will be addressed in addition to the default clinical questions above."}
                </p>
              </div>
            </details>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="submit"
                disabled={opinionFetcher.state !== "idle" || !!pendingJob}
                className="w-full sm:w-auto"
              >
                {pendingJob
                  ? (t?.form.submitQueuedLabel ?? "Queued")
                  : (t?.form.submitLabel ?? "Request Second Opinion")}
              </Button>
              {pendingJob && (
                <p className="text-muted-foreground text-xs">
                  {t?.form.queuedHelper ??
                    "We'll send a notification once the report is ready (typically 2-5 minutes)."}
                </p>
              )}
            </div>
          </opinionFetcher.Form>

          {paymentRequired && paymentData && (
            <Alert
              variant="destructive"
              className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950"
            >
              <AlertCircleIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <AlertTitle className="text-amber-800 dark:text-amber-200">
                Credits Required
              </AlertTitle>
              <AlertDescription className="text-amber-700 dark:text-amber-300">
                <p className="mb-3">
                  You don't have enough credits to request a second opinion.
                  Each analysis costs {CREDITS_PER_ANALYSIS} credits.
                </p>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  {paymentData.creditBalance > 0 && (
                    <span>
                      {paymentData.creditBalance} credit
                      {paymentData.creditBalance !== 1 ? "s" : ""} available
                    </span>
                  )}
                  {paymentData.freeTrialRemaining > 0 && (
                    <span>
                      {paymentFreeTrialRunsRemaining} free run
                      {paymentFreeTrialRunsRemaining !== 1 ? "s" : ""} left (
                      {paymentData.freeTrialRemaining} free trial credit
                      {paymentData.freeTrialRemaining !== 1 ? "s" : ""})
                    </span>
                  )}
                </div>
                <div className="mt-4">
                  <Button
                    size="sm"
                    onClick={() => setShowPurchaseDialog(true)}
                    className="bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600"
                  >
                    <SparklesIcon className="mr-2 h-4 w-4" />
                    Purchase Credits
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </div>

        {shouldShowOpinion && latestOpinion ? (
          <SecondOpinionDisplay
            opinion={latestOpinion}
            guidelineId={analysis.guidelineId}
          />
        ) : isRefreshingOpinion ? (
          <div className="rounded-lg border border-dashed bg-muted/30 p-4">
            <p className="font-semibold text-sm">
              {t?.section.inProgressTitle ?? "Second Opinion in Progress"}
            </p>
            <p className="text-muted-foreground text-sm">
              {t?.section.inProgressDescriptionFallback ??
                "Processing your second opinion..."}
            </p>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            {t?.list.noOpinionYet ??
              "No second opinion generated yet for this guideline."}
          </p>
        )}
      </CardContent>

      <PurchaseCreditsDialog
        open={showPurchaseDialog}
        onOpenChange={setShowPurchaseDialog}
      />
    </Card>
  );
}

function SecondOpinionDisplay({
  opinion,
  guidelineId,
}: {
  opinion: GuidelineAnalysisView["secondOpinions"][number];
  guidelineId: string;
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const guidelineLabel =
    guidelineId === SECOND_OPINION_BASELINE_GUIDELINE_ID
      ? "Current diagnosis & treatment"
      : guidelineId;

  if (!opinion.report) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Second Opinion</CardTitle>
          <CardDescription>Report data unavailable.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const report = normalizeSecondOpinionReport(opinion.report);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Independent Second Opinion</CardTitle>
        <CardDescription>
          {guidelineLabel} • Generated {formatRelative(opinion.generatedAt)}
        </CardDescription>
      </CardHeader>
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
              Overview
            </TabsTrigger>
            <TabsTrigger
              value="diagnosis"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              Diagnosis
            </TabsTrigger>
            <TabsTrigger
              value="treatment"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              Treatment
            </TabsTrigger>
            <TabsTrigger
              value="critical"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              Critical
            </TabsTrigger>
            <TabsTrigger
              value="actions"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              Actions
            </TabsTrigger>
            <TabsTrigger
              value="candid"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              Candid
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <ExecutiveSummaryTab report={report} />
          </TabsContent>

          <TabsContent value="diagnosis">
            <DiagnosticReviewTab report={report} />
          </TabsContent>

          <TabsContent value="treatment">
            <TreatmentOptionsTab report={report} />
          </TabsContent>

          <TabsContent value="critical">
            <CriticalIssuesTab report={report} />
          </TabsContent>

          <TabsContent value="actions">
            <ActionPlanTab report={report} />
          </TabsContent>

          <TabsContent value="candid">
            <CandidAssessmentTab report={report} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function parseString(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function isGuidelineJobPending(job: GuidelineJobView | null | undefined) {
  if (!job) return false;
  return job.status === "queued" || job.status === "processing";
}

function formatGuidelineJobStatus(job: GuidelineJobView) {
  if (job.status === "completed") return "Completed";
  if (job.status === "failed") return "Failed";
  if (job.status === "processing") return "Processing";
  if (job.status === "queued") return "Queued";
  return job.status;
}

function formatRelative(date: string | Date | number | null | undefined) {
  if (!date) {
    return "unknown";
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
    return "unknown";
  }
}
