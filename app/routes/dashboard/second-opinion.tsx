import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { AlertCircleIcon, CopyIcon, SparklesIcon } from "lucide-react";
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
  useParams,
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
import { VersionedAnalysisReportWorkspace } from "~/components/reports/analysis-report-workspace";
import { PrintMedicalDisclaimer } from "~/components/reports/PrintMedicalDisclaimer";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
import { ReportMedicalNotice } from "~/components/reports/ReportMedicalNotice";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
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
import { buildAnalysisReportMarkdown } from "~/lib/analysis-report/distribution";
import { analysisReportManifestV2Schema } from "~/lib/analysis-report/manifest";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import {
  CREDITS_PER_ANALYSIS,
  getRunsFromCredits,
} from "~/lib/constants/credits";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  guidelineJobs,
  patientContextSnapshots,
  secondOpinionReports,
} from "~/lib/database/schema";
import { usePollingSignatureRevalidation } from "~/lib/hooks/use-polling-signature-revalidation";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { TranslationDictionary } from "~/lib/i18n/types";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import {
  fetchSecondOpinionJobs,
  fetchSecondOpinionReports,
  fetchSelectedGuidelineId,
  type SecondOpinionJobView,
  type SecondOpinionReportView,
} from "~/lib/queries/second-opinion.server";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import { normalizeSecondOpinionReport } from "~/lib/second-opinion/report";
import { getSnapshotDataHash } from "~/lib/services/patient-context.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { scheduleSecondOpinionJob } from "~/lib/services/second-opinion-worker.server";
import { formatDate } from "~/lib/utils";
import { trackUxEvent } from "~/lib/ux-analytics/client";
import { requireUser } from "~/middlewares/auth-guard";

