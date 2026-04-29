import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, eq, ne, sql } from "drizzle-orm";
import {
  AlertCircleIcon,
  BookOpenCheckIcon,
  CopyIcon,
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
  redirect,
  useFetcher,
  useLoaderData,
  useParams,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { PaymentRequiredPrompt } from "~/components/billing";
import { DiagnosisTab } from "~/components/guideline/DiagnosisTab";
import { DoctorQuestionsTab } from "~/components/guideline/DoctorQuestionsTab";
import { ExecutiveSummaryTab } from "~/components/guideline/ExecutiveSummaryTab";
import { HolisticCareTab } from "~/components/guideline/HolisticCareTab";
import { ToxicityTab } from "~/components/guideline/ToxicityTab";
import { TreatmentStrategyTab } from "~/components/guideline/TreatmentStrategyTab";
import { DashboardFeatureHero } from "~/components/layout/dashboard-feature-hero";
import { AiDataQualityCard } from "~/components/patient/ai-data-quality-card";
import { GuidelineAnalysisProgressCard } from "~/components/patient/guideline/GuidelineAnalysisProgressCard";
import { GuidelinePatientOverview } from "~/components/patient/guideline/GuidelinePatientOverview";
import { PageFeedback } from "~/components/patient/page-feedback";
import {
  type ReportViewMode,
  ReportViewModeToggle,
} from "~/components/patient/report-view-mode-toggle";
import { PrintMedicalDisclaimer } from "~/components/reports/PrintMedicalDisclaimer";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
import { ReportMedicalNotice } from "~/components/reports/ReportMedicalNotice";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "~/components/ui/responsive-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { useAuthUser } from "~/hooks/use-auth-user";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  patientContextSnapshots,
  userGuidelineSelections,
} from "~/lib/database/schema";
import { consumeFetcherDataOnce } from "~/lib/fetcher/consume-fetcher-data-once";
import type {
  NccnGuidelineSummary,
  NccnGuidelineView,
} from "~/lib/guidelines/nccn-data.server";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { TranslationDictionary } from "~/lib/i18n/types";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import {
  fetchGuidelineAnalyses,
  fetchGuidelineJobs,
  type GuidelineAnalysisView,
  type GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import {
  scheduleGuidelineAnalysisJob,
  scheduleGuidelineRecommendationJob,
} from "~/lib/services/guideline-worker.server";
import {
  ensureLatestSnapshot,
  getSnapshotDataHash,
} from "~/lib/services/patient-context.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { recordUxEvent } from "~/lib/services/ux-analytics.server";
import { formatDate, parseFormString } from "~/lib/utils";
import { requireUser } from "~/middlewares/auth-guard";

type LoaderData = {
  patient: { name: string | null };
  hasLanguageMismatchData: boolean;
  snapshotHash: string | null;
  latestSnapshotDataHash: string | null;
  latestSnapshotDocumentCount: number | null;
  analysisSnapshotDocumentCount: number | null;
  analysisSnapshotDataHash: string | null;
  selectedGuidelineId: string | null;
  selectedGuidelineReference: NccnGuidelineView | null;
  currentAnalysis: GuidelineAnalysisView | null;
  allAnalyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
  guidelineSummaries: NccnGuidelineSummary[];
};

type ActionData =
  | {
      success: true;
      intent: "get-suggestions";
      recommendations: GuidelineRecommendation[];
      jobId?: string;
      queued?: boolean;
      cached?: boolean;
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
      queued?: boolean;
      cached?: boolean;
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
      guidelineId?: string;
      error: string;
    }
  | {
      success: false;
      intent: "run-analysis";
      error: "payment_required";
      guidelineId?: string;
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

export const meta: MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).dashboard.guidelines.pageTitle },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => [
    { label: t("dashboard.guidelines.breadcrumb"), to: GUIDELINES_ROUTE },
  ],
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  const aiLanguage = languageResolution.language;

  const {
    getNccnGuidelineReference,
    getNccnGuidelineSummaries,
    resolveNccnGuidelineId,
  } = await import("~/lib/guidelines/nccn.server");
  const guidelineSummaries = getNccnGuidelineSummaries();

  // Get user's selected guideline
  const selection = await db
    .select()
    .from(userGuidelineSelections)
    .where(eq(userGuidelineSelections.patientId, user.id))
    .limit(1);

  const storedSelectedGuidelineId = selection[0]?.selectedGuidelineId ?? null;
  const selectedGuidelineId = storedSelectedGuidelineId
    ? (resolveNccnGuidelineId(storedSelectedGuidelineId) ??
      storedSelectedGuidelineId)
    : null;
  const selectedGuidelineReference = selectedGuidelineId
    ? getNccnGuidelineReference(selectedGuidelineId)
    : null;

  // Compute the latest snapshot hash used for guideline jobs so the UI can
  // associate pending jobs with the correct context.
  const [allAnalyses, jobs, snapshot, hasMismatchRuns, hasMismatchJobs] =
    await Promise.all([
      fetchGuidelineAnalyses(user.id, { language: aiLanguage }),
      fetchGuidelineJobs(user.id, { language: aiLanguage }),
      ensureLatestSnapshot(db, user.id, { language: aiLanguage }),
      db
        .select({ one: sql<number>`1` })
        .from(guidelineAnalysisRuns)
        .where(
          and(
            eq(guidelineAnalysisRuns.patientId, user.id),
            eq(guidelineAnalysisRuns.audience, "patient"),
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
        .from(guidelineJobs)
        .where(
          and(
            eq(guidelineJobs.patientId, user.id),
            eq(guidelineJobs.audience, "patient"),
            ne(
              sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
              aiLanguage,
            ),
          ),
        )
        .limit(1)
        .then((rows) => rows.length > 0),
    ]);
  const hasLanguageMismatchData = hasMismatchRuns || hasMismatchJobs;
  const snapshotHash = snapshot?.inputHash ?? null;
  const latestSnapshotDataHash = getSnapshotDataHash(
    snapshot?.metadata ?? null,
  );
  const latestSnapshotDocumentCount = snapshot?.documentCount ?? null;

  // Get current analysis for selected guideline
  const currentAnalysis = selectedGuidelineId
    ? (allAnalyses.find(
        (a) =>
          a.guidelineId === selectedGuidelineId ||
          a.guidelineId === storedSelectedGuidelineId,
      ) ?? null)
    : null;

  let analysisSnapshotDocumentCount: number | null = null;
  let analysisSnapshotDataHash: string | null = null;
  if (currentAnalysis?.contextHash) {
    if (snapshot && snapshot.inputHash === currentAnalysis.contextHash) {
      analysisSnapshotDocumentCount = snapshot.documentCount;
      analysisSnapshotDataHash = latestSnapshotDataHash;
    } else {
      const analysisSnapshot = await db.query.patientContextSnapshots.findFirst(
        {
          where: and(
            eq(patientContextSnapshots.patientId, user.id),
            eq(patientContextSnapshots.inputHash, currentAnalysis.contextHash),
          ),
        },
      );
      analysisSnapshotDocumentCount = analysisSnapshot?.documentCount ?? null;
      analysisSnapshotDataHash = getSnapshotDataHash(
        analysisSnapshot?.metadata ?? null,
      );
    }
  }

  return data<LoaderData>({
    patient: { name: user.name ?? null },
    hasLanguageMismatchData,
    snapshotHash,
    latestSnapshotDataHash,
    latestSnapshotDocumentCount,
    analysisSnapshotDocumentCount,
    analysisSnapshotDataHash,
    selectedGuidelineId,
    selectedGuidelineReference,
    currentAnalysis,
    allAnalyses,
    jobs,
    guidelineSummaries,
  });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & { context: RouteLoaderContext }) {
  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);

  try {
    const { user } = await requireUser(request);
    if (!isPatientRole(user.role)) {
      throw redirect("/dashboard/support");
    }

    let env = context.cloudflare?.env as Env | undefined;
    if (!env) {
      try {
        env = getRuntimeEnv();
      } catch (runtimeError) {
        console.error("Guidelines action missing env context", {
          hasContext: !!context,
          hasCloudflare: !!context?.cloudflare,
          url: request.url,
          method: request.method,
          error: runtimeError instanceof Error ? runtimeError.message : null,
        });
        return data<ActionData>(
          {
            success: false,
            error: uiCopy.errors.serverConfiguration,
          },
          { status: 500 },
        );
      }
    }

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
            queued: false,
            cached: true,
          });
        }

        return data<ActionData>({
          success: true,
          intent,
          recommendations: [],
          jobId: scheduled.jobId,
          queued: scheduled.queued,
          cached: scheduled.cached,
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
      const guidelineId = parseFormString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          { success: false, intent, error: "missing_guideline" },
          { status: 400 },
        );
      }
      const { resolveNccnGuidelineId } = await import(
        "~/lib/guidelines/nccn.server"
      );
      const canonicalGuidelineId =
        resolveNccnGuidelineId(guidelineId) ?? guidelineId;

      const now = new Date();
      await db
        .insert(userGuidelineSelections)
        .values({
          patientId: user.id,
          selectedGuidelineId: canonicalGuidelineId,
          selectedAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [userGuidelineSelections.patientId],
          set: {
            selectedGuidelineId: canonicalGuidelineId,
            selectedAt: now,
            updatedAt: now,
          },
        });

      return data<ActionData>({
        success: true,
        intent,
        guidelineId: canonicalGuidelineId,
      });
    }

    if (intent === "run-analysis") {
      const guidelineId = parseFormString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          { success: false, intent, error: "missing_guideline" },
          { status: 400 },
        );
      }
      const { resolveNccnGuidelineId } = await import(
        "~/lib/guidelines/nccn.server"
      );
      const canonicalGuidelineId =
        resolveNccnGuidelineId(guidelineId) ?? guidelineId;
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
          guidelineId: canonicalGuidelineId,
          userId: user.id,
          userRole: user.role,
          force: formData.get("force") === "1",
          language,
        });
        await recordUxEvent({
          event: "guidelines_run_requested",
        });
        return data<ActionData>({
          success: true,
          intent,
          guidelineId: canonicalGuidelineId,
          jobId: job.jobId,
          queued: job.queued,
          cached: job.cached,
        });
      } catch (analysisError) {
        if (analysisError instanceof PaymentRequiredError) {
          return data<ActionData>({
            success: false,
            intent: "run-analysis",
            error: "payment_required",
            guidelineId: canonicalGuidelineId,
            creditBalance: analysisError.creditBalance,
            freeTrialRemaining: analysisError.freeTrialRemaining,
          });
        }
        const message =
          analysisError instanceof Error
            ? analysisError.message
            : "unknown_error";
        const isSnapshotError =
          message.includes("snapshot_missing") ||
          message.includes("context snapshot");
        return data<ActionData>(
          {
            success: false,
            intent,
            guidelineId: canonicalGuidelineId,
            error: isSnapshotError ? "snapshot_missing" : "analysis_failed",
          },
          { status: 500 },
        );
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
          error instanceof Error ? error.message : uiCopy.errors.unexpected,
      },
      { status: 500 },
    );
  }
}

