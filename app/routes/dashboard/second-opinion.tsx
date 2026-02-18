import { SECOND_OPINION_BASELINE_GUIDELINE_ID } from "@workers/second-opinion/types";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import {
  AlertCircleIcon,
  CopyIcon,
  PrinterIcon,
  SparklesIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  Link,
  redirect,
  useFetcher,
  useLoaderData,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { PurchaseCreditsDialog } from "~/components/billing";
import { PageHeader } from "~/components/layout/page-header";
import { AiDataQualityCard } from "~/components/patient/ai-data-quality-card";
import { PageFeedback } from "~/components/patient/page-feedback";
import {
  type ReportViewMode,
  ReportViewModeToggle,
} from "~/components/patient/report-view-mode-toggle";
import { SecondOpinionPatientOverview } from "~/components/patient/second-opinion/SecondOpinionPatientOverview";
import { SecondOpinionProgressCard } from "~/components/patient/second-opinion/SecondOpinionProgressCard";
import { PrintMedicalDisclaimer } from "~/components/reports/PrintMedicalDisclaimer";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
import { ActionPlanTab } from "~/components/second-opinion/ActionPlanTab";
import { CandidAssessmentTab } from "~/components/second-opinion/CandidAssessmentTab";
import { CriticalIssuesTab } from "~/components/second-opinion/CriticalIssuesTab";
import { DiagnosticReviewTab } from "~/components/second-opinion/DiagnosticReviewTab";
import { ExecutiveSummaryTab } from "~/components/second-opinion/ExecutiveSummaryTab";
import { TreatmentOptionsTab } from "~/components/second-opinion/TreatmentOptionsTab";
import { ConfidenceBadge } from "~/components/second-opinion/utils";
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
import { useAuthUser } from "~/hooks/use-auth-user";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import {
  CREDITS_PER_ANALYSIS,
  getRunsFromCredits,
} from "~/lib/constants/credits";
import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  patientContextSnapshots,
  secondOpinionReports,
} from "~/lib/database/schema";
import { useAdaptivePolling } from "~/lib/hooks/use-adaptive-polling";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { TranslationDictionary } from "~/lib/i18n/types";
import {
  fetchGuidelineAnalyses,
  fetchGuidelineJobs,
  type GuidelineAnalysisView,
  type GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import { normalizeSecondOpinionReport } from "~/lib/second-opinion/report";
import { getSnapshotDataHash } from "~/lib/services/patient-context.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { scheduleSecondOpinionJob } from "~/lib/services/second-opinion-worker.server";
import { formatDate } from "~/lib/utils";
import { trackUxEvent } from "~/lib/ux-analytics/client";
import { requireUser } from "~/middlewares/auth-guard";

type LoaderData = {
  patient: { name: string | null };
  analyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
  hasLanguageMismatchData: boolean;
  metaTitle: string;
  latestSnapshotHash: string | null;
  latestSnapshotDataHash: string | null;
  snapshotMetaByHash: Record<
    string,
    { documentCount: number; dataHash: string | null }
  >;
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
  breadcrumb: (t: (key: string) => string) => [
    { label: t("dashboard.explore.breadcrumb"), to: "/dashboard/explore" },
    { label: t("dashboard.secondOpinionPage.breadcrumb"), to: ROUTE_PATH },
  ],
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver/overview");
  }

  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  const aiLanguage = languageResolution.language;

  const [
    analyses,
    jobs,
    hasMismatchRuns,
    hasMismatchSecondOpinions,
    hasMismatchJobs,
  ] = await Promise.all([
    fetchGuidelineAnalyses(user.id, { language: aiLanguage }),
    fetchGuidelineJobs(user.id, { language: aiLanguage }),
    db
      .select({ one: sql<number>`1` })
      .from(guidelineAnalysisRuns)
      .where(
        and(
          eq(guidelineAnalysisRuns.patientId, user.id),
          ne(
            sql<string>`coalesce(${guidelineAnalysisRuns.language}, ${DEFAULT_LANGUAGE})`,
            aiLanguage,
          ),
        ),
      )
      .limit(1)
      .then((rows) => rows.length > 0),
    db
      .select({ one: sql<number>`1` })
      .from(secondOpinionReports)
      .where(
        and(
          eq(secondOpinionReports.patientId, user.id),
          ne(
            sql<string>`coalesce(${secondOpinionReports.language}, ${DEFAULT_LANGUAGE})`,
            aiLanguage,
          ),
        ),
      )
      .limit(1)
      .then((rows) => rows.length > 0),
    db
      .select({ one: sql<number>`1` })
      .from(guidelineJobs)
      .where(
        and(
          eq(guidelineJobs.patientId, user.id),
          ne(
            sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
            aiLanguage,
          ),
        ),
      )
      .limit(1)
      .then((rows) => rows.length > 0),
  ]);
  const hasLanguageMismatchData =
    hasMismatchRuns || hasMismatchSecondOpinions || hasMismatchJobs;

  const contextHashes = Array.from(
    new Set(
      analyses
        .map((analysis) => analysis.contextHash)
        .filter((hash): hash is string => Boolean(hash?.trim())),
    ),
  );

  const [snapshotRows, latestSnapshot] = await Promise.all([
    contextHashes.length > 0
      ? db
          .select({
            inputHash: patientContextSnapshots.inputHash,
            documentCount: patientContextSnapshots.documentCount,
            metadata: patientContextSnapshots.metadata,
          })
          .from(patientContextSnapshots)
          .where(
            and(
              eq(patientContextSnapshots.patientId, user.id),
              inArray(patientContextSnapshots.inputHash, contextHashes),
            ),
          )
      : Promise.resolve([]),
    db
      .select({
        inputHash: patientContextSnapshots.inputHash,
        metadata: patientContextSnapshots.metadata,
      })
      .from(patientContextSnapshots)
      .where(eq(patientContextSnapshots.patientId, user.id))
      .orderBy(desc(patientContextSnapshots.generatedAt))
      .limit(1)
      .then((rows) => rows[0] ?? null),
  ]);

  const snapshotMetaByHash = Object.fromEntries(
    snapshotRows.map((row) => [
      row.inputHash,
      {
        documentCount: row.documentCount,
        dataHash: getSnapshotDataHash(row.metadata ?? null),
      },
    ]),
  );
  const latestSnapshotHash = latestSnapshot?.inputHash ?? null;
  const latestSnapshotDataHash = getSnapshotDataHash(
    latestSnapshot?.metadata ?? null,
  );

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
    hasLanguageMismatchData,
    metaTitle,
    latestSnapshotHash,
    latestSnapshotDataHash,
    snapshotMetaByHash,
  });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & { context: RouteLoaderContext }) {
  try {
    const { user } = await requireUser(request);
    if (!isPatientRole(user.role)) {
      throw redirect("/dashboard/caregiver/overview");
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

    const job = await scheduleSecondOpinionJob(env, {
      patientId: user.id,
      guidelineId,
      userId: user.id,
      userRole: user.role,
      contextHash: contextHash ?? undefined,
      force: formData.get("force") === "1",
      language: requestLanguage,
    });

    return data<ActionData>({
      success: true,
      intent,
      guidelineId,
      jobId: job.jobId ?? undefined,
      cached: job.cached ?? false,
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
  const { analyses, jobs, patient, hasLanguageMismatchData } =
    useLoaderData<typeof loader>();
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
      {hasLanguageMismatchData &&
        analyses.length === 0 &&
        jobs.length === 0 && (
          <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
            <AlertCircleIcon className="h-4 w-4" />
            <AlertTitle>{t.languageMismatch.title}</AlertTitle>
            <AlertDescription className="space-y-3">
              <p>{t.languageMismatch.description}</p>
              <Button asChild variant="outline" size="sm">
                <Link to="/dashboard/guidelines">
                  {t.languageMismatch.regenerateButton}
                </Link>
              </Button>
            </AlertDescription>
          </Alert>
        )}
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
          patientName={patient.name}
        />
      ))}

      <PageFeedback page="dashboard_second_opinion" />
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
  const failedJob =
    latestRelevantJob?.status === "failed" ? latestRelevantJob : null;

  const lastProcessedJobRef = useRef<string | null>(null);
  const lastHandledInfoRef = useRef<string | null>(null);
  const lastHandledPaymentErrorDataRef = useRef<unknown>(null);

  useEffect(() => {
    const result = opinionFetcher.data;
    if (result?.success && result.intent === "second-opinion") {
      if (result.cached) {
        const alreadyLatestMessage = t.toasts.alreadyLatest;
        if (alreadyLatestMessage !== lastHandledInfoRef.current) {
          toast.info(alreadyLatestMessage);
          lastHandledInfoRef.current = alreadyLatestMessage;
        }
        return;
      }
      if (result.jobId && result.jobId !== lastProcessedJobRef.current) {
        lastProcessedJobRef.current = result.jobId;
        onJobQueued(result.jobId);
        const toastTitle = t.toasts.queuedTitle;
        const template = t.toasts.queuedDescriptionTemplate;
        const description = template.replace("{guideline}", guidelineLabel);
        toast.success(toastTitle, { description });
        lastHandledInfoRef.current = null;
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
    if (lastHandledPaymentErrorDataRef.current === opinionFetcher.data) return;

    setShowPurchaseDialog(true);
    toast.error(
      paymentRequired ? t.toasts.paymentRequired : t.credits.reserveError,
    );
    lastHandledPaymentErrorDataRef.current = opinionFetcher.data;
  }, [paymentRequired, shouldPromptForPayment, t, opinionFetcher.data]);

  const latestAnalysisTimestamp =
    latestOpinion?.generatedAt ?? analysis.generatedAt;

  return (
    <Card className="overflow-hidden border border-border/60 bg-muted/20 shadow-sm dark:bg-muted/10 print:hidden">
      <CardHeader className="pb-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-background/60 px-3 py-1 font-semibold text-foreground text-xs shadow-sm ring-1 ring-border/60 dark:bg-background/40">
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
            descriptionClassName="max-w-3xl text-base text-muted-foreground leading-relaxed"
            actionsClassName="self-start lg:self-auto"
          />
          <p className="font-medium text-muted-foreground text-sm">
            {t.section.currentPlanDescription}
          </p>
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="min-w-0 space-y-4 rounded-xl border border-white/60 bg-white/70 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
          <div>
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

        <div className="min-w-0 space-y-4 rounded-xl border border-white/60 bg-white/90 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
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

          {failedJob && (
            <Alert variant="destructive">
              <AlertCircleIcon className="h-4 w-4" />
              <AlertTitle>{t.progress.stages.failed.title}</AlertTitle>
              <AlertDescription>{t.progress.errors.generic}</AlertDescription>
            </Alert>
          )}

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
  patientName,
}: {
  analysis: GuidelineAnalysisView;
  jobs: GuidelineJobView[];
  patientName: string | null;
}) {
  const dictionary = useTranslations();
  const t = dictionary.dashboard.secondOpinionPage;
  const reportCopy = dictionary.common.reports;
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
  const failedJob =
    latestRelevantJob?.status === "failed" ? latestRelevantJob : null;

  const hasPendingJob = Boolean(pendingJob);
  const isRefreshingOpinion = hasPendingJob;
  const shouldShowOpinion = Boolean(latestOpinion) && !isRefreshingOpinion;
  const latestAnalysisTimestamp =
    latestOpinion?.generatedAt ?? analysis.generatedAt;
  const printDateLabel = latestAnalysisTimestamp
    ? formatDate(latestAnalysisTimestamp, "yyyy-MM-dd")
    : "";
  const printLanguageLabel = latestOpinion?.language ?? uiLanguage;

  return (
    <div className="print-report-root space-y-6 print:p-8 print:pt-0">
      <div className="hidden print:mb-8 print:block">
        <PrintReportHeader
          title={t.printHeader.title}
          subtitle={t.printHeader.subtitle}
          tagline={reportCopy.tagline}
          rows={[
            {
              label: reportCopy.fields.patient,
              value: patientName ?? reportCopy.anonymousPatient,
            },
            {
              label: reportCopy.fields.generated,
              value: printDateLabel,
            },
            {
              label: reportCopy.fields.guideline,
              value: analysis.guidelineId,
            },
            {
              label: reportCopy.fields.language,
              value: printLanguageLabel,
            },
          ]}
        />
      </div>

      {shouldShowOpinion && latestOpinion ? (
        <SecondOpinionDisplay
          opinion={latestOpinion}
          patientName={patientName}
          analysisContextHash={analysis.contextHash}
        />
      ) : (
        <Card className="print:border-none print:shadow-none">
          <CardHeader className="print:hidden">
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
            {isRefreshingOpinion ? (
              <div className="rounded-lg border border-dashed bg-muted/30 p-4">
                <p className="font-semibold text-sm">
                  {t.section.inProgressTitle}
                </p>
                <p className="text-muted-foreground text-sm">
                  {t.section.inProgressDescriptionFallback}
                </p>
              </div>
            ) : failedJob ? (
              <Alert variant="destructive">
                <AlertCircleIcon className="h-4 w-4" />
                <AlertTitle>{t.progress.stages.failed.title}</AlertTitle>
                <AlertDescription>{t.progress.errors.generic}</AlertDescription>
              </Alert>
            ) : (
              <p className="text-muted-foreground text-sm">
                {t.list.noOpinionYet}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <PrintMedicalDisclaimer className="print:mt-12" />
    </div>
  );
}

function SecondOpinionDisplay({
  opinion,
  patientName,
  analysisContextHash,
}: {
  opinion: GuidelineAnalysisView["secondOpinions"][number];
  patientName: string | null;
  analysisContextHash: string;
}) {
  const [detailsTab, setDetailsTab] = useState("overview");
  const [reportViewMode, setReportViewMode] =
    useState<ReportViewMode>("simple");
  const clinicalDetailsRef = useRef<HTMLDivElement | null>(null);
  const { user } = useAuthUser();
  const dictionary = useTranslations();
  const t = dictionary.dashboard.secondOpinionPage;
  const patientOverviewCopy = t.patientOverview;
  const formatRelativeTime = useRelativeTimeFormatter();
  const canViewCandid = isCaregiverRole(user.role) || user.role === "admin";
  const loaderData = useLoaderData<typeof loader>();
  const snapshotMeta = loaderData.snapshotMetaByHash[analysisContextHash];
  const snapshotDocumentCount = snapshotMeta?.documentCount ?? null;
  const analysisSnapshotDataHash = snapshotMeta?.dataHash ?? null;
  const hasNewerData =
    loaderData.latestSnapshotDataHash && analysisSnapshotDataHash
      ? loaderData.latestSnapshotDataHash !== analysisSnapshotDataHash
      : Boolean(
          loaderData.latestSnapshotHash &&
            analysisContextHash &&
            loaderData.latestSnapshotHash !== analysisContextHash,
        );

  if (!opinion.report) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="font-semibold text-xl">
            {t.breadcrumb}
          </CardTitle>
          <CardDescription>{t.section.noReportData}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const report = normalizeSecondOpinionReport(
    opinion.report,
    t.report.fallback,
  );
  const diagnosticQualityNote = report.diagnosticCertainty.diagnosticQuality
    ?.replace(/\s+/g, " ")
    .trim();
  const trimmedDiagnosticQualityNote =
    diagnosticQualityNote && diagnosticQualityNote.length > 180
      ? `${diagnosticQualityNote.slice(0, 177)}...`
      : diagnosticQualityNote || null;

  const handleCopyReport = async () => {
    const markdown = formatSecondOpinionReportMarkdown({
      report,
      referenceId: opinion.id,
      patientName,
      generatedAt: opinion.generatedAt,
      language: opinion.language,
      reportTitle: t.printHeader.title,
      reportCopy: dictionary.common.reports,
    });
    try {
      await navigator.clipboard.writeText(markdown);
      toast.success(t.toasts.copied);
    } catch {
      toast.error(t.toasts.copyFailed);
    }
  };

  const handlePrintReport = () => {
    if (typeof window === "undefined") return;
    void trackUxEvent("second_opinion_print_clicked");
    const cleanup = () => document.body.classList.remove("is-print-report");
    document.body.classList.add("is-print-report");
    window.addEventListener("afterprint", cleanup, { once: true });
    window.print();
  };

  const openClinicalDetails = (tab?: string) => {
    if (tab) {
      setDetailsTab(tab);
    }

    setReportViewMode("clinical");

    if (typeof window === "undefined") return;
    window.setTimeout(() => {
      clinicalDetailsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 0);
  };

  const handleReportViewModeChange = (mode: ReportViewMode) => {
    if (mode === "clinical") {
      openClinicalDetails();
      return;
    }

    setReportViewMode("simple");
    if (typeof window === "undefined") return;
    window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 0);
  };

  return (
    <Card className="print:border-none print:shadow-none">
      <CardHeader className="print:hidden">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="font-semibold text-xl">
              {t.section.cardTitle}
            </CardTitle>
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
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyReport}
              title={t.reportActions.copyFullReport}
              aria-label={t.reportActions.copyFullReport}
            >
              <CopyIcon className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrintReport}
              title={t.reportActions.printReport}
              aria-label={t.reportActions.printReport}
            >
              <PrinterIcon className="size-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="print:hidden">
          <div className="space-y-6 pt-4">
            <ReportViewModeToggle
              value={reportViewMode}
              onChange={handleReportViewModeChange}
            />

            <AiDataQualityCard
              updatedAt={opinion.generatedAt}
              documentCount={snapshotDocumentCount}
              confidence={
                <ConfidenceBadge confidence={report.overallConfidence} />
              }
              hasNewerData={hasNewerData}
              notes={
                trimmedDiagnosticQualityNote
                  ? [trimmedDiagnosticQualityNote]
                  : undefined
              }
            />

            <SecondOpinionPatientOverview
              report={report}
              onViewActionPlan={() => openClinicalDetails("actions")}
              onViewAllQuestions={() => openClinicalDetails("actions")}
            />

            {reportViewMode === "clinical" ? (
              <div
                ref={clinicalDetailsRef}
                className="space-y-3 rounded-lg border border-border/60 bg-muted/10 p-4"
              >
                <div className="space-y-1">
                  <h3 className="font-semibold text-sm">
                    {patientOverviewCopy.clinicalDetailsTitle}
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {patientOverviewCopy.clinicalDetailsDescription}
                  </p>
                </div>

                <div className="rounded-lg border border-border/60 bg-background">
                  <Tabs
                    value={detailsTab}
                    onValueChange={(value) => setDetailsTab(value)}
                    className="w-full"
                  >
                    <div className="border-b bg-muted/5 px-4 py-3">
                      <div className="rounded-lg bg-muted p-1">
                        <TabsList className="scrollbar-hide scroll-momentum flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto bg-transparent p-0 md:h-auto md:flex-wrap md:overflow-visible">
                          <TabsTrigger
                            value="overview"
                            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background/70 data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                            title={t.tabs.overview}
                          >
                            {t.tabs.overview}
                          </TabsTrigger>
                          <TabsTrigger
                            value="diagnosis"
                            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background/70 data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                            title={t.tabs.diagnosis}
                          >
                            {t.tabs.diagnosis}
                          </TabsTrigger>
                          <TabsTrigger
                            value="treatment"
                            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background/70 data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                            title={t.tabs.treatment}
                          >
                            {t.tabs.treatment}
                          </TabsTrigger>
                          <TabsTrigger
                            value="critical"
                            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background/70 data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                            title={t.tabs.critical}
                          >
                            {t.tabs.critical}
                          </TabsTrigger>
                          <TabsTrigger
                            value="actions"
                            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background/70 data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                            title={t.tabs.actions}
                          >
                            {t.tabs.actions}
                          </TabsTrigger>
                          {canViewCandid ? (
                            <TabsTrigger
                              value="candid"
                              className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background/70 data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                              title={t.tabs.candid}
                            >
                              {t.tabs.candid}
                            </TabsTrigger>
                          ) : null}
                        </TabsList>
                      </div>
                    </div>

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
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="hidden space-y-10 print:block">
          <section className="space-y-3">
            <h2 className="font-semibold text-gray-900 text-lg">
              {t.tabs.overview}
            </h2>
            <ExecutiveSummaryTab report={report} />
          </section>

          <section className="print-break-before-page space-y-3">
            <h2 className="font-semibold text-gray-900 text-lg">
              {t.tabs.diagnosis}
            </h2>
            <DiagnosticReviewTab report={report} />
          </section>

          <section className="print-break-before-page space-y-3">
            <h2 className="font-semibold text-gray-900 text-lg">
              {t.tabs.treatment}
            </h2>
            <TreatmentOptionsTab report={report} />
          </section>

          <section className="print-break-before-page space-y-3">
            <h2 className="font-semibold text-gray-900 text-lg">
              {t.tabs.critical}
            </h2>
            <CriticalIssuesTab report={report} />
          </section>

          <section className="print-break-before-page space-y-3">
            <h2 className="font-semibold text-gray-900 text-lg">
              {t.tabs.actions}
            </h2>
            <ActionPlanTab report={report} />
          </section>

          {canViewCandid ? (
            <section className="print-break-before-page space-y-3">
              <h2 className="font-semibold text-gray-900 text-lg">
                {t.tabs.candid}
              </h2>
              <CandidAssessmentTab report={report} />
            </section>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function formatSecondOpinionReportMarkdown(input: {
  report: ReturnType<typeof normalizeSecondOpinionReport>;
  referenceId: string;
  patientName: string | null;
  generatedAt: string | null;
  language: string;
  reportTitle: string;
  reportCopy: TranslationDictionary["common"]["reports"];
}): string {
  const formatLabel = (value: string) =>
    value
      .trim()
      .replace(/_/g, " ")
      .replace(/\b\w/g, (match) => match.toUpperCase());

  const generatedAt = input.generatedAt
    ? formatDate(input.generatedAt, "yyyy-MM-dd", input.language)
    : formatDate(new Date(), "yyyy-MM-dd", input.language);

  const lines: string[] = [
    `# ${input.reportTitle}`,
    "",
    input.reportCopy.tagline,
    "",
    `- ${input.reportCopy.fields.patient}: ${input.patientName || input.reportCopy.anonymousPatient}`,
    `- ${input.reportCopy.fields.generated}: ${generatedAt}`,
    `- ${input.reportCopy.fields.language}: ${input.language}`,
    `- ${input.reportCopy.fields.overallConfidence}: ${formatLabel(input.report.overallConfidence)}`,
    "",
    "## Executive summary",
    input.report.executiveSummary.trim(),
  ];

  if (input.report.keyTakeaways.length > 0) {
    lines.push("", "## Key takeaways");
    for (const takeaway of input.report.keyTakeaways) {
      lines.push(`- ${takeaway.trim()}`);
    }
  }

  lines.push("", "## Diagnostic certainty");
  lines.push(
    `- Assessment: ${formatLabel(input.report.diagnosticCertainty.assessment)}`,
  );
  lines.push(
    `- Confidence: ${formatLabel(input.report.diagnosticCertainty.confidence)}`,
  );
  if (input.report.diagnosticCertainty.diagnosticQuality.trim()) {
    lines.push(
      `- Diagnostic quality: ${input.report.diagnosticCertainty.diagnosticQuality.trim()}`,
    );
  }
  if (input.report.diagnosticCertainty.explanation.trim()) {
    lines.push("", "### Explanation");
    lines.push(input.report.diagnosticCertainty.explanation.trim());
  }

  if (input.report.diagnosticCertainty.differentialDiagnoses.length > 0) {
    lines.push("", "### Differential diagnoses");
    for (const differential of input.report.diagnosticCertainty
      .differentialDiagnoses) {
      const headerParts = [
        differential.condition.trim(),
        differential.likelihood.trim(),
      ].filter(Boolean);
      lines.push(`- **${headerParts.join(" — ")}**`);
      if (differential.rationale.trim()) {
        lines.push(`  - Rationale: ${differential.rationale.trim()}`);
      }
    }
  }

  if (input.report.diagnosticCertainty.recommendedTests.length > 0) {
    lines.push("", "### Recommended tests");
    for (const test of input.report.diagnosticCertainty.recommendedTests) {
      lines.push(
        `- **${test.test.trim()}** (Urgency: ${formatLabel(test.urgency)}): ${test.rationale.trim()}`,
      );
    }
  }

  lines.push("", "## Treatment review");
  if (input.report.treatmentReview.currentApproachAssessment.trim()) {
    lines.push("### Current approach assessment");
    lines.push(input.report.treatmentReview.currentApproachAssessment.trim());
  }
  if (input.report.treatmentReview.alignmentWithStandards.trim()) {
    lines.push("", "### Alignment with standards");
    lines.push(input.report.treatmentReview.alignmentWithStandards.trim());
  }

  if (input.report.treatmentReview.alternativeOptions.length > 0) {
    lines.push("", "### Alternative options");
    for (const [
      index,
      option,
    ] of input.report.treatmentReview.alternativeOptions.entries()) {
      const tags = [
        option.evidenceLevel.trim()
          ? `Evidence: ${option.evidenceLevel.trim()}`
          : "",
        option.nccnCategory ? `NCCN: ${option.nccnCategory}` : "",
        option.confidence
          ? `Confidence: ${formatLabel(option.confidence)}`
          : "",
      ].filter(Boolean);
      lines.push(
        `${index + 1}. **${option.name.trim()}**${tags.length > 0 ? ` (${tags.join(", ")})` : ""}`,
      );
      if (option.rationale.trim()) {
        lines.push(`   - Rationale: ${option.rationale.trim()}`);
      }
      if (option.tradeoffs.trim()) {
        lines.push(`   - Tradeoffs: ${option.tradeoffs.trim()}`);
      }
    }
  }

  if (input.report.treatmentReview.clinicalTrialMatching.length > 0) {
    lines.push("", "### Clinical trial matching");
    for (const trial of input.report.treatmentReview.clinicalTrialMatching) {
      lines.push(`- **${trial.indication.trim()}**`);
      if (trial.biomarkers.length > 0) {
        lines.push(`  - Biomarkers: ${trial.biomarkers.join(", ")}`);
      }
      if (trial.keywords.length > 0) {
        lines.push(`  - Keywords: ${trial.keywords.join(", ")}`);
      }
    }
  }

  if (input.report.treatmentReview.emergingTherapies.length > 0) {
    lines.push("", "### Emerging therapies");
    for (const therapy of input.report.treatmentReview.emergingTherapies) {
      lines.push(`- **${therapy.therapy.trim()}**`);
      if (therapy.status.trim()) {
        lines.push(`  - Status: ${therapy.status.trim()}`);
      }
      if (therapy.relevance.trim()) {
        lines.push(`  - Relevance: ${therapy.relevance.trim()}`);
      }
    }
  }

  if (
    input.report.gapsIdentified.length > 0 ||
    input.report.redFlags.length > 0
  ) {
    lines.push("", "## Gaps and red flags");

    if (input.report.gapsIdentified.length > 0) {
      lines.push("### Gaps identified");
      for (const gap of input.report.gapsIdentified) {
        lines.push(
          `- **${gap.gap.trim()}** (Urgency: ${formatLabel(gap.urgency)}): ${gap.impact.trim()}`,
        );
      }
      lines.push("");
    }

    if (input.report.redFlags.length > 0) {
      lines.push("### Red flags");
      for (const flag of input.report.redFlags) {
        lines.push(
          `- **${flag.flag.trim()}** (Severity: ${formatLabel(flag.severity)}): ${flag.reasoning.trim()}`,
        );
      }
    }
  }

  if (input.report.questionsForOncologist.length > 0) {
    lines.push("", "## Questions for oncologist");
    const byPriority = new Map<
      string,
      typeof input.report.questionsForOncologist
    >();
    for (const question of input.report.questionsForOncologist) {
      const key = question.priority;
      const current = byPriority.get(key) ?? [];
      current.push(question);
      byPriority.set(key, current);
    }

    const priorityOrder = ["critical", "important", "helpful"] as const;
    for (const priority of priorityOrder) {
      const questions = byPriority.get(priority);
      if (!questions || questions.length === 0) continue;
      lines.push(`### ${formatLabel(priority)}`);
      for (const question of questions) {
        lines.push(`- ${question.question.trim()}`);
        if (question.context.trim()) {
          lines.push(`  - Context: ${question.context.trim()}`);
        }
      }
      lines.push("");
    }
  }

  if (input.report.patientActions.length > 0) {
    lines.push("", "## Patient actions");
    const byUrgency = new Map<string, typeof input.report.patientActions>();
    for (const action of input.report.patientActions) {
      const key = action.urgency;
      const current = byUrgency.get(key) ?? [];
      current.push(action);
      byUrgency.set(key, current);
    }

    const urgencyOrder = ["immediate", "high", "moderate", "routine"] as const;
    for (const urgency of urgencyOrder) {
      const actions = byUrgency.get(urgency);
      if (!actions || actions.length === 0) continue;
      lines.push(`### ${formatLabel(urgency)}`);
      for (const action of actions) {
        lines.push(`- ${action.action.trim()}`);
        if (action.rationale.trim()) {
          lines.push(`  - Rationale: ${action.rationale.trim()}`);
        }
      }
      lines.push("");
    }
  }

  if (input.report.candidAssessment.trim()) {
    lines.push("", "## Candid assessment");
    lines.push(input.report.candidAssessment.trim());
  }

  lines.push(
    "",
    "---",
    "",
    input.reportCopy.markdown.disclaimer,
    "",
    input.reportCopy.url,
  );

  return lines.join("\n").trim();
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