type LoaderData = {
  patient: { name: string | null };
  reports: SecondOpinionReportView[];
  jobs: SecondOpinionJobView[];
  selectedGuidelineId: string | null;
  hasLanguageMismatchData: boolean;
  metaTitle: string;
  latestSnapshotHash: string | null;
  latestSnapshotDataHash: string | null;
  snapshotMetaByHash: Record<
    string,
    { documentCount: number; dataHash: string | null }
  >;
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

export const meta: MetaFunction<typeof loader> = ({ data, matches }) => [
  {
    title:
      data?.metaTitle ??
      getMetaDictionary(matches).dashboard.secondOpinionPage.metaTitle,
  },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => [
    { label: t("dashboard.secondOpinionPage.breadcrumb"), to: ROUTE_PATH },
  ],
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const isDirectPatientToolRequest =
    new URL(request.url).pathname.replace(/\/$/, "") === ROUTE_PATH;
  if (isPatientRole(user.role) && isDirectPatientToolRequest) {
    throw new Response("forbidden", { status: 403 });
  }
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }

  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  const aiLanguage = languageResolution.language;
  let runtimeEnv: Env | undefined;
  try {
    runtimeEnv = getRuntimeEnv();
  } catch {
    runtimeEnv = undefined;
  }

  const [
    reports,
    jobs,
    selectedGuidelineId,
    hasMismatchReports,
    hasMismatchJobs,
  ] = await Promise.all([
    fetchSecondOpinionReports(user.id, {
      language: aiLanguage,
      includeCandidAssessment: false,
    }),
    fetchSecondOpinionJobs(user.id, {
      language: aiLanguage,
      includeCandidAssessment: false,
    }),
    fetchSelectedGuidelineId(user.id),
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
          eq(guidelineJobs.type, "second-opinion"),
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
  const hasLanguageMismatchData = hasMismatchReports || hasMismatchJobs;

  const contextHashes = Array.from(
    new Set(
      reports
        .map((report) => report.contextHash)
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

  const { language } = await resolveRequestLanguage(request);
  const metaTitle =
    getMergedDictionary(language).dashboard.secondOpinionPage.metaTitle;

  return data<LoaderData>({
    patient: { name: user.name ?? null },
    reports,
    jobs,
    selectedGuidelineId,
    hasLanguageMismatchData,
    metaTitle,
    latestSnapshotHash,
    latestSnapshotDataHash,
    snapshotMetaByHash,
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      runtimeEnv ?? {},
      "second_opinion",
    ),
  });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & { context: RouteLoaderContext }) {
  try {
    const { user } = await requireUser(request);
    const isDirectPatientToolRequest =
      new URL(request.url).pathname.replace(/\/$/, "") === ROUTE_PATH;
    if (isPatientRole(user.role) && isDirectPatientToolRequest) {
      throw new Response("forbidden", { status: 403 });
    }
    if (!isPatientRole(user.role)) {
      throw redirect("/dashboard/support");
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
  const { proxyPatientId } = useParams();
  const secondOpinionJobsPollUrl = proxyPatientId
    ? `/api/poll/second-opinion-jobs?patientId=${encodeURIComponent(proxyPatientId)}`
    : "/api/poll/second-opinion-jobs";
  const guidelinesPath = proxyPatientId
    ? `/dashboard/managed-patients/${proxyPatientId}/guidelines`
    : "/dashboard/guidelines";
  const {
    reports,
    jobs,
    patient,
    selectedGuidelineId,
    hasLanguageMismatchData,
    latestSnapshotHash,
    analysisReportV2Enabled,
  } = useLoaderData<typeof loader>();
  const revalidator = useRevalidator();
  const t = useTranslations().dashboard.secondOpinionPage;
  const latestReport = useMemo(() => {
    const sortedReports = [...reports].sort((a, b) => {
      const aTime = a.generatedAt ? new Date(a.generatedAt).getTime() : 0;
      const bTime = b.generatedAt ? new Date(b.generatedAt).getTime() : 0;
      return bTime - aTime;
    });
    return sortedReports[0] ?? null;
  }, [reports]);
  const displayedReports = useMemo(() => {
    return latestReport ? [latestReport] : [];
  }, [latestReport]);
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

  const secondOpinionJobs = jobs;

  const pendingJobs = secondOpinionJobs.filter((job) =>
    isSecondOpinionJobPending(job),
  );

  const hasPendingJobs = pendingJobs.length > 0;
  const handlePollingSignature = usePollingSignatureRevalidation({
    isActive: hasPendingJobs,
    revalidate: revalidator.revalidate,
  });

  useTargetedPolling<{ signature: string }, (typeof pendingJobs)[number]>({
    url: hasPendingJobs ? secondOpinionJobsPollUrl : null,
    isEnabled: hasPendingJobs,
    pendingItems: pendingJobs,
    onData: (payload) => {
      handlePollingSignature(payload?.signature);
    },
  });

  return (
    <div className="space-y-4 md:space-y-8">
      {hasLanguageMismatchData && reports.length === 0 && jobs.length === 0 && (
        <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
          <AlertCircleIcon className="h-4 w-4" />
          <AlertTitle>{t.languageMismatch.title}</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{t.languageMismatch.description}</p>
            <Button asChild variant="outline" size="sm">
              <Link to={guidelinesPath}>
                {t.languageMismatch.regenerateButton}
              </Link>
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <SecondOpinionHero
        report={latestReport}
        jobs={secondOpinionJobs}
        selectedGuidelineId={selectedGuidelineId}
        latestSnapshotHash={latestSnapshotHash}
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

      {displayedReports.map((report) => (
        <SecondOpinionSection
          key={report.id}
          report={report}
          jobs={secondOpinionJobs}
          patientName={patient.name}
          analysisReportV2Enabled={analysisReportV2Enabled}
          defaultView={proxyPatientId ? "clinical" : "simple"}
        />
      ))}

      <PageFeedback page="dashboard_second_opinion" className="print:hidden" />
    </div>
  );
}

function SecondOpinionHero({
  report,
  jobs,
  selectedGuidelineId,
  latestSnapshotHash,
  onJobQueued,
}: {
  report: SecondOpinionReportView | null;
  jobs: SecondOpinionJobView[];
  selectedGuidelineId: string | null;
  latestSnapshotHash: string | null;
  onJobQueued: (jobId?: string | null) => void;
}) {
  const t = useTranslations().dashboard.secondOpinionPage;
  const formatRelativeTime = useRelativeTimeFormatter();
  const opinionFetcher = useFetcher<ActionData>();
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const guidelineLabel = t.section.carePlanLabel;
  const latestOpinion = report;
  const targetGuidelineId = selectedGuidelineId ?? latestOpinion?.guidelineId;
  const targetContextHash =
    latestSnapshotHash ?? latestOpinion?.contextHash ?? null;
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
    if (!targetGuidelineId) {
      return jobs[0] ?? null;
    }
    if (targetContextHash) {
      const matchByHash = jobs.find(
        (job) =>
          job.guidelineId === targetGuidelineId &&
          job.contextHash === targetContextHash,
      );
      if (matchByHash) return matchByHash;
    }
    return jobs.find((job) => job.guidelineId === targetGuidelineId) ?? null;
  }, [jobs, targetContextHash, targetGuidelineId]);

  const pendingJob =
    latestRelevantJob && isSecondOpinionJobPending(latestRelevantJob)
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
    latestOpinion?.generatedAt ??
    latestRelevantJob?.completedAt ??
    latestRelevantJob?.queuedAt ??
    null;

  return (
    <Card className="overflow-hidden border border-border/60 bg-muted/20 shadow-sm dark:bg-muted/10 print:hidden">
      <CardHeader className="pb-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-background px-3 py-1 font-semibold text-foreground text-xs shadow-sm ring-1 ring-border/60 dark:bg-background/40">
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
        <div className="min-w-0 space-y-4 rounded-xl border border-white/60 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-muted-foreground text-xs">
              {t.section.defaultQuestionsIntro}
            </p>
          </div>
          <div className="sm:hidden">
            <details className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-sm dark:border-slate-800/60 dark:bg-slate-900">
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

        <div className="min-w-0 space-y-4 rounded-xl border border-white/60 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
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
              value={targetGuidelineId ?? ""}
            />
            {targetContextHash ? (
              <input
                type="hidden"
                name="contextHash"
                value={targetContextHash}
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
                disabled={
                  opinionFetcher.state !== "idle" ||
                  !!pendingJob ||
                  !targetGuidelineId
                }
                className="w-full sm:w-auto"
              >
                <SparklesIcon className="mr-2 h-4 w-4" />
                {pendingJob
                  ? formatGuidelineJobStatus(pendingJob, t.statuses)
                  : t.form.submitLabel}
              </Button>
              {!targetGuidelineId && (
                <p className="text-muted-foreground text-xs">
                  {t.errors.missingGuideline}
                </p>
              )}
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
    <div className="space-y-1 rounded-lg border border-slate-100 bg-white p-3 text-xs shadow-sm dark:border-slate-800/60 dark:bg-slate-900">
      <p className="font-medium text-foreground">{title}</p>
      <p className="text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}

function SecondOpinionSection({
  report,
  jobs,
  patientName,
  analysisReportV2Enabled,
  defaultView,
}: {
  report: SecondOpinionReportView;
  jobs: SecondOpinionJobView[];
  patientName: string | null;
  analysisReportV2Enabled: boolean;
  defaultView: "simple" | "clinical";
}) {
  const dictionary = useTranslations();
  const t = dictionary.dashboard.secondOpinionPage;
  const reportCopy = dictionary.common.reports;
  const formatRelativeTime = useRelativeTimeFormatter();
  const latestOpinion = report;
  const latestRelevantJob = useMemo(() => {
    const matchByHash = jobs.find(
      (job) =>
        job.guidelineId === report.guidelineId &&
        job.contextHash === report.contextHash,
    );
    if (matchByHash) return matchByHash;
    return jobs.find((job) => job.guidelineId === report.guidelineId) ?? null;
  }, [jobs, report.contextHash, report.guidelineId]);
  const pendingJob =
    latestRelevantJob && isSecondOpinionJobPending(latestRelevantJob)
      ? latestRelevantJob
      : null;
  const failedJob =
    latestRelevantJob?.status === "failed" ? latestRelevantJob : null;

  const hasPendingJob = Boolean(pendingJob);
  const isRefreshingOpinion = hasPendingJob;
  const shouldShowOpinion =
    latestOpinion.status === "completed" &&
    Boolean(latestOpinion.report) &&
    !isRefreshingOpinion;
  const latestAnalysisTimestamp = latestOpinion.generatedAt;
  const printDateLabel = latestAnalysisTimestamp
    ? formatDate(latestAnalysisTimestamp, "yyyy-MM-dd")
    : "";
  const printLanguageLabel = latestOpinion.language;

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
              value: report.guidelineId,
            },
            {
              label: reportCopy.fields.language,
              value: printLanguageLabel,
            },
          ]}
        />
      </div>

      {shouldShowOpinion ? (
        <VersionedAnalysisReportWorkspace
          enabled={analysisReportV2Enabled}
          artifact={{
            id: latestOpinion.id,
            engine: "second_opinion",
            promptVersion: latestOpinion.promptVersion,
            schemaVersion: latestOpinion.schemaVersion,
            reportManifest: latestOpinion.reportManifest,
          }}
          legacyViewer={
            <SecondOpinionDisplay
              reportEntry={latestOpinion}
              patientName={patientName}
            />
          }
          title={t.section.cardTitle}
          defaultView={defaultView}
          productSections={[
            {
              id: "clinical-report",
              title: t.section.cardTitle,
              content: (
                <SecondOpinionDisplay
                  reportEntry={latestOpinion}
                  patientName={patientName}
                />
              ),
              clinicalOnly: true,
            },
          ]}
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
  reportEntry,
  patientName,
}: {
  reportEntry: SecondOpinionReportView;
  patientName: string | null;
}) {
  const [detailsTab, setDetailsTab] = useState("overview");
  const [reportViewMode, setReportViewMode] =
    useState<ReportViewMode>("simple");
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const clinicalDetailsRef = useRef<HTMLDivElement | null>(null);
  const { user } = useAuthUser();
  const dictionary = useTranslations();
  const t = dictionary.dashboard.secondOpinionPage;
  const reportPdfActions = dictionary.common.reportPdfActions;
  const patientOverviewCopy = t.patientOverview;
  const formatRelativeTime = useRelativeTimeFormatter();
  const canViewCandid = isCaregiverRole(user.role) || user.role === "admin";
  const loaderData = useLoaderData<typeof loader>();
  const snapshotMeta = loaderData.snapshotMetaByHash[reportEntry.contextHash];
  const snapshotDocumentCount = snapshotMeta?.documentCount ?? null;
  const analysisSnapshotDataHash = snapshotMeta?.dataHash ?? null;
  const hasNewerData =
    loaderData.latestSnapshotDataHash && analysisSnapshotDataHash
      ? loaderData.latestSnapshotDataHash !== analysisSnapshotDataHash
      : Boolean(
          loaderData.latestSnapshotHash &&
            reportEntry.contextHash &&
            loaderData.latestSnapshotHash !== reportEntry.contextHash,
        );
  const pdfState = resolveReportPdfState({
    reportStatus: reportEntry.status,
    pdfKey: reportEntry.pdfKey,
  });
  const isPdfReady = pdfState === "ready";
  const isPdfFailed = pdfState === "failed";
  const isPdfGenerating = pdfState === "generating";
  const reportDownloadHref = buildReportPdfDownloadPath(
    "second-opinion",
    reportEntry.id,
  );
  const reportEmailEndpoint = buildReportPdfEmailPath(
    "second-opinion",
    reportEntry.id,
  );

  useReportPdfPolling({
    reportType: "second-opinion",
    reportId: reportEntry.id,
    reportStatus: reportEntry.status,
    pdfKey: reportEntry.pdfKey,
  });

  if (!reportEntry.report) {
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
    reportEntry.report,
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
    const clinicalDetail = formatSecondOpinionReportMarkdown({
      report,
      referenceId: reportEntry.id,
      patientName,
      generatedAt: reportEntry.generatedAt,
      language: reportEntry.language,
      reportTitle: t.printHeader.title,
      reportCopy: dictionary.common.reports,
    });
    const parsedManifest = analysisReportManifestV2Schema.safeParse(
      reportEntry.reportManifest,
    );
    const markdown =
      parsedManifest.success && parsedManifest.data.engine === "second_opinion"
        ? buildAnalysisReportMarkdown({
            manifest: parsedManifest.data,
            labels: dictionary.common.analysisReportWorkspace,
            clinicalDetail,
          })
        : clinicalDetail;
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
    window.setTimeout(() => window.print(), 0);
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
    <Card className="report-surface print:border-none print:shadow-none">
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
                  reportEntry.generatedAt,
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
      </CardHeader>
      <CardContent>
        <div className="print:hidden">
          <div className="space-y-6 pt-4">
            <ReportViewModeToggle
              value={reportViewMode}
              onChange={handleReportViewModeChange}
            />

            <AiDataQualityCard
              updatedAt={reportEntry.generatedAt}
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
                            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                            title={t.tabs.overview}
                          >
                            {t.tabs.overview}
                          </TabsTrigger>
                          <TabsTrigger
                            value="diagnosis"
                            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                            title={t.tabs.diagnosis}
                          >
                            {t.tabs.diagnosis}
                          </TabsTrigger>
                          <TabsTrigger
                            value="treatment"
                            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                            title={t.tabs.treatment}
                          >
                            {t.tabs.treatment}
                          </TabsTrigger>
                          <TabsTrigger
                            value="critical"
                            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                            title={t.tabs.critical}
                          >
                            {t.tabs.critical}
                          </TabsTrigger>
                          <TabsTrigger
                            value="actions"
                            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                            title={t.tabs.actions}
                          >
                            {t.tabs.actions}
                          </TabsTrigger>
                          {canViewCandid ? (
                            <TabsTrigger
                              value="candid"
                              className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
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

            <ReportMedicalNotice />
          </div>
        </div>

        <div className="hidden space-y-10 print:block">
          <section className="space-y-3">
            <h2 className="font-semibold text-foreground text-lg">
              {t.tabs.overview}
            </h2>
            <ExecutiveSummaryTab report={report} />
          </section>

          <section className="print-break-before-page space-y-3">
            <h2 className="font-semibold text-foreground text-lg">
              {t.tabs.diagnosis}
            </h2>
            <DiagnosticReviewTab report={report} />
          </section>

          <section className="print-break-before-page space-y-3">
            <h2 className="font-semibold text-foreground text-lg">
              {t.tabs.treatment}
            </h2>
            <TreatmentOptionsTab report={report} />
          </section>

          <section className="print-break-before-page space-y-3">
            <h2 className="font-semibold text-foreground text-lg">
              {t.tabs.critical}
            </h2>
            <CriticalIssuesTab report={report} />
          </section>

          <section className="print-break-before-page space-y-3">
            <h2 className="font-semibold text-foreground text-lg">
              {t.tabs.actions}
            </h2>
            <ActionPlanTab report={report} />
          </section>

          {canViewCandid ? (
            <section className="print-break-before-page space-y-3">
              <h2 className="font-semibold text-foreground text-lg">
                {t.tabs.candid}
              </h2>
              <CandidAssessmentTab report={report} />
            </section>
          ) : null}
        </div>
      </CardContent>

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

function isSecondOpinionJobPending(
  job: SecondOpinionJobView | null | undefined,
) {
  return isActiveOrPendingLlmJobStatus(job?.status);
}

function resolveGuidelineJobDisplayStatus(
  job: SecondOpinionJobView,
): SecondOpinionJobView["status"] {
  if (job.status !== "queued") return job.status;
  if (job.completedAt) return "completed";
  if (job.startedAt || job.currentStage) return "processing";
  return "queued";
}

function formatGuidelineJobStatus(
  job: SecondOpinionJobView,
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
