import { SECOND_OPINION_BASELINE_GUIDELINE_ID } from "@workers/second-opinion/types";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { AlertCircleIcon, SparklesIcon } from "lucide-react";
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
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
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
const CURRENT_PLAN_PLACEHOLDER: GuidelineAnalysisView = {
  id: "current-care-plan-placeholder",
  guidelineId: SECOND_OPINION_BASELINE_GUIDELINE_ID,
  contextHash: "",
  language: "en",
  comprehensiveReport: null,
  executiveSummary: null,
  overallAssessment: null,
  complianceScore: null,
  status: "completed",
  currentStage: null,
  generatedAt: null,
  secondOpinions: [],
};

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

    const languageResolution = await resolveEffectiveAiLanguageResolution({
      request,
      user,
    });
    recordAiLanguageResolution({
      env,
      feature: "second-opinion",
      userRole: user.role,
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
      jobId: job.jobId ?? undefined,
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
  const primaryAnalysis = useMemo(() => {
    return (
      latestAnalyses.find(
        (analysis) =>
          analysis.guidelineId === SECOND_OPINION_BASELINE_GUIDELINE_ID,
      ) ??
      latestAnalyses[0] ??
      CURRENT_PLAN_PLACEHOLDER
    );
  }, [latestAnalyses]);
  const displayedAnalyses = useMemo(() => {
    return primaryAnalysis ? [primaryAnalysis] : [];
  }, [primaryAnalysis]);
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

      <SecondOpinionHero
        analysis={primaryAnalysis}
        jobs={secondOpinionJobs}
        onJobQueued={notifyJobQueued}
      />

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
        />
      ))}
    </div>
  );
}