export default function GuidelinesPage() {
  const { proxyPatientId } = useParams();
  const guidelineJobsPollUrl = proxyPatientId
    ? `/api/poll/guideline-jobs?patientId=${encodeURIComponent(proxyPatientId)}`
    : "/api/poll/guideline-jobs";
  const loaderData = useLoaderData<typeof loader>();
  const {
    hasLanguageMismatchData,
    snapshotHash,
    latestSnapshotDataHash,
    latestSnapshotDocumentCount,
    analysisSnapshotDocumentCount,
    analysisSnapshotDataHash,
    selectedGuidelineId,
    selectedGuidelineReference,
    currentAnalysis,
    allAnalyses,
    jobs,
    guidelineSummaries,
    patient,
  } = loaderData;
  const { language: uiLanguage } = useI18n();
  const t = useTranslations().dashboard.guidelines;
  const selection = t.selection;
  const formatRelative = useRelativeTimeLabel(t.common.unknown);
  const suggestionsFetcher = useFetcher<ActionData>();
  const selectionFetcher = useFetcher<ActionData>();
  const analysisFetcher = useFetcher<ActionData>();
  const revalidator = useRevalidator();
  const jobAcksRef = useRef<Set<string>>(new Set());
  const pollingSignatureRef = useRef<string | null>(null);
  const suggestionsPaywallToastAckRef = useRef(false);
  const lastSelectionDataRef = useRef<ActionData | undefined>(
    selectionFetcher.data,
  );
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
  const [optimisticSuggestionsPending, setOptimisticSuggestionsPending] =
    useState(false);
  const [optimisticAnalysisPending, setOptimisticAnalysisPending] =
    useState(false);

  const completedAnalysis =
    currentAnalysis?.status === "completed" ? currentAnalysis : null;
  const guidelineLookup = useMemo(
    () =>
      new Map(guidelineSummaries.map((guideline) => [guideline.id, guideline])),
    [guidelineSummaries],
  );
  const guidelineIds = useMemo(
    () => guidelineSummaries.map((guideline) => guideline.id),
    [guidelineSummaries],
  );
  const selectedGuidelineSummary = selectedGuidelineId
    ? (guidelineLookup.get(selectedGuidelineId) ?? null)
    : null;

  const analysisPaymentData = useMemo(() => {
    const payload = analysisFetcher.data;
    if (
      payload?.success === false &&
      payload.intent === "run-analysis" &&
      payload.error === "payment_required" &&
      "creditBalance" in payload &&
      "freeTrialRemaining" in payload &&
      (payload.guidelineId ? payload.guidelineId === selectedGuidelineId : true)
    ) {
      return payload;
    }
    return null;
  }, [analysisFetcher.data, selectedGuidelineId]);
  const analysisPaymentRequired = Boolean(analysisPaymentData);
  const pendingJobs = useMemo(
    () => jobs.filter((job) => isGuidelineJobPending(job)),
    [jobs],
  );

  useEffect(() => {
    if (pendingJobs.length === 0) {
      pollingSignatureRef.current = null;
    }
  }, [pendingJobs.length]);
  const selectedAnalysisJob = useMemo(
    () =>
      selectedGuidelineId
        ? (jobs.find((job) => {
            if (job.type !== "analysis") return false;
            if (job.guidelineId !== selectedGuidelineId) return false;
            if (snapshotHash && job.contextHash !== snapshotHash) return false;
            return (job.language ?? "en") === uiLanguage;
          }) ??
          jobs.find((job) => {
            if (job.type !== "analysis") return false;
            if (job.guidelineId !== selectedGuidelineId) return false;
            if (snapshotHash && job.contextHash !== snapshotHash) return false;
            return true;
          }) ??
          null)
        : null,
    [jobs, selectedGuidelineId, snapshotHash, uiLanguage],
  );
  const pendingSelectedAnalysisJob = isGuidelineJobPending(selectedAnalysisJob);
  const latestRecommendationJob = useMemo(
    () =>
      jobs.find((job) => {
        if (job.type !== "recommendation") return false;
        if (snapshotHash && job.contextHash !== snapshotHash) return false;
        return (job.language ?? "en") === uiLanguage;
      }) ??
      jobs.find((job) => {
        if (job.type !== "recommendation") return false;
        if (snapshotHash && job.contextHash !== snapshotHash) return false;
        return true;
      }) ??
      null,
    [jobs, snapshotHash, uiLanguage],
  );
  const pendingRecommendationJob = isGuidelineJobPending(
    latestRecommendationJob,
  );

  const suggestionsPaymentData = useMemo(() => {
    const payload = suggestionsFetcher.data;
    if (
      payload?.success === false &&
      payload.intent === "get-suggestions" &&
      payload.error === "payment_required" &&
      "creditBalance" in payload &&
      "freeTrialRemaining" in payload
    ) {
      return payload;
    }
    return null;
  }, [suggestionsFetcher.data]);
  const suggestionsPaymentRequired = Boolean(suggestionsPaymentData);

  useEffect(() => {
    if (suggestionsPaymentRequired && !suggestionsPaywallToastAckRef.current) {
      suggestionsPaywallToastAckRef.current = true;
      toast.error(selection.dialog.paymentRequiredToast);
    }
    if (!suggestionsPaymentRequired) {
      suggestionsPaywallToastAckRef.current = false;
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
    selection.dialog.paymentRequiredToast,
    suggestionsFetcher.data,
    suggestionsPaymentRequired,
  ]);

  useEffect(() => {
    const selectionData = consumeFetcherDataOnce(
      selectionFetcher.state,
      selectionFetcher.data,
      lastSelectionDataRef,
    );
    if (!selectionData) {
      return;
    }

    if (
      selectionData.success === true &&
      selectionData.intent === "select-guideline"
    ) {
      const template = selection.toasts.guidelineSelectedTemplate;
      const selectedGuideline =
        guidelineLookup.get(selectionData.guidelineId)?.title ??
        selectionData.guidelineId;
      toast.success(template.replace("{guideline}", selectedGuideline));
      revalidator.revalidate();
      return;
    }

    if (
      selectionData.success === false &&
      selectionData.intent === "select-guideline"
    ) {
      toast.error(selection.dialog.genericError);
    }
  }, [
    revalidator,
    guidelineLookup,
    selection.dialog.genericError,
    selection.toasts.guidelineSelectedTemplate,
    selectionFetcher.data,
    selectionFetcher.state,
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
    if (
      suggestionsFetcher.data?.success === false &&
      suggestionsFetcher.data.intent === "get-suggestions"
    ) {
      const error = suggestionsFetcher.data.error;
      if (error === "snapshot_missing") {
        return selection.dialog.snapshotMissingError;
      }
      if (error === "ai_suggestion_failed") {
        return selection.dialog.genericError;
      }
      return error;
    }
    if (latestRecommendationJob?.status === "failed") {
      return selection.dialog.genericError;
    }
    return null;
  })();

  const analysisError = (() => {
    const payload = analysisFetcher.data;
    if (
      payload?.success === false &&
      payload.intent === "run-analysis" &&
      payload.error !== "payment_required"
    ) {
      if (
        payload.guidelineId &&
        selectedGuidelineId &&
        payload.guidelineId !== selectedGuidelineId
      ) {
        return null;
      }
      if (payload.error === "snapshot_missing") {
        return selection.dialog.snapshotMissingError;
      }
      if (payload.error === "analysis_failed") {
        return selection.dialog.genericError;
      }
      return payload.error;
    }
    return null;
  })();

  const isLoadingSuggestions =
    suggestionsFetcher.state !== "idle" || optimisticSuggestionsPending;
  const isSelectingGuideline = selectionFetcher.state !== "idle";
  const isRunningAnalysis =
    analysisFetcher.state !== "idle" ||
    pendingSelectedAnalysisJob ||
    optimisticAnalysisPending;
  const shouldShowLanguageMismatchNotice =
    hasLanguageMismatchData && allAnalyses.length === 0 && jobs.length === 0;

  const handleGetSuggestions = () => {
    setOptimisticSuggestionsPending(true);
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
    setOptimisticAnalysisPending(false);
    setOptimisticSuggestionsPending(false);
    setShowSuggestionsDialog(false);
    setShowAllGuidelines(false);
  };

  useEffect(() => {
    if (!suggestionError) return;
    toast.error(suggestionError);
  }, [suggestionError]);

  useEffect(() => {
    if (!optimisticSuggestionsPending) return;

    const shouldClearPending =
      suggestionsPaymentRequired ||
      !showSuggestionsDialog ||
      pendingRecommendationJob ||
      directRecommendations.length > 0 ||
      jobRecommendations.length > 0 ||
      latestRecommendationJob?.status === "completed" ||
      suggestionError;

    if (shouldClearPending) {
      setOptimisticSuggestionsPending(false);
    }
  }, [
    directRecommendations.length,
    jobRecommendations.length,
    latestRecommendationJob?.status,
    optimisticSuggestionsPending,
    pendingRecommendationJob,
    suggestionsPaymentRequired,
    showSuggestionsDialog,
    suggestionError,
  ]);

  useEffect(() => {
    if (!optimisticAnalysisPending) return;

    const payload = analysisFetcher.data;
    const shouldClearPending =
      (payload?.success === true &&
        payload.intent === "run-analysis" &&
        payload.cached) ||
      pendingSelectedAnalysisJob ||
      payload?.success === false ||
      selectedAnalysisJob?.status === "failed" ||
      currentAnalysis?.status === "failed";

    if (shouldClearPending) {
      setOptimisticAnalysisPending(false);
    }
  }, [
    analysisFetcher.data,
    currentAnalysis?.status,
    optimisticAnalysisPending,
    pendingSelectedAnalysisJob,
    selectedAnalysisJob?.status,
  ]);

  return (
    <div className="min-w-0 space-y-8">
      <MobilePageSummary
        summary={t.mobileSummary.text}
        nextStepLabel={t.mobileSummary.nextStep}
        nextStepOnClick={() => {
          if (!selectedGuidelineId) {
            setShowAllGuidelines(true);
          } else if (!completedAnalysis) {
            analysisFetcher.submit(
              { intent: "run-analysis", guidelineId: selectedGuidelineId },
              { method: "post" },
            );
          }
        }}
      />
      <DashboardFeatureHero
        className="print:hidden"
        badgeIcon={<BookOpenCheckIcon className="h-4 w-4" />}
        badgeLabel={t.breadcrumb}
        title={t.pageTitle}
        description={t.pageDescription}
      />

      {shouldShowLanguageMismatchNotice && (
        <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
          <AlertCircleIcon className="h-4 w-4" />
          <AlertTitle>{selection.languageMismatch.title}</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{selection.languageMismatch.description}</p>
            {selectedGuidelineId ? (
              <analysisFetcher.Form method="post">
                <input type="hidden" name="intent" value="run-analysis" />
                <input
                  type="hidden"
                  name="guidelineId"
                  value={selectedGuidelineId}
                />
                <input type="hidden" name="force" value="1" />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={isRunningAnalysis}
                  className="border-amber-300 bg-white text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-transparent dark:text-amber-100 dark:hover:bg-amber-900/40"
                >
                  {selection.languageMismatch.regenerateButton}
                </Button>
              </analysisFetcher.Form>
            ) : (
              <p className="text-sm">{selection.languageMismatch.selectHint}</p>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Step 1: Guideline Selection */}
      {!selectedGuidelineId ? (
        <Card>
          <CardHeader>
            <CardTitle>{selection.step1Title}</CardTitle>
            <CardDescription>{selection.step1Description}</CardDescription>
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
                  ? selection.getSuggestionsLoading
                  : selection.getSuggestions}
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center font-medium text-xs">
                  <span className="bg-background px-2 text-muted-foreground">
                    {selection.dividerLabel}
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
                  const count = guidelineIds.length;
                  const template = selection.browseAllLabelTemplate;
                  return template.replace("{count}", String(count));
                })()}
              </Button>
            </div>

            {allAnalyses.length > 0 && (
              <div className="mt-6">
                <p className="mb-3 font-medium text-sm">
                  {selection.previousAnalysesTitle}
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
                      className="w-full rounded-lg border p-3 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <p className="font-medium text-sm">
                        {guidelineLookup.get(analysis.guidelineId)?.title ??
                          analysis.guidelineId}
                      </p>
                      {guidelineLookup.get(analysis.guidelineId)?.metaLabel ? (
                        <p className="text-muted-foreground text-xs">
                          {guidelineLookup.get(analysis.guidelineId)?.metaLabel}
                        </p>
                      ) : null}
                      <p className="text-muted-foreground text-xs">
                        {(() => {
                          const time = formatRelative(analysis.generatedAt);
                          const template =
                            selection.previousAnalysesAnalyzedTemplate;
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
                  <CardTitle>{selection.selectedGuidelineTitle}</CardTitle>
                  <CardDescription className="mt-2">
                    <span className="block">
                      {selectedGuidelineSummary?.title ?? selectedGuidelineId}
                    </span>
                    {selectedGuidelineSummary?.metaLabel ? (
                      <span className="mt-1 block text-muted-foreground text-xs">
                        {selectedGuidelineSummary.metaLabel}
                      </span>
                    ) : null}
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAllGuidelines(true)}
                >
                  {selection.changeButtonLabel}
                </Button>
              </div>
            </CardHeader>
          </Card>

          {pendingSelectedAnalysisJob &&
            selectedAnalysisJob &&
            !completedAnalysis && (
              <GuidelineAnalysisProgressCard
                job={selectedAnalysisJob}
                guidelineId={selectedGuidelineId}
              />
            )}

          {/* Step 2: Analysis */}
          {completedAnalysis ? (
            <GuidelineAnalysisCard
              analysis={completedAnalysis}
              analysisFetcher={analysisFetcher}
              jobs={jobs}
              patientName={patient.name}
              snapshotHash={snapshotHash}
              latestSnapshotDataHash={latestSnapshotDataHash}
              analysisSnapshotDataHash={analysisSnapshotDataHash}
              documentCount={
                analysisSnapshotDocumentCount ?? latestSnapshotDocumentCount
              }
              uiLanguage={uiLanguage}
              onSubmitAnalysis={() => setOptimisticAnalysisPending(true)}
              optimisticAnalysisPending={optimisticAnalysisPending}
              guidelineSummary={selectedGuidelineSummary}
              guidelineReference={selectedGuidelineReference}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>{selection.step2Title}</CardTitle>
                <CardDescription>
                  {(() => {
                    const template = selection.step2DescriptionTemplate;
                    const label =
                      selectedGuidelineSummary?.title ?? selectedGuidelineId;
                    return template.replace("{guideline}", label);
                  })()}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {(selectedAnalysisJob?.status === "failed" ||
                  currentAnalysis?.status === "failed") && (
                  <Alert variant="destructive">
                    <AlertCircleIcon className="h-4 w-4" />
                    <AlertTitle>{t.progress.stages.failed.title}</AlertTitle>
                    <AlertDescription>
                      {t.progress.errors.generic}
                    </AlertDescription>
                  </Alert>
                )}

                {analysisError && (
                  <Alert variant="destructive">
                    <AlertCircleIcon className="h-4 w-4" />
                    <AlertTitle>{t.progress.stages.failed.title}</AlertTitle>
                    <AlertDescription>{analysisError}</AlertDescription>
                  </Alert>
                )}

                {analysisPaymentRequired && analysisPaymentData && (
                  <PaymentRequiredPrompt
                    reason={
                      analysisPaymentData.freeTrialRemaining > 0
                        ? "insufficient_credits"
                        : "free_trial_expired"
                    }
                    freeTrialRemaining={analysisPaymentData.freeTrialRemaining}
                    creditBalance={analysisPaymentData.creditBalance}
                    serviceName={t.pageTitle}
                  />
                )}
                <analysisFetcher.Form
                  method="post"
                  onSubmit={() => setOptimisticAnalysisPending(true)}
                >
                  <input type="hidden" name="intent" value="run-analysis" />
                  <input
                    type="hidden"
                    name="guidelineId"
                    value={selectedGuidelineId}
                  />
                  <Button
                    type="submit"
                    disabled={isRunningAnalysis}
                    size="lg"
                    className="w-full"
                  >
                    {isRunningAnalysis
                      ? selection.runAnalysisLoading
                      : selection.runAnalysis}
                  </Button>
                </analysisFetcher.Form>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* AI Suggestions Dialog */}
      <ResponsiveDialog
        open={showSuggestionsDialog}
        onOpenChange={setShowSuggestionsDialog}
      >
        <ResponsiveDialogContent className="max-h-[80svh] max-w-2xl overflow-y-auto">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>
              {selection.dialog.title}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {selection.dialog.description}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          {suggestionsPaymentRequired && suggestionsPaymentData ? (
            <PaymentRequiredPrompt
              reason={
                suggestionsPaymentData.freeTrialRemaining > 0
                  ? "insufficient_credits"
                  : "free_trial_expired"
              }
              freeTrialRemaining={suggestionsPaymentData.freeTrialRemaining}
              creditBalance={suggestionsPaymentData.creditBalance}
              serviceName={t.pageTitle}
            />
          ) : isLoadingSuggestions || pendingRecommendationJob ? (
            <div className="py-8 text-center">
              <p className="text-muted-foreground">
                {selection.dialog.analyzing}
              </p>
            </div>
          ) : suggestionError ? (
            <div className="py-8 text-center">
              <p className="text-destructive">{suggestionError}</p>
              <p className="text-muted-foreground text-sm">
                {selection.dialog.errorHint}
              </p>
            </div>
          ) : recommendations.length > 0 ? (
            <div className="space-y-3">
              {recommendations.map((rec) => {
                const guidelineSummary = guidelineLookup.get(rec.guidelineId);
                return (
                  <div
                    key={rec.guidelineId}
                    className="flex items-start justify-between gap-4 rounded-lg border p-4"
                  >
                    <div className="flex-1 space-y-1">
                      <p className="font-semibold">
                        {guidelineSummary?.title ?? rec.guidelineId}
                      </p>
                      {guidelineSummary?.metaLabel ? (
                        <p className="text-muted-foreground text-xs">
                          {guidelineSummary.metaLabel}
                        </p>
                      ) : null}
                      <p className="text-muted-foreground text-sm">
                        {rec.rationale}
                      </p>
                      <p className="text-xs">
                        {selection.dialog.confidenceLabel}{" "}
                        <span className="font-medium">
                          {Math.round(rec.confidence * 100)}%
                        </span>
                      </p>
                    </div>
                    <Button
                      onClick={() => handleSelectGuideline(rec.guidelineId)}
                      disabled={isSelectingGuideline}
                    >
                      {selection.dialog.select}
                    </Button>
                  </div>
                );
              })}

              <div className="mt-4 flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowSuggestionsDialog(false)}
                  className="flex-1"
                >
                  {selection.dialog.cancel}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowSuggestionsDialog(false);
                    setShowAllGuidelines(true);
                  }}
                  className="flex-1"
                >
                  {selection.dialog.browseAll}
                </Button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-muted-foreground">
                {pendingRecommendationJob
                  ? selection.dialog.emptyLoading
                  : selection.dialog.emptyNoSuggestions}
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
        <ResponsiveDialogContent className="max-h-[80svh] max-w-2xl overflow-y-auto">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>
              {selection.allGuidelines.title}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {selection.allGuidelines.description}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <div className="space-y-2">
            {guidelineSummaries.map((guideline) => (
              <button
                key={guideline.id}
                type="button"
                onClick={() => handleSelectGuideline(guideline.id)}
                disabled={isSelectingGuideline}
                className="w-full rounded-lg border p-3 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <p className="font-medium">{guideline.title}</p>
                {guideline.metaLabel ? (
                  <p className="mt-1 text-muted-foreground text-xs">
                    {guideline.metaLabel}
                  </p>
                ) : null}
              </button>
            ))}
          </div>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <PageFeedback page="dashboard_guidelines" className="print:hidden" />
    </div>
  );
}

function GuidelineAnalysisCard({
  analysis,
  analysisFetcher,
  jobs,
  patientName,
  snapshotHash,
  latestSnapshotDataHash,
  analysisSnapshotDataHash,
  documentCount,
  uiLanguage,
  onSubmitAnalysis,
  optimisticAnalysisPending,
  guidelineSummary,
  guidelineReference,
}: {
  analysis: GuidelineAnalysisView;
  analysisFetcher: ReturnType<typeof useFetcher<ActionData>>;
  jobs: GuidelineJobView[];
  patientName: string | null;
  snapshotHash: string | null;
  latestSnapshotDataHash: string | null;
  analysisSnapshotDataHash: string | null;
  documentCount: number | null;
  uiLanguage: string;
  onSubmitAnalysis: () => void;
  optimisticAnalysisPending: boolean;
  guidelineSummary: NccnGuidelineSummary | null;
  guidelineReference: NccnGuidelineView | null;
}) {
  const dictionary = useTranslations();
  const t = dictionary.dashboard.guidelines;
  const reportCopy = dictionary.common.reports;
  const reportPdfActions = dictionary.common.reportPdfActions;
  const analysisCopy = t.analysis;
  const formatRelative = useRelativeTimeLabel(t.common.unknown);
  const printDateLabel = analysis.generatedAt
    ? formatDate(analysis.generatedAt, "yyyy-MM-dd")
    : "";
  const [detailsTab, setDetailsTab] = useState("overview");
  const [reportViewMode, setReportViewMode] =
    useState<ReportViewMode>("simple");
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const clinicalDetailsRef = useRef<HTMLDivElement | null>(null);
  const patientOverviewCopy = analysisCopy.patientOverview;
  const { user } = useAuthUser();
  const guidelineLabel = guidelineSummary?.title ?? analysis.guidelineId;
  const guidelineMetaLabel = guidelineSummary?.metaLabel ?? null;
  const analysisJob = useMemo(
    () =>
      jobs.find((job) => {
        if (job.type !== "analysis") return false;
        if (job.guidelineId !== analysis.guidelineId) return false;
        if (snapshotHash && job.contextHash !== snapshotHash) return false;
        return (job.language ?? "en") === uiLanguage;
      }) ??
      jobs.find((job) => {
        if (job.type !== "analysis") return false;
        if (job.guidelineId !== analysis.guidelineId) return false;
        if (snapshotHash && job.contextHash !== snapshotHash) return false;
        return true;
      }) ??
      null,
    [analysis.guidelineId, jobs, snapshotHash, uiLanguage],
  );
  const pendingAnalysisJob = isGuidelineJobPending(analysisJob);
  const failedAnalysisJob = analysisJob?.status === "failed";
  const isSubmittingAnalysis =
    analysisFetcher.state !== "idle" ||
    pendingAnalysisJob ||
    optimisticAnalysisPending;
  const hasNewerData =
    latestSnapshotDataHash && analysisSnapshotDataHash
      ? latestSnapshotDataHash !== analysisSnapshotDataHash
      : Boolean(
          snapshotHash &&
            analysis.contextHash &&
            snapshotHash !== analysis.contextHash,
        );

  // Check if we have comprehensive report
  const hasComprehensiveReport =
    analysis.comprehensiveReport?.diagnosis &&
    analysis.comprehensiveReport.executiveSummary;
  const pdfState = resolveReportPdfState({
    reportStatus: analysis.status,
    pdfKey: analysis.pdfKey,
  });
  const isPdfReady = pdfState === "ready";
  const isPdfFailed = pdfState === "failed";
  const isPdfGenerating = pdfState === "generating";
  const reportDownloadHref = buildReportPdfDownloadPath(
    "guideline",
    analysis.id,
  );
  const reportEmailEndpoint = buildReportPdfEmailPath("guideline", analysis.id);

  useReportPdfPolling({
    reportType: "guideline",
    reportId: analysis.id,
    reportStatus: analysis.status,
    pdfKey: analysis.pdfKey,
  });
  const analysisPaymentData = useMemo(() => {
    const payload = analysisFetcher.data;
    if (
      payload?.success === false &&
      payload.intent === "run-analysis" &&
      payload.error === "payment_required" &&
      "creditBalance" in payload &&
      "freeTrialRemaining" in payload &&
      (payload.guidelineId
        ? payload.guidelineId === analysis.guidelineId
        : true)
    ) {
      return payload;
    }
    return null;
  }, [analysis.guidelineId, analysisFetcher.data]);

  const handleCopyReport = async () => {
    if (!analysis.comprehensiveReport) return;
    const markdown = formatGuidelineReportMarkdown({
      report: analysis.comprehensiveReport,
      guidelineId: analysis.guidelineId,
      guidelineSummary,
      guidelineReference,
      patientName,
      generatedAt: analysis.generatedAt,
      referenceId: analysis.id,
      language: analysis.language,
      reportTitle: t.printHeader.title,
      reportCopy,
      assessmentCopy: t.components.executiveSummary.assessment,
      markdownCopy: t.markdown,
    });
    try {
      await navigator.clipboard.writeText(markdown);
      toast.success(analysisCopy.toasts.copied);
    } catch {
      toast.error(analysisCopy.toasts.copyFailed);
    }
  };

  const handlePrintReport = () => {
    if (typeof window === "undefined") return;
    // This report is rendered in-page; toggling `is-print-report` hides
    // `#app-main-content` and can produce a blank PDF.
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
    <div className="print-report-root min-w-0 space-y-6 print:p-8 print:pt-0">
      {failedAnalysisJob && (
        <div className="print:hidden">
          <Alert variant="destructive">
            <AlertCircleIcon className="h-4 w-4" />
            <AlertTitle>{t.progress.stages.failed.title}</AlertTitle>
            <AlertDescription>{t.progress.errors.generic}</AlertDescription>
          </Alert>
        </div>
      )}
      {pendingAnalysisJob && analysisJob && (
        <div className="print:hidden">
          <GuidelineAnalysisProgressCard
            job={analysisJob}
            guidelineId={analysis.guidelineId}
          />
        </div>
      )}
      {analysisPaymentData && (
        <div className="print:hidden">
          <PaymentRequiredPrompt
            reason={
              analysisPaymentData.freeTrialRemaining > 0
                ? "insufficient_credits"
                : "free_trial_expired"
            }
            freeTrialRemaining={analysisPaymentData.freeTrialRemaining}
            creditBalance={analysisPaymentData.creditBalance}
            serviceName={t.pageTitle}
          />
        </div>
      )}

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
              value: guidelineMetaLabel
                ? `${guidelineLabel} • ${guidelineMetaLabel}`
                : guidelineLabel,
            },
            {
              label: reportCopy.fields.language,
              value: analysis.language,
            },
          ]}
        />
      </div>

      <Card className="report-surface print:border-none print:shadow-none">
        <CardHeader className="print:hidden">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle>{analysisCopy.reportTitle}</CardTitle>
              <CardDescription>
                {(() => {
                  const time = formatRelative(analysis.generatedAt);
                  const template = analysisCopy.reportDescriptionTemplate;
                  const guidelineDescriptor = guidelineMetaLabel
                    ? `${guidelineLabel} • ${guidelineMetaLabel}`
                    : guidelineLabel;
                  return template
                    .replace("{guideline}", guidelineDescriptor)
                    .replace("{time}", time);
                })()}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <analysisFetcher.Form method="post" onSubmit={onSubmitAnalysis}>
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
                  disabled={isSubmittingAnalysis}
                >
                  {analysisCopy.rerunButton}
                </Button>
              </analysisFetcher.Form>
              {hasComprehensiveReport && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyReport}
                    title={analysisCopy.actions.copyFullReport}
                    aria-label={analysisCopy.actions.copyFullReport}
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
                </>
              )}
            </div>
          </div>
        </CardHeader>

        {hasComprehensiveReport && analysis.comprehensiveReport ? (
          <CardContent>
            <div className="print:hidden">
              <div className="space-y-6 pt-4">
                <ReportViewModeToggle
                  value={reportViewMode}
                  onChange={handleReportViewModeChange}
                />

                <AiDataQualityCard
                  updatedAt={analysis.generatedAt}
                  documentCount={documentCount}
                  missingInfoCount={
                    analysis.comprehensiveReport.diagnosis.criticalDataGaps
                      .length
                  }
                  hasNewerData={hasNewerData}
                />

                <GuidelinePatientOverview
                  report={analysis.comprehensiveReport}
                  onShowClinicalDetails={() => openClinicalDetails()}
                  onViewAllQuestions={() => openClinicalDetails("questions")}
                  guidelineReference={guidelineReference}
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
                                title={analysisCopy.tabs.overview}
                              >
                                {analysisCopy.tabs.overview}
                              </TabsTrigger>
                              <TabsTrigger
                                value="diagnosis"
                                className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                                title={analysisCopy.tabs.diagnosis}
                              >
                                {analysisCopy.tabs.diagnosis}
                              </TabsTrigger>
                              <TabsTrigger
                                value="treatment"
                                className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                                title={analysisCopy.tabs.treatment}
                              >
                                {analysisCopy.tabs.treatment}
                              </TabsTrigger>
                              <TabsTrigger
                                value="toxicity"
                                className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                                title={analysisCopy.tabs.toxicity}
                              >
                                {analysisCopy.tabs.toxicity}
                              </TabsTrigger>
                              <TabsTrigger
                                value="holistic"
                                className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                                title={analysisCopy.tabs.holistic}
                              >
                                {analysisCopy.tabs.holistic}
                              </TabsTrigger>
                              <TabsTrigger
                                value="questions"
                                className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
                                title={analysisCopy.tabs.questions}
                              >
                                {analysisCopy.tabs.questions}
                              </TabsTrigger>
                            </TabsList>
                          </div>
                        </div>

                        <TabsContent value="overview">
                          <ExecutiveSummaryTab
                            report={analysis.comprehensiveReport}
                            showReportContainsCard={false}
                            guidelineReference={guidelineReference}
                          />
                        </TabsContent>

                        <TabsContent value="diagnosis">
                          <DiagnosisTab
                            diagnosis={analysis.comprehensiveReport.diagnosis}
                          />
                        </TabsContent>

                        <TabsContent value="treatment">
                          <TreatmentStrategyTab
                            strategy={
                              analysis.comprehensiveReport.treatmentStrategy
                            }
                          />
                        </TabsContent>

                        <TabsContent value="toxicity">
                          <ToxicityTab
                            toxicity={
                              analysis.comprehensiveReport.toxicityManagement
                            }
                          />
                        </TabsContent>

                        <TabsContent value="holistic">
                          <HolisticCareTab
                            holistic={analysis.comprehensiveReport.holisticCare}
                          />
                        </TabsContent>

                        <TabsContent value="questions">
                          <DoctorQuestionsTab
                            questions={
                              analysis.comprehensiveReport.questionsForDoctor
                            }
                            guidelineReference={guidelineReference}
                          />
                        </TabsContent>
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
                  {analysisCopy.tabs.overview}
                </h2>
                <ExecutiveSummaryTab
                  report={analysis.comprehensiveReport}
                  showReportContainsCard={false}
                  guidelineReference={guidelineReference}
                />
              </section>

              <section className="print-break-before-page space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {analysisCopy.tabs.diagnosis}
                </h2>
                <DiagnosisTab
                  diagnosis={analysis.comprehensiveReport.diagnosis}
                />
              </section>

              <section className="print-break-before-page space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {analysisCopy.tabs.treatment}
                </h2>
                <TreatmentStrategyTab
                  strategy={analysis.comprehensiveReport.treatmentStrategy}
                />
              </section>

              <section className="print-break-before-page space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {analysisCopy.tabs.toxicity}
                </h2>
                <ToxicityTab
                  toxicity={analysis.comprehensiveReport.toxicityManagement}
                />
              </section>

              <section className="print-break-before-page space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {analysisCopy.tabs.holistic}
                </h2>
                <HolisticCareTab
                  holistic={analysis.comprehensiveReport.holisticCare}
                />
              </section>

              <section className="print-break-before-page space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {analysisCopy.tabs.questions}
                </h2>
                <DoctorQuestionsTab
                  questions={analysis.comprehensiveReport.questionsForDoctor}
                  guidelineReference={guidelineReference}
                />
              </section>
            </div>
          </CardContent>
        ) : (
          <CardContent>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center dark:border-amber-900 dark:bg-amber-950">
              <p className="font-semibold text-sm">
                {analysisCopy.legacyBannerTitle}
              </p>
              <p className="mt-2 text-muted-foreground text-sm">
                {analysisCopy.legacyBannerDescription}
              </p>
              <analysisFetcher.Form
                method="post"
                className="mt-4"
                onSubmit={onSubmitAnalysis}
              >
                <input type="hidden" name="intent" value="run-analysis" />
                <input
                  type="hidden"
                  name="guidelineId"
                  value={analysis.guidelineId}
                />
                <input type="hidden" name="force" value="1" />
                <Button type="submit" disabled={isSubmittingAnalysis}>
                  {analysisCopy.legacyBannerUpgradeButton}
                </Button>
              </analysisFetcher.Form>
            </div>
            <ReportMedicalNotice className="mt-6" />
          </CardContent>
        )}
      </Card>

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

      <PrintMedicalDisclaimer className="print:mt-12" />
    </div>
  );
}

function useRelativeTimeLabel(fallback: string) {
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  return useCallback(
    (value: string | null | undefined) => {
      if (!value) {
        return fallback;
      }

      const formatted = formatRelativeTime(value);
      return formatted === value ? fallback : formatted;
    },
    [fallback, formatRelativeTime],
  );
}

function isGuidelineJobPending(job: GuidelineJobView | null | undefined) {
  return isActiveOrPendingLlmJobStatus(job?.status);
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

function formatGuidelineReportMarkdown(input: {
  report: GuidelineAnalysisView["comprehensiveReport"];
  guidelineId: string;
  guidelineSummary: NccnGuidelineSummary | null;
  guidelineReference: NccnGuidelineView | null;
  patientName: string | null;
  generatedAt: string | null;
  referenceId: string;
  language: string;
  reportTitle: string;
  reportCopy: TranslationDictionary["common"]["reports"];
  assessmentCopy: TranslationDictionary["dashboard"]["guidelines"]["components"]["executiveSummary"]["assessment"];
  markdownCopy: TranslationDictionary["dashboard"]["guidelines"]["markdown"];
}): string {
  if (!input.report) return "";

  const escapeTableCell = (value: string) =>
    value.replaceAll("|", "\\|").replace(/\s+/g, " ").trim();

  const formatLabel = (value: string) =>
    value
      .trim()
      .replace(/_/g, " ")
      .replace(/\b\w/g, (match) => match.toUpperCase());

  const { markdownCopy: m } = input;
  const { labels: l } = m;

  const assessmentLabel = (() => {
    switch (input.report.overallAssessment) {
      case "compliant":
        return input.assessmentCopy.compliant;
      case "partially_compliant":
        return input.assessmentCopy.partiallyCompliant;
      case "needs_optimization":
        return input.assessmentCopy.needsOptimization;
      case "critical_gaps":
        return input.assessmentCopy.criticalGaps;
      default:
        return formatLabel(String(input.report.overallAssessment));
    }
  })();

  const generatedAt = input.generatedAt
    ? formatDate(input.generatedAt, "yyyy-MM-dd", input.language)
    : formatDate(new Date(), "yyyy-MM-dd", input.language);
  const guidelineLabel = input.guidelineSummary?.title ?? input.guidelineId;
  const guidelineDescriptor = input.guidelineSummary?.metaLabel
    ? `${guidelineLabel} • ${input.guidelineSummary.metaLabel}`
    : guidelineLabel;

  const lines: string[] = [
    `# ${input.reportTitle}`,
    "",
    input.reportCopy.tagline,
    "",
    `- ${input.reportCopy.fields.patient}: ${input.patientName || input.reportCopy.anonymousPatient}`,
    `- ${input.reportCopy.fields.generated}: ${generatedAt}`,
    `- ${input.reportCopy.fields.guideline}: ${guidelineDescriptor}`,
    `- ${input.reportCopy.fields.language}: ${input.language}`,
    `- ${input.reportCopy.fields.assessment}: ${assessmentLabel}`,
    `- ${input.reportCopy.fields.complianceScore}: ${input.report.complianceScore}%`,
    "",
    `## ${m.executiveSummary}`,
    input.report.executiveSummary.trim(),
  ];

  lines.push("", `## ${m.diagnosis}`, `### ${m.oneLineSummary}`);
  lines.push(input.report.diagnosis.oneLineSummary.trim());

  if (input.report.diagnosis.tnmStaging) {
    const tnm = input.report.diagnosis.tnmStaging;
    lines.push("", `### ${m.tnmStaging}`);
    lines.push(`- ${l.tumor}: ${tnm.tumor.description.trim()}`);
    lines.push(
      `  - ${l.visualImplication}: ${tnm.tumor.visualImplication.trim()}`,
    );
    lines.push(`- ${l.nodes}: ${tnm.nodes.description.trim()}`);
    lines.push(
      `  - ${l.prognosticImplication}: ${tnm.nodes.prognosticImplication.trim()}`,
    );
    lines.push(`- ${l.metastasis}: ${tnm.metastasis.description.trim()}`);
    lines.push(`- ${l.clinicalStage}: ${tnm.clinicalStage.trim()}`);
    lines.push(`- ${l.stageExplanation}: ${tnm.stageExplanation.trim()}`);
  }

  if (input.report.diagnosis.molecularProfile.length > 0) {
    lines.push("", `### ${m.molecularProfile}`);
    lines.push(
      `| ${l.biomarker} | ${l.result} | ${l.type} | ${l.significance} |`,
    );
    lines.push("| --- | --- | --- | --- |");
    for (const marker of input.report.diagnosis.molecularProfile) {
      lines.push(
        `| ${escapeTableCell(marker.biomarker)} | ${escapeTableCell(marker.result)} | ${escapeTableCell(formatLabel(marker.markerType))} | ${escapeTableCell(marker.significance)} |`,
      );
    }
  }

  if (input.report.diagnosis.criticalDataGaps.length > 0) {
    lines.push("", `### ${m.criticalDataGaps}`);
    for (const gap of input.report.diagnosis.criticalDataGaps) {
      lines.push(
        `- **${gap.missingTest.trim()}** (${l.urgency}: ${formatLabel(gap.urgency)}): ${gap.rationale.trim()}`,
      );
    }
  }

  lines.push("", `## ${m.treatmentStrategy}`);
  if (input.report.treatmentStrategy.decisionTree.length > 0) {
    lines.push(`### ${m.treatmentPaths}`);
    for (const [
      index,
      path,
    ] of input.report.treatmentStrategy.decisionTree.entries()) {
      lines.push(
        `${index + 1}. **${path.pathName.trim()}** (Evidence: ${path.evidenceLevel.trim()}, NCCN: ${path.nccnCategory.trim()})`,
      );
      if (path.mechanism.trim()) {
        lines.push(`   - ${l.mechanism}: ${path.mechanism.trim()}`);
      }
      if (path.protocol.length > 0) {
        lines.push(`   - ${l.protocol}:`);
        for (const step of path.protocol) {
          lines.push(`     - ${step.trim()}`);
        }
      }
      if (path.contraindicationWarnings.length > 0) {
        lines.push(`   - ${l.contraindications}:`);
        for (const warning of path.contraindicationWarnings) {
          lines.push(`     - ${warning.trim()}`);
        }
      }
    }
  }

  if (input.report.treatmentStrategy.visualTimeline.length > 0) {
    lines.push("", `### ${m.suggestedTimeline}`);
    lines.push(`| ${l.phase} | ${l.estimatedDuration} | ${l.description} |`);
    lines.push("| --- | --- | --- |");
    const sortedTimeline = [
      ...input.report.treatmentStrategy.visualTimeline,
    ].sort((left, right) => left.sequence - right.sequence);
    for (const phase of sortedTimeline) {
      lines.push(
        `| ${escapeTableCell(phase.phase)} | ${escapeTableCell(phase.estimatedDuration)} | ${escapeTableCell(phase.description)} |`,
      );
    }
  }

  if (input.report.treatmentStrategy.clinicalTrialKeywords.length > 0) {
    lines.push("", `### ${m.clinicalTrialKeywords}`);
    for (const match of input.report.treatmentStrategy.clinicalTrialKeywords) {
      lines.push(
        `- **${match.mutation.trim()}** (${l.phase}: ${match.phase.trim()}): ${match.keywords.join(", ")}`,
      );
    }
  }

  lines.push("", `## ${m.toxicitySafety}`);
  if (input.report.toxicityManagement.sideEffectMatrix.length > 0) {
    lines.push(`### ${m.sideEffectMatrix}`);
    for (const profile of input.report.toxicityManagement.sideEffectMatrix) {
      lines.push(`- **${profile.drug.trim()}**`);
      if (profile.acute.length > 0) {
        lines.push(`  - ${l.acute}: ${profile.acute.join("; ")}`);
      }
      if (profile.cumulative.length > 0) {
        lines.push(`  - ${l.cumulative}: ${profile.cumulative.join("; ")}`);
      }
      if (profile.longTerm.length > 0) {
        lines.push(`  - ${l.longTerm}: ${profile.longTerm.join("; ")}`);
      }
    }
  }

  if (input.report.toxicityManagement.prehabilitationPlan.length > 0) {
    lines.push("", `### ${m.prehabilitationPlan}`);
    for (const action of input.report.toxicityManagement.prehabilitationPlan) {
      lines.push(
        `- **${action.action.trim()}** (${l.timing}: ${action.timing.trim()}): ${action.rationale.trim()}`,
      );
    }
  }

  lines.push("", `## ${m.holisticCare}`);
  const nutrition = input.report.holisticCare.nutritionalStrategy;
  lines.push(`### ${m.nutritionStrategy}`);
  lines.push(`- ${l.dietaryApproach}: ${nutrition.dietaryApproach.trim()}`);
  if (nutrition.specificRecommendations.length > 0) {
    lines.push(`- ${l.recommendations}:`);
    for (const recommendation of nutrition.specificRecommendations) {
      lines.push(`  - ${recommendation.trim()}`);
    }
  }
  if (nutrition.supplementInteractions.length > 0) {
    lines.push("", `### ${m.supplementInteractions}`);
    lines.push(
      `| ${input.markdownCopy.labels.biomarker} | ${l.interaction} | ${l.recommendations} |`,
    );
    lines.push("| --- | --- | --- |");
    for (const interaction of nutrition.supplementInteractions) {
      lines.push(
        `| ${escapeTableCell(interaction.supplement)} | ${escapeTableCell(interaction.interaction)} | ${escapeTableCell(interaction.recommendation)} |`,
      );
    }
  }

  const psychosocial = input.report.holisticCare.psychosocial;
  lines.push("", `### ${m.psychosocial}`);
  if (psychosocial.heritableRiskAnalysis.trim()) {
    lines.push(
      `- ${l.heritableRiskAnalysis}: ${psychosocial.heritableRiskAnalysis.trim()}`,
    );
  }
  lines.push(
    `- ${l.familialPattern}: ${formatLabel(psychosocial.familialPattern)}`,
  );
  if (psychosocial.caregiverGuidance.trim()) {
    lines.push(
      `- ${l.caregiverGuidance}: ${psychosocial.caregiverGuidance.trim()}`,
    );
  }

  if (input.report.questionsForDoctor.length > 0) {
    lines.push("", `## ${l.doctorDiscussionGuide}`);

    const byPriority = new Map<
      string,
      typeof input.report.questionsForDoctor
    >();
    for (const question of input.report.questionsForDoctor) {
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
          lines.push(`  - ${l.context}: ${question.context.trim()}`);
        }
      }
      lines.push("");
    }
  }

  if (input.guidelineReference?.sections.keyPoints) {
    lines.push("", `## ${input.guidelineReference.sections.keyPoints.heading}`);
    lines.push(input.guidelineReference.sections.keyPoints.content.trim());
  }

  if (input.guidelineReference?.sections.questionsToAsk) {
    lines.push(
      "",
      `## ${input.guidelineReference.sections.questionsToAsk.heading}`,
    );
    lines.push(input.guidelineReference.sections.questionsToAsk.content.trim());
  }

  if (input.guidelineReference?.sections.glossary) {
    lines.push("", `## ${input.guidelineReference.sections.glossary.heading}`);
    lines.push(input.guidelineReference.sections.glossary.content.trim());
  }

  const includedReferenceHeadings = new Set(
    [
      input.guidelineReference?.sections.keyPoints?.heading,
      input.guidelineReference?.sections.questionsToAsk?.heading,
      input.guidelineReference?.sections.glossary?.heading,
    ].filter((heading): heading is string => Boolean(heading)),
  );
  const referenceSections =
    input.guidelineReference?.referenceSections.filter(
      (section) => !includedReferenceHeadings.has(section.heading),
    ) ?? [];
  for (const section of referenceSections.slice(0, 4)) {
    lines.push("", `## ${section.heading}`);
    lines.push(section.content.trim());
  }

  lines.push(
    "---",
    "",
    input.reportCopy.markdown.disclaimer,
    "",
    input.reportCopy.url,
  );

  return lines.join("\n").trim();
}
