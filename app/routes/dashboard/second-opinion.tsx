import { SECOND_OPINION_BASELINE_GUIDELINE_ID } from "@workers/second-opinion/types";
import { getRuntimeEnv } from "@workers/shared/bindings";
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
import { PageHeader } from "~/components/layout/page-header";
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
import { useAuthUser } from "~/hooks/use-auth-user";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import {
  CREDITS_PER_ANALYSIS,
  getRunsFromCredits,
} from "~/lib/constants/credits";
import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { useAdaptivePolling } from "~/lib/hooks/use-adaptive-polling";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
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
  metaTitle: string;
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
      error:
        | "missing_guideline"
        | "server_configuration_error"
        | "unexpected_error"
        | "unknown_intent"
        | string;
    }
  | {
      success: false;
      intent: "second-opinion";
      error: "payment_required";
      creditBalance: number;
      freeTrialRemaining: number;
    };

type SecondOpinionActionError = Extract<
  ActionData,
  { success: false }
>["error"];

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

export const meta: MetaFunction<typeof loader> = ({ data, matches }) => [
  {
    title:
      data?.metaTitle ??
      getMetaDictionary(matches).dashboard.secondOpinionPage.metaTitle,
  },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.secondOpinionPage.breadcrumb"),
    to: ROUTE_PATH,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }

  const [analyses, jobs] = await Promise.all([
    fetchGuidelineAnalyses(user.id),
    fetchGuidelineJobs(user.id),
  ]);
  const redactedAnalyses = analyses.map((analysis) => ({
    ...analysis,
    secondOpinions: analysis.secondOpinions.map((opinion) => ({
      ...opinion,
      report: opinion.report
        ? ({
            ...opinion.report,
            candidAssessment: undefined,
          } as unknown as NonNullable<typeof opinion.report>)
        : opinion.report,
    })),
  }));
  const redactedJobs = jobs.map((job) => {
    if (job.type !== "second-opinion") {
      return job;
    }

    if (!job.result || typeof job.result !== "object") {
      return job;
    }

    if (Array.isArray(job.result)) {
      return job;
    }

    const result = job.result as Record<string, unknown>;
    if ("candidAssessment" in result) {
      const { candidAssessment: _candidAssessment, ...rest } = result;
      return { ...job, result: rest };
    }

    if (
      "report" in result &&
      result.report &&
      typeof result.report === "object" &&
      !Array.isArray(result.report)
    ) {
      const report = result.report as Record<string, unknown>;
      if ("candidAssessment" in report) {
        const { candidAssessment: _candidAssessment, ...rest } = report;
        return { ...job, result: { ...result, report: rest } };
      }
    }

    return job;
  });

  const { language } = await resolveRequestLanguage(request);
  const metaTitle =
    getMergedDictionary(language).dashboard.secondOpinionPage.metaTitle;

  return data<LoaderData>({
    patient: { name: user.name ?? null },
    analyses: redactedAnalyses,
    jobs: redactedJobs,
    metaTitle,
  });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & { context: RouteLoaderContext }) {
  try {
    const { user } = await requireUser(request);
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
            error: "server_configuration_error",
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
        error: "unexpected_error",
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

  useAdaptivePolling({
    pendingItems: pendingJobs,
    poll: () => revalidator.revalidate(),
    isEnabled: pendingJobs.length > 0,
  });

  return (
    <div className="space-y-8">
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
              guidelineId={job.guidelineId ?? t.progress.unknownGuideline}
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
  const formatRelativeTime = useRelativeTimeFormatter();
  const opinionFetcher = useFetcher<ActionData>();
  const [question, setQuestion] = useState("");
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const guidelineLabel = t.section.carePlanLabel;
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
        const toastTitle = t.toasts.queuedTitle;
        const template = t.toasts.queuedDescriptionTemplate;
        const description = template.replace("{guideline}", guidelineLabel);
        toast.success(toastTitle, { description });
        setQuestion("");
      }
    } else if (result?.success === false && opinionFetcher.state === "idle") {
      if (!shouldPromptForPayment) {
        const errorTitle = t.toasts.errorTitle;
        toast.error(errorTitle, {
          description: resolveActionError(result.error, t),
        });
      }
    }
  }, [
    guidelineLabel,
    onJobQueued,
    opinionFetcher.data,
    opinionFetcher.state,
    shouldPromptForPayment,
    t,
  ]);

  useEffect(() => {
    if (!shouldPromptForPayment) return;
    setShowPurchaseDialog(true);
    toast.error(
      paymentRequired ? t.toasts.paymentRequired : t.credits.reserveError,
    );
  }, [paymentRequired, shouldPromptForPayment, t]);

  const latestAnalysisTimestamp =
    latestOpinion?.generatedAt ?? analysis.generatedAt;

  return (
    <Card className="overflow-hidden border-slate-200 bg-gradient-to-br from-sky-50 via-white to-indigo-50 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900">
      <CardHeader className="pb-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 font-semibold text-sky-800 text-xs shadow-sm ring-1 ring-sky-100 dark:bg-slate-800/70 dark:text-sky-100 dark:ring-slate-700">
            <SparklesIcon className="h-4 w-4" />
            {t.title}
          </div>
          <PageHeader
            size="lg"
            title={t.title}
            description={t.description}
            actions={
              pendingJob ? (
                <Badge variant="outline" className="text-xs">
                  {formatGuidelineJobStatus(pendingJob, t.statuses)}
                </Badge>
              ) : undefined
            }
            className="sm:flex-col lg:flex-row"
            titleClassName="text-2xl leading-none sm:text-3xl"
            descriptionClassName="max-w-3xl text-base text-slate-800 leading-relaxed dark:text-slate-200"
            actionsClassName="self-start lg:self-auto"
          />
          <p className="font-medium text-slate-600 text-xs dark:text-slate-300">
            {t.section.currentPlanDescription}
          </p>
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4 rounded-xl border border-white/60 bg-white/70 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
          <div>
            <h3 className="mb-2 flex items-center gap-2 font-semibold text-slate-900 text-sm dark:text-slate-100">
              {t.section.defaultQuestionsHeading}
            </h3>
            <p className="text-muted-foreground text-xs">
              {t.section.defaultQuestionsIntro}
            </p>
          </div>
          <div className="sm:hidden">
            <details className="rounded-lg border border-slate-200 bg-white/80 p-3 text-xs shadow-sm dark:border-slate-800/60 dark:bg-slate-900/80">
              <summary className="cursor-pointer font-semibold text-foreground">
                {t.section.viewDefaultQuestions}
              </summary>
              <div className="mt-3 space-y-2">
                <QuestionListItem
                  title={t.section.defaultQuestionsItems.diagnostic.title}
                  description={
                    t.section.defaultQuestionsItems.diagnostic.description
                  }
                />
                <QuestionListItem
                  title={t.section.defaultQuestionsItems.treatment.title}
                  description={
                    t.section.defaultQuestionsItems.treatment.description
                  }
                />
                <QuestionListItem
                  title={t.section.defaultQuestionsItems.alternatives.title}
                  description={
                    t.section.defaultQuestionsItems.alternatives.description
                  }
                />
                <QuestionListItem
                  title={t.section.defaultQuestionsItems.biomarkers.title}
                  description={
                    t.section.defaultQuestionsItems.biomarkers.description
                  }
                />
                <QuestionListItem
                  title={t.section.defaultQuestionsItems.gaps.title}
                  description={t.section.defaultQuestionsItems.gaps.description}
                />
              </div>
            </details>
          </div>
          <div className="hidden grid-cols-2 gap-3 sm:grid">
            <QuestionListItem
              title={t.section.defaultQuestionsItems.diagnostic.title}
              description={
                t.section.defaultQuestionsItems.diagnostic.description
              }
            />
            <QuestionListItem
              title={t.section.defaultQuestionsItems.treatment.title}
              description={
                t.section.defaultQuestionsItems.treatment.description
              }
            />
            <QuestionListItem
              title={t.section.defaultQuestionsItems.alternatives.title}
              description={
                t.section.defaultQuestionsItems.alternatives.description
              }
            />
            <QuestionListItem
              title={t.section.defaultQuestionsItems.biomarkers.title}
              description={
                t.section.defaultQuestionsItems.biomarkers.description
              }
            />
            <QuestionListItem
              title={t.section.defaultQuestionsItems.gaps.title}
              description={t.section.defaultQuestionsItems.gaps.description}
            />
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-white/60 bg-white/90 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
          <div className="space-y-1">
            <p className="font-semibold text-foreground text-sm">
              {latestAnalysisTimestamp
                ? t.section.latestAnalysisTemplate.replace(
                    "{time}",
                    formatRelative(
                      latestAnalysisTimestamp,
                      t.section.unknownTime,
                      formatRelativeTime,
                    ),
                  )
                : t.section.latestRecordsTitle}
            </p>
            <p className="text-muted-foreground text-xs">
              {t.section.latestRecordsSubtitle}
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
                  {t.form.summaryToggleLabel}
                </label>
                <span
                  id="focus-question-counter"
                  className="text-muted-foreground text-xs"
                >
                  {t.form.counterTemplate.replace(
                    "{count}",
                    String(question.length),
                  )}
                </span>
              </div>
              <Textarea
                id="focus-question"
                name="question"
                value={question}
                onChange={(event) =>
                  setQuestion(event.target.value.slice(0, 500))
                }
                placeholder={t.form.placeholder}
                rows={3}
                aria-describedby="focus-question-helper focus-question-counter"
                className="resize-none"
              />
              <p
                id="focus-question-helper"
                className="text-muted-foreground text-xs"
              >
                {t.form.helper}
              </p>
            </div>

            {pendingJob && (
              <div
                className="rounded-md border border-sky-100 bg-sky-50 px-3 py-2 text-sky-900 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-sky-100"
                aria-live="polite"
              >
                {t.form.refreshingHelper}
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
                  ? formatGuidelineJobStatus(pendingJob, t.statuses)
                  : t.form.submitLabel}
              </Button>
              {pendingJob && (
                <p className="text-muted-foreground text-xs" aria-live="polite">
                  {t.form.queuedHelper}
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
                {t.credits.creditsRequiredTitle}
              </AlertTitle>
              <AlertDescription className="text-amber-700 dark:text-amber-300">
                <p className="mb-3">
                  {paymentRequired
                    ? t.credits.notEnoughCredits.replace(
                        "{credits}",
                        String(CREDITS_PER_ANALYSIS),
                      )
                    : t.credits.couldNotReserve}
                </p>
                {paymentData && (
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    {paymentData.creditBalance > 0 && (
                      <span>
                        {t.credits.availableBalance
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
                        {t.credits.freeTrialRemaining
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
                    {t.credits.purchaseButton}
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
  const formatRelativeTime = useRelativeTimeFormatter();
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
              {t.section.cardTitle}
            </CardTitle>
            <CardDescription>
              {latestAnalysisTimestamp
                ? t.section.latestAnalysisTemplate.replace(
                    "{time}",
                    formatRelative(
                      latestAnalysisTimestamp,
                      t.section.unknownTime,
                      formatRelativeTime,
                    ),
                  )
                : t.section.latestRecordsTitle}
            </CardDescription>
          </div>
          {pendingJob && (
            <Badge variant="outline" className="text-xs">
              {formatGuidelineJobStatus(pendingJob, t.statuses)}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {shouldShowOpinion && latestOpinion ? (
          <SecondOpinionDisplay opinion={latestOpinion} />
        ) : isRefreshingOpinion ? (
          <div className="rounded-lg border border-dashed bg-muted/30 p-4">
            <p className="font-semibold text-sm">{t.section.inProgressTitle}</p>
            <p className="text-muted-foreground text-sm">
              {t.section.inProgressDescriptionFallback}
            </p>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">{t.list.noOpinionYet}</p>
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
  const { user } = useAuthUser();
  const t = useTranslations().dashboard.secondOpinionPage;
  const formatRelativeTime = useRelativeTimeFormatter();
  const canViewCandid = isCaregiverRole(user.role) || user.role === "admin";

  if (!opinion.report) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t.breadcrumb}</CardTitle>
          <CardDescription>{t.section.noReportData}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const report = normalizeSecondOpinionReport(
    opinion.report,
    t.report.fallback,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.section.cardTitle}</CardTitle>
        <CardDescription>
          {t.section.generatedTemplate.replace(
            "{time}",
            formatRelative(
              opinion.generatedAt,
              t.section.unknownTime,
              formatRelativeTime,
            ),
          )}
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
              {t.tabs.overview}
            </TabsTrigger>
            <TabsTrigger
              value="diagnosis"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              {t.tabs.diagnosis}
            </TabsTrigger>
            <TabsTrigger
              value="treatment"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              {t.tabs.treatment}
            </TabsTrigger>
            <TabsTrigger
              value="critical"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              {t.tabs.critical}
            </TabsTrigger>
            <TabsTrigger
              value="actions"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              {t.tabs.actions}
            </TabsTrigger>
            {canViewCandid ? (
              <TabsTrigger
                value="candid"
                className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
              >
                {t.tabs.candid}
              </TabsTrigger>
            ) : null}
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

          {canViewCandid ? (
            <TabsContent value="candid">
              <CandidAssessmentTab report={report} />
            </TabsContent>
          ) : null}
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

function resolveGuidelineJobDisplayStatus(
  job: GuidelineJobView,
): GuidelineJobView["status"] {
  if (job.status !== "queued") return job.status;
  if (job.completedAt) return "completed";
  if (job.startedAt || job.currentStage) return "processing";
  return "queued";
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

function formatGuidelineJobStatus(
  job: GuidelineJobView,
  t: ReturnType<
    typeof useTranslations
  >["dashboard"]["secondOpinionPage"]["statuses"],
) {
  const status = resolveGuidelineJobDisplayStatus(job);
  if (status === "completed") return t.completed;
  if (status === "failed") return t.failed;
  if (status === "processing") return t.processing;
  if (status === "queued") return t.queued;
  return status;
}

function formatRelative(
  date: string | Date | number | null | undefined,
  unknownLabel: string,
  formatRelativeTime: (isoString: string) => string,
) {
  if (!date) {
    return unknownLabel;
  }
  try {
    const dateString =
      typeof date === "number"
        ? new Date(date).toISOString()
        : date instanceof Date
          ? date.toISOString()
          : date;
    return formatRelativeTime(dateString);
  } catch {
    return unknownLabel;
  }
}

function resolveActionError(
  error: SecondOpinionActionError,
  t: ReturnType<typeof useTranslations>["dashboard"]["secondOpinionPage"],
) {
  switch (error) {
    case "unknown_intent":
      return t.errors.unknownIntent;
    case "missing_guideline":
      return t.errors.missingGuideline;
    case "server_configuration_error":
      return t.errors.serverConfiguration;
    case "unexpected_error":
      return t.errors.unexpected;
    default:
      return typeof error === "string" && error.trim()
        ? error
        : t.errors.unexpected;
  }
}