function SecondOpinionHero({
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
  const opinionFetcher = useFetcher<ActionData>();
  const section =
    (t?.section as unknown as Record<string, string | undefined>) ?? {};
  const [question, setQuestion] = useState("");
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const guidelineLabel = t?.progress?.unknownGuideline ?? "Your care plan";
  const latestOpinion = useMemo(
    () => getLatestSecondOpinion(analysis, uiLanguage),
    [analysis, uiLanguage],
  );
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
  }, [jobs, analysis, uiLanguage]);

  const pendingJob =
    latestRelevantJob && isGuidelineJobPending(latestRelevantJob)
      ? latestRelevantJob
      : null;

  const lastProcessedJobRef = useRef<string | null>(null);

  useEffect(() => {
    const result = opinionFetcher.data;
    if (result?.success && result.intent === "second-opinion") {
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
      if (!shouldPromptForPayment) {
        const errorTitle =
          t?.toasts.errorTitle ?? "Unable to queue second opinion";
        toast.error(errorTitle, {
          description: result.error,
        });
      }
    }
  }, [
    guidelineLabel,
    onJobQueued,
    opinionFetcher.data,
    opinionFetcher.state,
    shouldPromptForPayment,
    t?.toasts?.errorTitle,
    t?.toasts?.queuedDescriptionTemplate,
    t?.toasts?.queuedTitle,
  ]);

  useEffect(() => {
    if (!shouldPromptForPayment) return;
    setShowPurchaseDialog(true);
    toast.error(
      paymentRequired
        ? (t?.toasts?.paymentRequired ??
            "Add credits to request a second opinion.")
        : (t?.credits?.reserveError ??
            "Add credits to continue. We couldn't reserve credits for this request."),
    );
  }, [
    paymentRequired,
    shouldPromptForPayment,
    t?.credits?.reserveError,
    t?.toasts?.paymentRequired,
  ]);

  const heroDescription =
    t?.description ??
    "Request a candid, NCCN-informed second opinion that reviews diagnostic certainty, uncovers treatment gaps, and outlines precise next steps tailored to your case.";
  const latestAnalysisTimestamp =
    latestOpinion?.generatedAt ?? analysis.generatedAt;

  return (
    <Card className="overflow-hidden border-slate-200 bg-gradient-to-br from-sky-50 via-white to-indigo-50 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 font-semibold text-sky-800 text-xs shadow-sm ring-1 ring-sky-100 dark:bg-slate-800/70 dark:text-sky-100 dark:ring-slate-700">
              <SparklesIcon className="h-4 w-4" />
              {t?.title ?? "Independent Second Opinion"}
            </div>
            <CardTitle className="text-2xl sm:text-3xl">
              {t?.title ?? "Independent Second Opinion"}
            </CardTitle>
            <CardDescription className="max-w-3xl text-base text-slate-800 leading-relaxed dark:text-slate-200">
              {heroDescription}
            </CardDescription>
            <p className="font-medium text-slate-600 text-xs dark:text-slate-300">
              {section.currentPlanDescription ??
                "We automatically use your latest care context—no guideline selection needed."}
            </p>
          </div>
          {pendingJob && (
            <Badge variant="outline" className="self-start text-xs">
              {formatGuidelineJobStatus(pendingJob)}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4 rounded-xl border border-white/60 bg-white/70 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
          <div>
            <h3 className="mb-2 flex items-center gap-2 font-semibold text-slate-900 text-sm dark:text-slate-100">
              {t?.section.defaultQuestionsHeading ??
                "Default Clinical Questions"}
            </h3>
            <p className="text-muted-foreground text-xs">
              {t?.section.defaultQuestionsIntro ??
                "Our comprehensive second opinion automatically addresses:"}
            </p>
          </div>
          <div className="sm:hidden">
            <details className="rounded-lg border border-slate-200 bg-white/80 p-3 text-xs shadow-sm dark:border-slate-800/60 dark:bg-slate-900/80">
              <summary className="cursor-pointer font-semibold text-foreground">
                {section.viewDefaultQuestions ?? "View default questions"}
              </summary>
              <div className="mt-3 space-y-2">
                <QuestionListItem
                  title={
                    t?.section?.defaultQuestionsItems?.diagnostic?.title ??
                    "Diagnostic certainty:"
                  }
                  description={
                    t?.section?.defaultQuestionsItems?.diagnostic
                      ?.description ??
                    "Are there gaps in the diagnostic workup or additional tests that should be considered?"
                  }
                />
                <QuestionListItem
                  title={
                    t?.section?.defaultQuestionsItems?.treatment?.title ??
                    "Treatment alignment:"
                  }
                  description={
                    t?.section?.defaultQuestionsItems?.treatment?.description ??
                    "Does the current treatment plan align with evidence-based standards of care?"
                  }
                />
                <QuestionListItem
                  title={
                    t?.section?.defaultQuestionsItems?.alternatives?.title ??
                    "Alternative options:"
                  }
                  description={
                    t?.section?.defaultQuestionsItems?.alternatives
                      ?.description ??
                    "Are there other evidence-backed therapies or clinical trials that should be explored right now?"
                  }
                />
                <QuestionListItem
                  title={
                    t?.section?.defaultQuestionsItems?.biomarkers?.title ??
                    "Biomarker-driven opportunities:"
                  }
                  description={
                    t?.section?.defaultQuestionsItems?.biomarkers
                      ?.description ??
                    "Based on available biomarkers, are there targeted therapies or precision medicine approaches to consider?"
                  }
                />
                <QuestionListItem
                  title={
                    t?.section?.defaultQuestionsItems?.gaps?.title ??
                    "Critical gaps:"
                  }
                  description={
                    t?.section?.defaultQuestionsItems?.gaps?.description ??
                    "What are the most important next steps or information gaps that need to be addressed?"
                  }
                />
              </div>
            </details>
          </div>
          <div className="hidden grid-cols-2 gap-3 sm:grid">
            <QuestionListItem
              title={
                t?.section?.defaultQuestionsItems?.diagnostic?.title ??
                "Diagnostic certainty:"
              }
              description={
                t?.section?.defaultQuestionsItems?.diagnostic?.description ??
                "Are there gaps in the diagnostic workup or additional tests that should be considered?"
              }
            />
            <QuestionListItem
              title={
                t?.section?.defaultQuestionsItems?.treatment?.title ??
                "Treatment alignment:"
              }
              description={
                t?.section?.defaultQuestionsItems?.treatment?.description ??
                "Does the current treatment plan align with evidence-based standards of care?"
              }
            />
            <QuestionListItem
              title={
                t?.section?.defaultQuestionsItems?.alternatives?.title ??
                "Alternative options:"
              }
              description={
                t?.section?.defaultQuestionsItems?.alternatives?.description ??
                "Are there other evidence-backed therapies or clinical trials that should be explored right now?"
              }
            />
            <QuestionListItem
              title={
                t?.section?.defaultQuestionsItems?.biomarkers?.title ??
                "Biomarker-driven opportunities:"
              }
              description={
                t?.section?.defaultQuestionsItems?.biomarkers?.description ??
                "Based on available biomarkers, are there targeted therapies or precision medicine approaches to consider?"
              }
            />
            <QuestionListItem
              title={
                t?.section?.defaultQuestionsItems?.gaps?.title ??
                "Critical gaps:"
              }
              description={
                t?.section?.defaultQuestionsItems?.gaps?.description ??
                "What are the most important next steps or information gaps that need to be addressed?"
              }
            />
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-white/60 bg-white/90 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
          <div className="space-y-1">
            <p className="font-semibold text-foreground text-sm">
              {latestAnalysisTimestamp
                ? (
                    section.latestAnalysisTemplate ?? "Latest update {time}"
                  ).replace("{time}", formatRelative(latestAnalysisTimestamp))
                : (section.latestRecordsTitle ??
                  "Using your latest records—no prior analysis needed.")}
            </p>
            <p className="text-muted-foreground text-xs">
              {section.latestRecordsSubtitle ??
                "Tied to your most recent records automatically."}
            </p>
          </div>
          <opinionFetcher.Form method="post" className="space-y-3">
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

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  className="font-semibold text-foreground text-sm"
                  htmlFor="focus-question"
                >
                  {t?.form.questionLabel ?? "Add a specific focus question"}
                </label>
                <span
                  id="focus-question-counter"
                  className="text-muted-foreground text-xs"
                >
                  {(
                    t?.form.counterTemplate ?? "{count} / 500 characters"
                  ).replace("{count}", String(question.length))}
                </span>
              </div>
              <Textarea
                id="focus-question"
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
                aria-describedby="focus-question-helper focus-question-counter"
                className="resize-none"
              />
              <p
                id="focus-question-helper"
                className="text-muted-foreground text-xs"
              >
                {t?.form.helper ??
                  "This will be addressed in addition to the default clinical questions above."}
              </p>
            </div>

            {pendingJob && (
              <div
                className="rounded-md border border-sky-100 bg-sky-50 px-3 py-2 text-sky-900 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-sky-100"
                aria-live="polite"
              >
                {t?.form.queuedHelper ??
                  "Refreshing your second opinion—typically 2–5 minutes."}
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="submit"
                disabled={opinionFetcher.state !== "idle" || !!pendingJob}
                className="w-full sm:w-auto"
              >
                <SparklesIcon className="mr-2 h-4 w-4" />
                {pendingJob
                  ? (t?.form.submitQueuedLabel ?? "Queued")
                  : (t?.form.submitLabel ?? "Request Second Opinion")}
              </Button>
              {pendingJob && (
                <p className="text-muted-foreground text-xs" aria-live="polite">
                  {t?.form.queuedHelper ??
                    "We'll send a notification once the report is ready (typically 2-5 minutes)."}
                </p>
              )}
            </div>
          </opinionFetcher.Form>

          {shouldPromptForPayment && (
            <Alert
              variant="destructive"
              className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950"
            >
              <AlertCircleIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <AlertTitle className="text-amber-800 dark:text-amber-200">
                {t?.credits?.creditsRequiredTitle ?? "Credits Required"}
              </AlertTitle>
              <AlertDescription className="text-amber-700 dark:text-amber-300">
                <p className="mb-3">
                  {paymentRequired
                    ? (
                        t?.credits?.notEnoughCredits ??
                        "Not enough credits. Each analysis costs {credits} credits."
                      ).replace("{credits}", String(CREDITS_PER_ANALYSIS))
                    : (t?.credits?.couldNotReserve ??
                      "We couldn't reserve credits for this request. Add credits and try again.")}
                </p>
                {paymentData && (
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    {paymentData.creditBalance > 0 && (
                      <span>
                        {(
                          t?.credits?.availableBalance ??
                          "{balance} credit{s} available"
                        )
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
                        {(
                          t?.credits?.freeTrialRemaining ??
                          "{remaining} free run{s_runs} left ({total} free trial credit{s_credits})"
                        )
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
                    <SparklesIcon className="mr-2 h-4 w-4" />
                    {t?.credits?.purchaseButton ?? "Purchase Credits"}
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
      <PurchaseCreditsDialog
        open={showPurchaseDialog}
        onOpenChange={setShowPurchaseDialog}
      />
    </Card>
  );
}

function QuestionListItem({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-1 rounded-lg border border-slate-100 bg-white/80 p-3 text-xs shadow-sm dark:border-slate-800/60 dark:bg-slate-900/80">
      <p className="font-medium text-foreground">{title}</p>
      <p className="text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}

function SecondOpinionSection({
  analysis,
  jobs,
}: {
  analysis: GuidelineAnalysisView;
  jobs: GuidelineJobView[];
}) {
  const t = useTranslations().dashboard.secondOpinionPage;
  const { language: uiLanguage } = useI18n();
  const section =
    (t?.section as unknown as Record<string, string | undefined>) ?? {};
  const latestOpinion = useMemo(
    () => getLatestSecondOpinion(analysis, uiLanguage),
    [analysis, uiLanguage],
  );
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

  const hasPendingJob = Boolean(pendingJob);
  const isRefreshingOpinion = hasPendingJob;
  const shouldShowOpinion = Boolean(latestOpinion) && !isRefreshingOpinion;
  const latestAnalysisTimestamp =
    latestOpinion?.generatedAt ?? analysis.generatedAt;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="font-semibold text-xl">
              {section.cardTitle ?? "Independent Second Opinion"}
            </CardTitle>
            <CardDescription>
              {latestAnalysisTimestamp
                ? (
                    section.latestAnalysisTemplate ?? "Latest update {time}"
                  ).replace("{time}", formatRelative(latestAnalysisTimestamp))
                : (section.latestRecordsTitle ??
                  "Uses your latest records—no prior analysis required.")}
            </CardDescription>
          </div>
          {pendingJob && (
            <Badge variant="outline" className="text-xs">
              {formatGuidelineJobStatus(pendingJob)}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {shouldShowOpinion && latestOpinion ? (
          <SecondOpinionDisplay opinion={latestOpinion} />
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
    </Card>
  );
}

function SecondOpinionDisplay({
  opinion,
}: {
  opinion: GuidelineAnalysisView["secondOpinions"][number];
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const t = useTranslations().dashboard.secondOpinionPage;

  if (!opinion.report) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t?.title ?? "Second Opinion"}</CardTitle>
          <CardDescription>
            {t?.section?.noReportData ?? "Report data unavailable."}
          </CardDescription>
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
          Generated {formatRelative(opinion.generatedAt)}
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
              {t?.tabs?.overview ?? "Overview"}
            </TabsTrigger>
            <TabsTrigger
              value="diagnosis"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              {t?.tabs?.diagnosis ?? "Diagnosis"}
            </TabsTrigger>
            <TabsTrigger
              value="treatment"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              {t?.tabs?.treatment ?? "Treatment"}
            </TabsTrigger>
            <TabsTrigger
              value="critical"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              {t?.tabs?.critical ?? "Critical"}
            </TabsTrigger>
            <TabsTrigger
              value="actions"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              {t?.tabs?.actions ?? "Actions"}
            </TabsTrigger>
            <TabsTrigger
              value="candid"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              {t?.tabs?.candid ?? "Candid"}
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

function getLatestSecondOpinion(
  analysis: GuidelineAnalysisView,
  language: string,
) {
  const latestMatch = analysis.secondOpinions.find(
    (opinion) => (opinion.language ?? "en") === language,
  );
  return latestMatch ?? analysis.secondOpinions[0] ?? null;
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
