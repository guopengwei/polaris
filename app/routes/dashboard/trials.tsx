import {
  Activity,
  AlertCircleIcon,
  BeakerIcon,
  Check,
  ChevronDownIcon,
  ClipboardIcon,
  Dna,
  DownloadIcon,
  FileTextIcon,
  Loader2Icon,
  MapPin,
  Search,
  Settings2,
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
  useNavigate,
  useParams,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { PurchaseCreditsDialog } from "~/components/billing";
import { PageHeader } from "~/components/layout/page-header";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { PrintMedicalDisclaimer } from "~/components/reports/PrintMedicalDisclaimer";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Markdown } from "~/components/ui/markdown";
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";
import { Progress } from "~/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Separator } from "~/components/ui/separator";
import { Textarea } from "~/components/ui/textarea";
import { useAuthUser } from "~/hooks/use-auth-user";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import {
  CREDITS_PER_ANALYSIS,
  getRunsFromCredits,
} from "~/lib/constants/credits";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { isPatientRole } from "~/lib/constants/roles";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import {
  buildTrialShareSummary,
  getPatientTrialMatchById,
  getPatientTrialMatches,
  type TrialMatch,
} from "~/lib/services/clinical-trials.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { DEFAULT_TRIAL_ASSESSMENT_LIMIT } from "~/lib/services/trial-matching/constants";
import {
  extractCountryFromLocation,
  formatTrialPhaseLabel,
  getTrialMatchingProgress,
  normalizeTrialPhase,
  phaseComparator,
} from "~/lib/services/trial-matching/view-utils";
import {
  getLatestTrialMatchingJob,
  type TrialMatchingJobSummary,
  triggerSingleTrialAssessment,
  triggerTrialMatchingJob,
} from "~/lib/services/trial-matching.worker.server";
import { requireUser } from "~/middlewares/auth-guard";

function useTrialsTranslations() {
  const translations = useTranslations().dashboard.trials;
  if (!translations) {
    throw new Error("Missing dashboard.trials translations");
  }
  return translations;
}

type TrialFilters = {
  countries: string[];
  decisions: string[];
  phases: string[];
};

type LoaderData = {
  trials: TrialMatch[];
  filters: TrialFilters;
  job: TrialMatchingJobSummary | null;
  patientName: string | null;
};

type PaymentGateErrorResponse = {
  success: false;
  error: "payment_required";
  creditBalance: number;
  freeTrialRemaining: number;
  intent?: string;
};

const TRIALS_ROUTE = "/dashboard/trials" as const;
const ASSESSMENT_LIMIT = DEFAULT_TRIAL_ASSESSMENT_LIMIT;
const SURFACE_TRIAL_LIMIT = 30;
type ButtonCopy = ReturnType<
  typeof useTrialsTranslations
>["matching"]["buttons"];

export const meta: MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).dashboard.trials.pageTitle },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => [
    { label: t("dashboard.trials.breadcrumb"), to: TRIALS_ROUTE },
  ],
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const allTrials = await getPatientTrialMatches(user.id);

  // HARD FILTER: Only show recruiting trials
  const recruitingTrials = allTrials.filter((trial) => trial.isRecruiting);
  const trials = recruitingTrials.slice(0, SURFACE_TRIAL_LIMIT);

  // Extract countries from locations
  const countries = Array.from(
    new Set(
      trials
        .map((trial) => extractCountryFromLocation(trial.location))
        .filter((value): value is string => Boolean(value)),
    ),
  ).sort((a, b) => a.localeCompare(b));

  const decisions = Array.from(
    new Set(
      trials
        .map((trial) => trial.decision?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ).sort((a, b) => a.localeCompare(b));

  // Extract and normalize phases
  const phases = Array.from(
    new Set(
      trials
        .map((trial) => normalizeTrialPhase(trial.phase))
        .filter((value): value is string => Boolean(value)),
    ),
  ).sort(phaseComparator);

  const job = await getLatestTrialMatchingJob(user.id);

  return data<LoaderData>({
    trials,
    filters: { countries, decisions, phases },
    job,
    patientName: user.name,
  });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & {
  context: {
    cloudflare: { env: Env };
  };
}) {
  const { user } = await requireUser(request);

  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }

  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);
  const actionsT = uiCopy.dashboard.trials.actions;
  const shareSummaryCopy = uiCopy.dashboard.trials.shareSummary;

  const formData = await request.formData();
  const intent = formData.get("_intent");
  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  recordAiLanguageResolution({
    env: context.cloudflare?.env,
    feature: "trials",
    userRole: user.role,
    resolution: languageResolution,
  });
  const language = languageResolution.language;

  if (intent === "share-summary") {
    const selectedIds = formData.getAll("trialId").flatMap((value) =>
      String(value)
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean),
    );

    if (selectedIds.length === 0) {
      return data({ error: actionsT.shareSummaryError }, { status: 400 });
    }

    const trials = await getPatientTrialMatches(user.id);

    try {
      const summary = buildTrialShareSummary({
        patientName: user.name,
        patientNameFallback: uiCopy.common.labels.patient,
        copy: shareSummaryCopy,
        trials,
        selectedIds,
      });
      return data({ summary });
    } catch (error) {
      const code = error instanceof Error ? error.message : null;
      const message =
        code === "trial-selection-required"
          ? actionsT.shareSummaryError
          : code === "trial-selection-mismatch"
            ? actionsT.shareSummaryMismatch
            : actionsT.shareSummaryBuildError;
      const status =
        code === "trial-selection-required" ||
        code === "trial-selection-mismatch"
          ? 400
          : 500;
      if (status === 500) {
        console.error("Trial summary generation error", error);
      }
      return data({ error: message }, { status });
    }
  }

  if (intent === "start-trial-matching") {
    const env = context.cloudflare?.env;
    if (!env) {
      return data(
        {
          success: false,
          error: actionsT.cloudflareError,
        },
        { status: 500 },
      );
    }

    const overrideCondition = stringOrNull(formData.get("overrideCondition"));
    const overrideBiomarkers = parseList(formData.get("overrideBiomarkers"));
    const overrideMutations = parseList(formData.get("overrideMutations"));
    const overrideKeywords = parseList(formData.get("overrideKeywords"));
    const overrideNegativeKeywords = parseList(
      formData.get("overrideNegativeKeywords"),
    );
    const overrideCancerSubtype = stringOrNull(
      formData.get("overrideCancerSubtype"),
    );
    const overrideTreatmentStatus = stringOrNull(
      formData.get("overrideTreatmentStatus"),
    );
    const overrideLocation = stringOrNull(formData.get("overrideLocation"));
    type TherapyFocus =
      | "targeted"
      | "immunotherapy"
      | "cell"
      | "any"
      | undefined;
    const therapyFocusRaw = stringOrNull(formData.get("therapyFocus"));
    const therapyFocus: TherapyFocus =
      therapyFocusRaw === "targeted" ||
      therapyFocusRaw === "immunotherapy" ||
      therapyFocusRaw === "cell" ||
      therapyFocusRaw === "any"
        ? therapyFocusRaw
        : undefined;
    const strictLocation = formData.get("strictLocation") === "on";
    const searchOverrides =
      overrideCondition ||
      overrideBiomarkers.length ||
      overrideMutations.length ||
      overrideKeywords.length ||
      overrideNegativeKeywords.length ||
      overrideCancerSubtype ||
      overrideTreatmentStatus ||
      overrideLocation ||
      therapyFocus
        ? {
            condition: overrideCondition ?? undefined,
            biomarkers: overrideBiomarkers.length
              ? overrideBiomarkers
              : undefined,
            mutationKeywords: overrideMutations.length
              ? overrideMutations
              : undefined,
            keywords: overrideKeywords.length ? overrideKeywords : undefined,
            negativeKeywords: overrideNegativeKeywords.length
              ? overrideNegativeKeywords
              : undefined,
            cancerSubtype: overrideCancerSubtype ?? undefined,
            treatmentStatus: overrideTreatmentStatus ?? undefined,
            location: overrideLocation ?? undefined,
            therapyFocus,
          }
        : undefined;

    try {
      const { jobId } = await triggerTrialMatchingJob(env, {
        patientId: user.id,
        requestedBy: user.id,
        userRole: user.role,
        language,
        searchOverrides,
        strictLocation,
        assessmentLimit: ASSESSMENT_LIMIT,
      });
      return data({ success: true, jobId });
    } catch (error) {
      if (error instanceof PaymentRequiredError) {
        return data({
          success: false,
          error: "payment_required",
          creditBalance: error.creditBalance,
          freeTrialRemaining: error.freeTrialRemaining,
        });
      }
      console.error("Failed to enqueue trial matching job", error);
      return data(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : actionsT.startMatchingError,
        },
        { status: 500 },
      );
    }
  }

  if (intent === "assess-single-trial") {
    const env = context.cloudflare?.env;
    if (!env) {
      return data(
        {
          success: false,
          error: actionsT.cloudflareError,
        },
        { status: 500 },
      );
    }

    const trialId = formData.get("trialId");
    const nctId = formData.get("nctId");

    if (typeof trialId !== "string" || !trialId) {
      return data({ error: actionsT.trialIdRequired }, { status: 400 });
    }

    if (typeof nctId !== "string" || !nctId) {
      return data({ error: actionsT.nctIdRequired }, { status: 400 });
    }

    const normalizedNctId = nctId.trim().toUpperCase();
    const match = await getPatientTrialMatchById(user.id, trialId);
    const matchNctId = match?.nctId?.trim().toUpperCase();
    if (!match || matchNctId !== normalizedNctId) {
      return data({ error: actionsT.trialNotFound }, { status: 404 });
    }

    try {
      const { jobId } = await triggerSingleTrialAssessment(env, {
        patientId: user.id,
        trialId: match.id,
        nctId: match.nctId,
        requestedBy: user.id,
        userRole: user.role,
        language,
      });
      return data({ success: true, jobId, assessedTrialId: trialId });
    } catch (error) {
      if (error instanceof PaymentRequiredError) {
        return data({
          success: false,
          error: "payment_required",
          creditBalance: error.creditBalance,
          freeTrialRemaining: error.freeTrialRemaining,
        });
      }
      console.error("Failed to trigger single trial assessment", error);
      return data(
        {
          success: false,
          error: error instanceof Error ? error.message : actionsT.assessError,
        },
        { status: 500 },
      );
    }
  }

  return data({ error: actionsT.unsupportedAction }, { status: 400 });
}

export default function TrialsRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const { trials: rawTrials, filters, job, patientName } = loaderData;
  const { proxyPatientId } = useParams();
  const trialsBasePath = proxyPatientId
    ? `/dashboard/managed-patients/${proxyPatientId}/trials`
    : TRIALS_ROUTE;
  const documentsBasePath = proxyPatientId
    ? `/dashboard/managed-patients/${proxyPatientId}/documents`
    : "/dashboard/documents";
  const trialJobsPollUrl = proxyPatientId
    ? `/api/poll/trial-jobs?patientId=${encodeURIComponent(proxyPatientId)}`
    : "/api/poll/trial-jobs";
  const isJobRunning = isActiveOrPendingLlmJobStatus(job?.status);
  // Hide stale results while a new matching run is in progress
  const trials = isJobRunning ? [] : rawTrials;
  const t = useTrialsTranslations();
  const { user } = useAuthUser();
  const reportCopy = useTranslations().common.reports;
  const reportPdfActions = useTranslations().common.reportPdfActions;
  const { language } = useI18n();
  const matchingCopy = t.matching;
  const statusLabels = matchingCopy.statusLabels;
  const descriptionCopy = matchingCopy.descriptions;
  const matchesCopy = matchingCopy.matches;
  const buttonCopy = matchingCopy.buttons;
  const updatedLabelTemplate = matchingCopy.updatedLabel;

  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [decisionFilter, setDecisionFilter] = useState<string>("all");
  const [phaseFilter, setPhaseFilter] = useState<string>("all");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedTrialIds, setSelectedTrialIds] = useState<Set<string>>(() => {
    const top = trials.at(0);
    return new Set(top ? [top.id] : []);
  });
  const [pdfExportTrialIds, setPdfExportTrialIds] = useState<string[] | null>(
    null,
  );
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);

  const shareFetcher = useFetcher<{ summary?: string; error?: string }>();
  const navigate = useNavigate();
  const matchFetcher = useFetcher<
    | { success?: boolean; error?: string; jobId?: string }
    | {
        success: false;
        error: "payment_required";
        creditBalance: number;
        freeTrialRemaining: number;
      }
  >();
  const assessFetcher = useFetcher<
    | {
        success?: boolean;
        error?: string;
        jobId?: string;
        assessedTrialId?: string;
      }
    | {
        success: false;
        error: "payment_required";
        creditBalance: number;
        freeTrialRemaining: number;
      }
  >();
  const revalidator = useRevalidator();
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const isMatchSubmitting = matchFetcher.state !== "idle";
  const wasMatchSubmitting = useRef(false);
  const [assessingTrialId, setAssessingTrialId] = useState<string | null>(null);
  const wasAssessing = useRef(false);
  const pollingSignatureRef = useRef<string | null>(null);
  const pendingJobs = useMemo(
    () => (job && isActiveOrPendingLlmJobStatus(job.status) ? [job] : []),
    [job],
  );
  const shouldShowReportActions = Boolean(job && job.status === "completed");
  const trialReportDownloadHref = job
    ? buildReportPdfDownloadPath("trial-search", job.id)
    : null;
  const trialReportEmailEndpoint = job
    ? buildReportPdfEmailPath("trial-search", job.id)
    : null;
  const trialPdfKey = job?.trialSearchPdfKey ?? null;
  const trialPdfState = resolveReportPdfState({
    reportStatus: job?.status ?? null,
    pdfKey: trialPdfKey,
  });
  const isTrialPdfReady = trialPdfState === "ready";
  const isTrialPdfFailed = trialPdfState === "failed";
  const isTrialPdfGenerating = trialPdfState === "generating";

  useReportPdfPolling({
    reportType: "trial-search",
    reportId: job?.id ?? null,
    reportStatus: job?.status ?? null,
    pdfKey: trialPdfKey,
  });
  const pdfExportTrials = useMemo(() => {
    if (!pdfExportTrialIds) return [];
    const selectedSet = new Set(pdfExportTrialIds);
    return trials.filter((trial) => selectedSet.has(trial.id));
  }, [pdfExportTrialIds, trials]);

  useEffect(() => {
    if (!pdfExportTrialIds) return;
    if (typeof window === "undefined") return;

    const previousTitle = document.title;
    const dateLabel = new Date().toISOString().slice(0, 10);
    document.title = `clinical-trials-export-${dateLabel}`;

    const handleAfterPrint = () => {
      setPdfExportTrialIds(null);
    };

    window.addEventListener("afterprint", handleAfterPrint);
    window.addEventListener("focus", handleAfterPrint);
    const timeout = window.setTimeout(() => window.print(), 0);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("afterprint", handleAfterPrint);
      window.removeEventListener("focus", handleAfterPrint);
      document.title = previousTitle;
    };
  }, [pdfExportTrialIds]);

  const filteredTrials = useMemo(() => {
    return trials
      .filter((trial) => {
        // Country filter
        const trialCountry = extractCountryFromLocation(trial.location);
        const countryMatches =
          countryFilter === "all" ||
          trialCountry?.toLowerCase() === countryFilter.toLowerCase();

        // Decision filter
        const decisionMatches =
          decisionFilter === "all" ||
          trial.decision?.toLowerCase() === decisionFilter.toLowerCase();

        // Phase filter
        const trialPhase = normalizeTrialPhase(trial.phase);
        const phaseMatches =
          phaseFilter === "all" ||
          trialPhase?.toLowerCase() === phaseFilter.toLowerCase();

        return countryMatches && decisionMatches && phaseMatches;
      })
      .sort((a, b) => (b.rankingScore ?? 0) - (a.rankingScore ?? 0)); // Sort by score descending
  }, [trials, countryFilter, decisionFilter, phaseFilter]);
  const groupedTrials = useMemo(() => {
    const buckets: Record<
      "targeted" | "immunotherapy" | "cell" | "other",
      TrialMatch[]
    > = {
      targeted: [],
      immunotherapy: [],
      cell: [],
      other: [],
    };
    for (const trial of filteredTrials) {
      const category = deriveTherapyCategory(trial);
      buckets[category].push(trial);
    }
    return buckets;
  }, [filteredTrials]);

  useEffect(() => {
    setSelectedTrialIds((prev) => {
      const availableIds = new Set(trials.map((trial) => trial.id));
      const next = new Set<string>();

      for (const id of prev) {
        if (availableIds.has(id)) {
          next.add(id);
        }
      }

      if (next.size === 0 && trials[0]) {
        next.add(trials[0].id);
      }

      if (areSetsEqual(prev, next)) {
        return prev;
      }

      return next;
    });
  }, [trials]);

  const handleToggleTrial = useCallback((trialId: string) => {
    setSelectedTrialIds((prev) => {
      const next = new Set(prev);
      if (next.has(trialId)) {
        next.delete(trialId);
      } else {
        next.add(trialId);
      }
      return next;
    });
  }, []);

  const handleFilterChange = useCallback(
    (update: Partial<{ country: string; decision: string; phase: string }>) => {
      if (update.country !== undefined) setCountryFilter(update.country);
      if (update.decision !== undefined) setDecisionFilter(update.decision);
      if (update.phase !== undefined) setPhaseFilter(update.phase);
    },
    [],
  );

  const handleCopySelected = useCallback(() => {
    if (selectedTrialIds.size === 0) {
      toast.error(t.share.toasts.selectAtLeastOne);
      return;
    }

    const formData = new FormData();
    formData.append("_intent", "share-summary");
    for (const id of selectedTrialIds) {
      formData.append("trialId", id);
    }
    shareFetcher.submit(formData, {
      method: "post",
      action: trialsBasePath,
    });
  }, [selectedTrialIds, shareFetcher, t, trialsBasePath]);

  const handleExportCsv = useCallback(() => {
    if (selectedTrialIds.size === 0) {
      toast.error(t.share.toasts.selectAtLeastOne);
      return;
    }

    const selectedTrials = trials.filter((trial) =>
      selectedTrialIds.has(trial.id),
    );
    if (selectedTrials.length === 0) {
      toast.error(t.share.toasts.selectAtLeastOne);
      return;
    }
    const csvContent = generateTrialsCSV(selectedTrials, t);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `clinical_trials_export_${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [selectedTrialIds, t.share.toasts.selectAtLeastOne, trials, t]);

  const handleExportPdf = useCallback(() => {
    if (selectedTrialIds.size === 0) {
      toast.error(t.share.toasts.selectAtLeastOne);
      return;
    }

    const availableIds = new Set(trials.map((trial) => trial.id));
    const selectedIds = Array.from(selectedTrialIds).filter((id) =>
      availableIds.has(id),
    );

    if (selectedIds.length === 0) {
      toast.error(t.share.toasts.selectAtLeastOne);
      return;
    }

    setPdfExportTrialIds(selectedIds);
  }, [selectedTrialIds, t.share.toasts.selectAtLeastOne, trials]);

  const handlePrintReportFallback = useCallback(() => {
    if (trials.length === 0) {
      if (typeof window === "undefined") return;
      window.setTimeout(() => window.print(), 0);
      return;
    }

    setPdfExportTrialIds(trials.map((trial) => trial.id));
  }, [trials]);

  const handleViewTrialDetails = useCallback(
    (trial: TrialMatch) => {
      navigate(`${trialsBasePath}/${trial.nctId}`);
    },
    [navigate, trialsBasePath],
  );

  const handleAssessTrial = useCallback(
    (trial: TrialMatch) => {
      setAssessingTrialId(trial.id);
      const formData = new FormData();
      formData.append("_intent", "assess-single-trial");
      formData.append("trialId", trial.id);
      formData.append("nctId", trial.nctId);
      formData.append("language", language);
      assessFetcher.submit(formData, {
        method: "post",
        action: trialsBasePath,
      });
    },
    [assessFetcher, language, trialsBasePath],
  );

  // Handle assess fetcher result
  useEffect(() => {
    const submitting = assessFetcher.state !== "idle";
    if (wasAssessing.current && !submitting) {
      if (assessFetcher.data?.success) {
        toast.success(t.toasts.assessmentStarted);
        setAssessingTrialId(null);
        revalidator.revalidate();
      } else if (assessFetcher.data?.error) {
        toast.error(assessFetcher.data.error);
        setAssessingTrialId(null);
      }
    }
    wasAssessing.current = submitting;
  }, [
    assessFetcher.data,
    assessFetcher.state,
    revalidator,
    t.toasts.assessmentStarted,
  ]);

  useEffect(() => {
    if (shareFetcher.data?.summary) {
      const text = shareFetcher.data.summary;

      if (navigator.clipboard) {
        navigator.clipboard
          .writeText(text)
          .then(() => {
            toast.success(t.share.toasts.copied);
          })
          .catch(() => {
            toast.message(t.share.toasts.readyTitle, {
              description: t.share.toasts.readyDescription,
            });
          });
      } else {
        toast.message(t.share.toasts.readyTitle, {
          description: t.share.toasts.readyDescription,
        });
      }
    } else if (shareFetcher.data?.error) {
      toast.error(shareFetcher.data.error ?? t.actions.shareSummaryBuildError);
    }
  }, [
    shareFetcher.data,
    t.actions.shareSummaryBuildError,
    t.share.toasts.copied,
    t.share.toasts.readyDescription,
    t.share.toasts.readyTitle,
  ]);

  useEffect(() => {
    const isSubmitting = matchFetcher.state !== "idle";
    if (wasMatchSubmitting.current && !isSubmitting) {
      if (matchFetcher.data?.success) {
        toast.success(t.toasts.matchingStarted);
        revalidator.revalidate();
      } else if (
        matchFetcher.data?.error &&
        matchFetcher.data.error !== "payment_required"
      ) {
        toast.error(matchFetcher.data.error);
      }
    }
    wasMatchSubmitting.current = isSubmitting;
  }, [
    matchFetcher.data,
    matchFetcher.state,
    revalidator,
    t.toasts.matchingStarted,
  ]);

  useEffect(() => {
    if (pendingJobs.length === 0) {
      pollingSignatureRef.current = null;
    }
  }, [pendingJobs.length]);

  useTargetedPolling<{ signature: string }, (typeof pendingJobs)[number]>({
    url: pendingJobs.length > 0 ? trialJobsPollUrl : null,
    isEnabled: pendingJobs.length > 0,
    pendingItems: pendingJobs,
    getQueuedAt: (currentJob) => currentJob.startedAt ?? currentJob.queuedAt,
    intervals: { shortMs: 5000, mediumMs: 5000, longMs: 5000 },
    onData: (payload) => {
      if (!payload?.signature) {
        return;
      }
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

  // Payment required state
  const paymentRequired =
    (matchFetcher.data?.error === "payment_required" &&
      "creditBalance" in matchFetcher.data) ||
    (assessFetcher.data?.error === "payment_required" &&
      "creditBalance" in assessFetcher.data);
  const paymentData: PaymentGateErrorResponse | null = paymentRequired
    ? matchFetcher.data?.error === "payment_required"
      ? (matchFetcher.data as PaymentGateErrorResponse)
      : assessFetcher.data?.error === "payment_required"
        ? (assessFetcher.data as PaymentGateErrorResponse)
        : null
    : null;
  const paymentFreeTrialRunsRemaining = paymentData
    ? getRunsFromCredits(paymentData.freeTrialRemaining)
    : 0;
  const freeTrialRunSuffix = paymentFreeTrialRunsRemaining === 1 ? "" : "s";
  const freeTrialCreditSuffix = paymentData
    ? paymentData.freeTrialRemaining === 1
      ? ""
      : "s"
    : "";
  const paymentFreeRunsCopy = paymentData
    ? formatTemplate(t.payment.freeRunsLeft, {
        runs: String(paymentFreeTrialRunsRemaining),
        credits: String(paymentData.freeTrialRemaining),
        s_runs: freeTrialRunSuffix,
        s_credits: freeTrialCreditSuffix,
      })
        .replace("{s}", freeTrialRunSuffix)
        .replace("{s}", freeTrialCreditSuffix)
    : null;
  const paymentAlert =
    paymentRequired && paymentData ? (
      <Alert
        variant="destructive"
        className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950"
      >
        <AlertCircleIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <AlertTitle className="text-amber-800 dark:text-amber-200">
          {t.payment.creditsRequiredTitle}
        </AlertTitle>
        <AlertDescription className="text-amber-700 dark:text-amber-300">
          <p className="mb-3">
            {formatTemplate(t.payment.creditsRequiredDesc, {
              credits: String(CREDITS_PER_ANALYSIS),
            })}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {paymentData.creditBalance > 0 && (
              <span>
                {formatTemplate(t.payment.availableCredits, {
                  count: String(paymentData.creditBalance),
                }).replace("{s}", paymentData.creditBalance !== 1 ? "s" : "")}
              </span>
            )}
            {paymentData.freeTrialRemaining > 0 && (
              <span>{paymentFreeRunsCopy}</span>
            )}
          </div>
          <div className="mt-4">
            <Button
              size="sm"
              onClick={() => setShowPurchaseDialog(true)}
              className="bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600"
            >
              <SparklesIcon className="mr-2 h-4 w-4" />
              {t.payment.purchaseButton}
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    ) : null;

  useEffect(() => {
    if (!paymentRequired) return;
    setShowPurchaseDialog(true);
    toast.error(t.matching.paymentRequiredToast);
  }, [paymentRequired, t.matching.paymentRequiredToast]);

  const showJobProgress = isActiveOrPendingLlmJobStatus(job?.status);
  const progressInfo =
    showJobProgress && job
      ? getTrialMatchingProgress(
          job.status,
          job.liveMatchCount,
          job.assessmentLimit,
        )
      : null;
  const jobProgress = progressInfo?.percent ?? null;
  const progressPhaseKey = progressInfo?.phase ?? null;
  const progressPhaseCopy = t.matching.progressPhases;
  const progressMessage = progressPhaseKey
    ? progressPhaseKey === "analyzing"
      ? formatTemplate(progressPhaseCopy.analyzing, {
          count: String(job?.liveMatchCount ?? 0),
        })
      : progressPhaseCopy[progressPhaseKey]
    : null;
  const jobStatusLabel = job ? statusLabels[job.status] : statusLabels.idle;
  const jobTimingSource =
    job?.completedAt ?? job?.updatedAt ?? job?.createdAt ?? null;
  const jobTiming = jobTimingSource
    ? formatRelativeTime(jobTimingSource)
    : null;
  const relativeTime = jobTiming ?? descriptionCopy.recently;
  const pageDescription = t.pageDescriptionTemplate;
  const jobDescription = job
    ? job.status === "completed"
      ? formatTemplate(descriptionCopy.completed, { time: relativeTime })
      : job.status === "failed"
        ? job.lastError
          ? formatTemplate(descriptionCopy.failedWithError, {
              time: relativeTime,
              error: job.lastError,
            })
          : formatTemplate(descriptionCopy.failed, { time: relativeTime })
        : job.status === "processing"
          ? descriptionCopy.processing
          : descriptionCopy.queued
    : descriptionCopy.idle;
  const jobMatchesDescription =
    job && job.matchCount > 0
      ? formatTemplate(
          job.matchCount === 1 ? matchesCopy.singular : matchesCopy.plural,
          { count: String(job.matchCount) },
        )
      : matchesCopy.none;
  const matchingButtonDisabled = isMatchSubmitting || isJobRunning;

  if (trials.length === 0) {
    return (
      <>
        <div className="flex flex-col gap-8">
          <TrialsHero
            t={t}
            job={job}
            pageDescription={pageDescription}
            jobDescription={jobDescription}
            jobStatusLabel={jobStatusLabel}
            jobMatchesDescription={jobMatchesDescription}
            jobTiming={jobTiming}
            updatedLabelTemplate={updatedLabelTemplate}
            showJobProgress={showJobProgress}
            jobProgress={jobProgress}
            progressMessage={progressMessage}
            matchingButtonDisabled={matchingButtonDisabled}
            isJobRunning={isJobRunning}
            isMatchSubmitting={isMatchSubmitting}
            buttonCopy={buttonCopy}
            showAdvanced={showAdvanced}
            onToggleAdvanced={() => setShowAdvanced((prev) => !prev)}
            language={language}
            matchFetcher={matchFetcher}
          />
          {paymentAlert}
          <WorkspaceActionCard
            title={t.empty.title}
            description={t.empty.description}
            icon={<BeakerIcon className="size-5" aria-hidden />}
            cta={{
              label: t.empty.ctaLabel,
              to: documentsBasePath,
            }}
          />
        </div>
        <PurchaseCreditsDialog
          open={showPurchaseDialog}
          onOpenChange={setShowPurchaseDialog}
        />
      </>
    );
  }

  return (
    <>
      {pdfExportTrialIds ? (
        <div className="print-report-root hidden print:block print:p-8 print:pt-0">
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
                value: new Date().toISOString().slice(0, 10),
              },
              {
                label: reportCopy.fields.trials,
                value: String(pdfExportTrials.length),
              },
            ]}
          />

          <section className="space-y-4 pt-6">
            <h2 className="font-semibold text-foreground text-lg">
              {t.share.selectedTrials}
            </h2>
            <div className="space-y-4">
              {pdfExportTrials.map((trial) => (
                <article
                  key={trial.id}
                  className="print-avoid-break rounded-lg border border-gray-200 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold text-base text-foreground">
                        {trial.title}
                      </h3>
                      <p className="mt-1 text-muted-foreground text-xs">
                        {t.detailModal.labels.nctId}:{" "}
                        <span className="font-mono">{trial.nctId}</span>
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-muted-foreground text-xs">
                        {t.detailModal.labels.score}
                      </p>
                      <p className="font-semibold text-base text-foreground">
                        {trial.rankingScore ?? "—"}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-3 grid grid-cols-[auto,1fr] gap-x-4 gap-y-1 text-xs">
                    {trial.phase ? (
                      <>
                        <dt className="text-muted-foreground">
                          {t.detailModal.labels.phase}
                        </dt>
                        <dd className="text-foreground">{trial.phase}</dd>
                      </>
                    ) : null}
                    {trial.location ? (
                      <>
                        <dt className="text-muted-foreground">
                          {t.detailModal.labels.location}
                        </dt>
                        <dd className="text-foreground">{trial.location}</dd>
                      </>
                    ) : null}
                    {trial.status ? (
                      <>
                        <dt className="text-muted-foreground">
                          {t.detailModal.labels.status}
                        </dt>
                        <dd className="text-foreground">{trial.status}</dd>
                      </>
                    ) : null}
                    {trial.decision ? (
                      <>
                        <dt className="text-muted-foreground">
                          {t.detailModal.labels.decision}
                        </dt>
                        <dd className="text-foreground">{trial.decision}</dd>
                      </>
                    ) : null}
                  </dl>

                  {trial.rationale ? (
                    <div className="mt-3 space-y-1">
                      <p className="font-semibold text-foreground text-sm">
                        {t.detailModal.labels.rationale}
                      </p>
                      <p className="whitespace-pre-wrap text-muted-foreground text-sm">
                        {trial.rationale}
                      </p>
                    </div>
                  ) : null}

                  <p className="mt-3 text-xs">
                    <a
                      href={`https://clinicaltrials.gov/study/${trial.nctId}`}
                      className="text-info underline"
                    >
                      {t.detailModal.viewOnCtGov}
                    </a>
                  </p>
                </article>
              ))}
            </div>

            <PrintMedicalDisclaimer className="print:mt-12" />
          </section>
        </div>
      ) : null}

      <div
        className={cn(
          "flex flex-col gap-8",
          pdfExportTrialIds ? "print:hidden" : undefined,
        )}
      >
        <MobilePageSummary
          summary={t.mobileSummary.text}
          nextStepLabel={t.mobileSummary.nextStep}
          nextStepOnClick={() => {
            if (!isJobRunning && !isMatchSubmitting) {
              const formData = new FormData();
              formData.append("_intent", "start-trial-matching");
              formData.append("language", language);
              matchFetcher.submit(formData, {
                method: "post",
                action: trialsBasePath,
              });
            }
          }}
        />
        {shouldShowReportActions ? (
          <div className="flex justify-end">
            <ReportActionMenu
              downloadHref={trialReportDownloadHref}
              onEmail={() => setIsEmailDialogOpen(true)}
              onPrint={handlePrintReportFallback}
              isPdfReady={isTrialPdfReady}
              isPdfGenerating={isTrialPdfGenerating}
              isPdfFailed={isTrialPdfFailed}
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
        ) : null}
        <TrialsHero
          t={t}
          job={job}
          pageDescription={pageDescription}
          jobDescription={jobDescription}
          jobStatusLabel={jobStatusLabel}
          jobMatchesDescription={jobMatchesDescription}
          jobTiming={jobTiming}
          updatedLabelTemplate={updatedLabelTemplate}
          showJobProgress={showJobProgress}
          jobProgress={jobProgress}
          progressMessage={progressMessage}
          matchingButtonDisabled={matchingButtonDisabled}
          isJobRunning={isJobRunning}
          isMatchSubmitting={isMatchSubmitting}
          buttonCopy={buttonCopy}
          showAdvanced={showAdvanced}
          onToggleAdvanced={() => setShowAdvanced((prev) => !prev)}
          language={language}
          matchFetcher={matchFetcher}
          hideFormOnMobile
        />

        {paymentAlert}

        {trials.length > 0 && (
          <TrialsFilterBar
            filters={filters}
            activeFilters={{
              country: countryFilter,
              decision: decisionFilter,
              phase: phaseFilter,
            }}
            onFilterChange={handleFilterChange}
            selectedCount={selectedTrialIds.size}
            filteredCount={filteredTrials.length}
            onCopySelected={handleCopySelected}
            onExportCsv={handleExportCsv}
            onExportPdf={handleExportPdf}
            isCopying={shareFetcher.state !== "idle"}
            t={t}
          />
        )}

        {trials.length > 0 && (
          <TrialsGroupedGrid
            key={`${countryFilter}|${decisionFilter}|${phaseFilter}|${filteredTrials.length}`}
            groupedTrials={groupedTrials}
            selectedTrialIds={selectedTrialIds}
            onToggleTrial={handleToggleTrial}
            onViewDetails={handleViewTrialDetails}
            onAssessTrial={handleAssessTrial}
            assessingTrialId={assessingTrialId}
            isJobRunning={isJobRunning}
            t={t}
          />
        )}
      </div>

      <ReportEmailDialog
        open={isEmailDialogOpen}
        onOpenChange={setIsEmailDialogOpen}
        endpoint={trialReportEmailEndpoint}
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

      <PurchaseCreditsDialog
        open={showPurchaseDialog}
        onOpenChange={setShowPurchaseDialog}
      />
    </>
  );
}

function generateTrialsCSV(
  trials: TrialMatch[],
  t: ReturnType<typeof useTrialsTranslations>,
): string {
  const csvFormulaPrefix = /^[=+@-]/;

  function sanitizeCsvValue(value: string) {
    const trimmedStart = value.trimStart();
    if (!trimmedStart) return value;
    return csvFormulaPrefix.test(trimmedStart) ? `'${value}` : value;
  }

  function csvEscape(value: unknown) {
    const normalized = sanitizeCsvValue(String(value ?? ""));
    const escaped = normalized.replaceAll('"', '""');
    return `"${escaped}"`;
  }

  const h = t.csvHeaders;
  const headers = [
    h.nctId,
    h.title,
    h.phase,
    h.location,
    h.decision,
    h.rationale,
    h.score,
  ];
  const rows = trials.map((trial) =>
    [
      trial.nctId,
      trial.title,
      trial.phase ?? "",
      trial.location ?? "",
      trial.decision ?? "",
      trial.rationale ?? "",
      trial.rankingScore ?? "",
    ].map(csvEscape),
  );

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

function TrialsHero({
  t,
  job,
  pageDescription,
  jobDescription,
  jobStatusLabel,
  jobMatchesDescription,
  jobTiming,
  updatedLabelTemplate,
  showJobProgress,
  jobProgress,
  progressMessage,
  matchingButtonDisabled,
  isJobRunning,
  isMatchSubmitting,
  buttonCopy,
  showAdvanced,
  onToggleAdvanced,
  language,
  matchFetcher,
  hideFormOnMobile,
}: {
  t: ReturnType<typeof useTrialsTranslations>;
  job: TrialMatchingJobSummary | null;
  pageDescription: string;
  jobDescription: string;
  jobStatusLabel: string;
  jobMatchesDescription: string;
  jobTiming: string | null;
  updatedLabelTemplate: string;
  showJobProgress: boolean;
  jobProgress: number | null;
  progressMessage: string | null;
  matchingButtonDisabled: boolean;
  isJobRunning: boolean;
  isMatchSubmitting: boolean;
  buttonCopy: ButtonCopy;
  showAdvanced: boolean;
  onToggleAdvanced: () => void;
  language: string;
  matchFetcher: ReturnType<typeof useFetcher>;
  hideFormOnMobile?: boolean;
}) {
  const [therapyFocusValue, setTherapyFocusValue] = useState<string>("auto");
  const [strictLocation, setStrictLocation] = useState<boolean>(false);
  const advancedT = t.matching.advancedSearch;
  return (
    <Card className="overflow-hidden border border-border/60 bg-muted/20 shadow-sm dark:bg-muted/10">
      <CardHeader className="pb-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-background px-3 py-1 font-semibold text-foreground text-xs shadow-sm ring-1 ring-border/60 dark:bg-background/40">
            <SparklesIcon className="h-4 w-4" />
            {t.matching.title}
          </div>
          <PageHeader
            size="lg"
            title={t.pageTitle}
            description={pageDescription}
            actions={
              <Badge variant="outline" className="text-xs capitalize">
                {jobStatusLabel}
              </Badge>
            }
            className="sm:flex-col lg:flex-row"
            titleClassName="text-2xl leading-none sm:text-3xl"
            descriptionClassName="max-w-3xl text-base text-muted-foreground leading-relaxed"
            actionsClassName="self-start lg:self-auto"
          />
          <p className="text-muted-foreground text-sm">{jobDescription}</p>
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[1fr_auto]">
        <div className="space-y-4 rounded-xl border border-border/60 bg-background p-5 shadow-sm dark:bg-background/40">
          <div className="text-muted-foreground text-sm">
            <p className="font-medium text-slate-900 dark:text-slate-100">
              {jobMatchesDescription}
            </p>
            {jobTiming && !showJobProgress ? (
              <p className="text-xs">
                {formatTemplate(updatedLabelTemplate, {
                  time: jobTiming,
                })}
              </p>
            ) : null}
            {showJobProgress && jobProgress !== null && (
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-muted-foreground text-xs">
                    {progressMessage ?? t.matching.progressLabel}
                  </p>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {jobProgress}%
                  </p>
                </div>
                <Progress
                  value={jobProgress}
                  className="h-2"
                  aria-label={t.matching.progressLabel}
                  aria-valuenow={jobProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
            )}
          </div>
        </div>

        <div
          className={cn(
            "space-y-4 rounded-xl border border-border/60 bg-background p-4 shadow-sm sm:p-5 lg:min-w-[400px] dark:bg-background/40",
            hideFormOnMobile && "hidden md:block",
          )}
        >
          <div className="flex flex-col gap-4">
            <matchFetcher.Form method="post" className="w-full space-y-4">
              <input
                type="hidden"
                name="_intent"
                value="start-trial-matching"
              />
              <input type="hidden" name="language" value={language} />

              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={onToggleAdvanced}
                  className="h-8 gap-1.5 px-3 font-medium text-indigo-700 text-xs hover:bg-indigo-50 hover:text-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
                >
                  <Settings2 className="size-3.5" />
                  {showAdvanced
                    ? advancedT.toggleSimple
                    : advancedT.toggleAdvanced}
                </Button>
              </div>

              {showAdvanced && (
                <div className="fade-in slide-in-from-top-2 animate-in space-y-4 rounded-lg border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                  <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-100">
                    <Settings2 className="size-4" />
                    <p className="font-semibold text-sm">{advancedT.title}</p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="overrideCondition"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <Activity className="size-3.5 text-muted-foreground" />
                        {advancedT.fields.conditionLabel}
                      </Label>
                      <Input
                        id="overrideCondition"
                        name="overrideCondition"
                        placeholder={advancedT.fields.conditionPlaceholder}
                        className="h-9 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="overrideLocation"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <MapPin className="size-3.5 text-muted-foreground" />
                        {advancedT.fields.locationLabel}
                      </Label>
                      <Input
                        id="overrideLocation"
                        name="overrideLocation"
                        placeholder={advancedT.fields.locationPlaceholder}
                        className="h-9 bg-white dark:bg-slate-950"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label
                        htmlFor="overrideBiomarkers"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <Dna className="size-3.5 text-muted-foreground" />
                        {advancedT.fields.biomarkersLabel}
                      </Label>
                      <Textarea
                        id="overrideBiomarkers"
                        name="overrideBiomarkers"
                        placeholder={advancedT.fields.biomarkersPlaceholder}
                        rows={2}
                        className="min-h-[60px] resize-none bg-white text-sm dark:bg-slate-950"
                      />
                      <p className="text-[10px] text-muted-foreground">
                        {advancedT.fields.commaSeparatedHint}
                      </p>
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label
                        htmlFor="overrideMutations"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <Dna className="size-3.5 text-muted-foreground" />
                        {advancedT.fields.mutationsLabel}
                      </Label>
                      <Textarea
                        id="overrideMutations"
                        name="overrideMutations"
                        placeholder={advancedT.fields.mutationsPlaceholder}
                        rows={2}
                        className="min-h-[60px] resize-none bg-white text-sm dark:bg-slate-950"
                      />
                      <p className="text-[10px] text-muted-foreground">
                        {advancedT.fields.commaSeparatedHint}
                      </p>
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label
                        htmlFor="overrideKeywords"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <Search className="size-3.5 text-muted-foreground" />
                        {advancedT.fields.keywordsLabel}
                      </Label>
                      <Textarea
                        id="overrideKeywords"
                        name="overrideKeywords"
                        placeholder={advancedT.fields.keywordsPlaceholder}
                        rows={2}
                        className="min-h-[60px] resize-none bg-white text-sm dark:bg-slate-950"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="therapyFocus" className="text-xs">
                        {advancedT.therapyFocus.label}
                      </Label>
                      <Select
                        value={therapyFocusValue}
                        onValueChange={setTherapyFocusValue}
                      >
                        <SelectTrigger
                          id="therapyFocus"
                          className="h-9 w-[180px] bg-white dark:bg-slate-950"
                        >
                          <SelectValue
                            placeholder={advancedT.therapyFocus.placeholder}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="auto">
                            {advancedT.therapyFocus.autoRecommended}
                          </SelectItem>
                          <SelectItem value="targeted">
                            {advancedT.therapyFocus.targeted}
                          </SelectItem>
                          <SelectItem value="immunotherapy">
                            {advancedT.therapyFocus.immunotherapy}
                          </SelectItem>
                          <SelectItem value="cell">
                            {advancedT.therapyFocus.cell}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <input
                        type="hidden"
                        name="therapyFocus"
                        value={therapyFocusValue}
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-6">
                      <Checkbox
                        id="strictLocation"
                        checked={strictLocation}
                        onCheckedChange={(value) =>
                          setStrictLocation(Boolean(value))
                        }
                        aria-label={advancedT.strictLocation.ariaLabel}
                      />
                      <input
                        type="hidden"
                        name="strictLocation"
                        value={strictLocation ? "on" : ""}
                      />
                      <Label
                        htmlFor="strictLocation"
                        className="cursor-pointer font-medium text-sm"
                      >
                        {advancedT.strictLocation.label}
                      </Label>
                    </div>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                disabled={matchingButtonDisabled}
                aria-busy={isMatchSubmitting}
                className="h-10 w-full shadow-sm sm:h-9"
              >
                {isJobRunning
                  ? buttonCopy.running
                  : job
                    ? buttonCopy.rerun
                    : buttonCopy.start}
              </Button>
            </matchFetcher.Form>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function TrialsFilterBar({
  filters,
  activeFilters,
  onFilterChange,
  selectedCount,
  filteredCount,
  onCopySelected,
  onExportCsv,
  onExportPdf,
  isCopying,
  t,
}: {
  filters: TrialFilters;
  activeFilters: { country: string; decision: string; phase: string };
  onFilterChange: (
    update: Partial<{
      country: string;
      decision: string;
      phase: string;
    }>,
  ) => void;
  selectedCount: number;
  filteredCount: number;
  onCopySelected: () => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
  isCopying: boolean;
  t: ReturnType<typeof useTrialsTranslations>;
}) {
  const allLabel = t.filterBar.all;
  const exportLabel = t.filterBar.exportSelected.replace(
    "{count}",
    String(selectedCount),
  );
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border/60 bg-muted/20 p-4 sm:flex-row sm:items-center">
      {/* Trial count indicator */}
      <p className="font-medium text-sm">
        {t.filterBar.showingTemplate.replace("{count}", String(filteredCount))}
      </p>

      <Separator orientation="vertical" className="hidden h-6 sm:block" />

      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
        {/* Country Select - Full width on mobile, auto on desktop */}
        <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1 sm:flex-row sm:items-center sm:gap-2">
          <Label className="font-medium text-muted-foreground text-sm">
            {t.filterBar.country}
          </Label>
          <Select
            value={activeFilters.country}
            onValueChange={(v) => onFilterChange({ country: v })}
          >
            <SelectTrigger className="w-full sm:w-[160px]">
              <SelectValue placeholder={allLabel} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{allLabel}</SelectItem>
              {filters.countries.map((country) => (
                <SelectItem key={country} value={country}>
                  {country}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Decision Select - Half width on mobile */}
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
          <Label className="font-medium text-muted-foreground text-sm">
            {t.filterBar.decision}
          </Label>
          <Select
            value={activeFilters.decision}
            onValueChange={(v) => onFilterChange({ decision: v })}
          >
            <SelectTrigger className="w-full sm:w-[140px]">
              <SelectValue placeholder={allLabel} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{allLabel}</SelectItem>
              {filters.decisions.map((decision) => (
                <SelectItem key={decision} value={decision}>
                  {decision}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Phase Select - Half width on mobile */}
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
          <Label className="font-medium text-muted-foreground text-sm">
            {t.filterBar.phase}
          </Label>
          <Select
            value={activeFilters.phase}
            onValueChange={(v) => onFilterChange({ phase: v })}
          >
            <SelectTrigger className="w-full sm:w-[130px]">
              <SelectValue placeholder={allLabel} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{allLabel}</SelectItem>
              {filters.phases.map((phase) => (
                <SelectItem key={phase} value={phase}>
                  {formatTrialPhaseLabel(phase, t.filters.card.phasePrefix)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex-1" />

      <div className="flex w-full items-center gap-2 sm:w-auto">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={selectedCount === 0}
              className="flex-1 gap-2 sm:flex-none"
              aria-label={exportLabel}
            >
              <DownloadIcon className="size-4" aria-hidden />
              <span className="sm:hidden lg:inline">{exportLabel}</span>
              <ChevronDownIcon className="size-4" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[12rem]">
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                onExportCsv();
              }}
            >
              <DownloadIcon className="size-4" aria-hidden />
              {t.filterBar.exportCsv}
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                onExportPdf();
              }}
            >
              <FileTextIcon className="size-4" aria-hidden />
              {t.filterBar.exportPdf}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Copy Selected Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={onCopySelected}
          disabled={selectedCount === 0 || isCopying}
          className="flex-1 gap-2 sm:flex-none"
        >
          <ClipboardIcon className="size-4" aria-hidden />
          {isCopying
            ? t.share.actions.preparing
            : t.filterBar.copySelected.replace(
                "{count}",
                String(selectedCount),
              )}
        </Button>
      </div>
    </div>
  );
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

function TrialCard({
  trial,
  isSelected,
  onToggle,
  onViewDetails,
  onAssess,
  isAssessing,
  isJobRunning,
  t,
}: {
  trial: TrialMatch;
  isSelected: boolean;
  onToggle: () => void;
  onViewDetails: () => void;
  onAssess: () => void;
  isAssessing: boolean;
  isJobRunning: boolean;
  t: ReturnType<typeof useTrialsTranslations>;
}) {
  const needsAssessment = trial.needsAssessment;
  const normalizedPhase = trial.phase ? normalizeTrialPhase(trial.phase) : null;
  const phaseLabel = normalizedPhase
    ? formatTrialPhaseLabel(normalizedPhase, t.filters.card.phasePrefix)
    : null;

  return (
    <Card
      className={cn(
        "group relative flex flex-col overflow-hidden transition hover:border-primary/50 hover:shadow-md",
        isSelected && "border-primary ring-1 ring-primary/20",
      )}
    >
      <div className="absolute top-3 left-3 z-20">
        <Checkbox
          checked={isSelected}
          onCheckedChange={() => onToggle()}
          aria-label={formatTemplate(t.card.selectAria, {
            title: trial.title,
          })}
          className="border-muted-foreground/40 bg-white transition-colors data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:bg-slate-950"
        />
      </div>

      <button
        onClick={onViewDetails}
        type="button"
        className="flex flex-1 cursor-pointer flex-col bg-transparent text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <CardHeader className="space-y-2 pt-4 pb-3 pl-12">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 pb-1">
              <Badge
                variant="secondary"
                className="h-5 px-1.5 font-medium text-[10px]"
              >
                {trial.decision}
              </Badge>
              <Badge
                variant="outline"
                className="h-5 gap-1 border-indigo-200 bg-indigo-50 px-1.5 font-medium text-[10px] text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300"
              >
                <SparklesIcon className="size-2.5" />
                {Math.round(trial.rankingScore)}%
              </Badge>
              {isJobRunning && needsAssessment && (
                <Badge variant="outline" className="h-5 gap-1 text-[10px]">
                  <Loader2Icon
                    className="size-2.5 animate-spin motion-reduce:animate-none"
                    aria-hidden
                  />
                  {t.matching.progressLabel}
                </Badge>
              )}
            </div>
            <CardTitle className="line-clamp-2 font-semibold text-base text-foreground leading-tight tracking-tight transition-colors group-hover:text-primary">
              {trial.title}
            </CardTitle>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-xs">
              <span className="font-medium font-mono text-slate-500 dark:text-slate-400">
                {trial.nctId}
              </span>
              {phaseLabel && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <span>{phaseLabel}</span>
                </>
              )}
              {trial.location && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3" />
                    {extractCountryFromLocation(trial.location) ||
                      trial.location}
                  </span>
                </>
              )}
            </div>
          </div>
        </CardHeader>

        <Separator className="opacity-50" />

        <CardContent className="flex flex-1 flex-col gap-4 p-4">
          {trial.rationale && (
            <div className="rounded-md bg-muted/50 p-3 text-muted-foreground text-sm leading-relaxed">
              <div className="mb-1 flex items-center gap-1.5 font-medium text-foreground text-xs">
                <ClipboardIcon className="size-3.5 opacity-70" />
                {t.card.analysis}
              </div>
              <Markdown className="[&>*]:overflow-wrap-anywhere">
                {trial.rationale}
              </Markdown>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {trial.matchedCriteria.length > 0 && (
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 font-semibold text-emerald-600 text-xs dark:text-emerald-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {t.card.matchedCriteria}
                </p>
                <ul className="space-y-1.5">
                  {trial.matchedCriteria.slice(0, 4).map((criterion) => (
                    <li
                      key={criterion}
                      className="flex items-start gap-2 text-muted-foreground text-xs"
                    >
                      <Check className="mt-0.5 size-3 shrink-0 text-emerald-500" />
                      <span className="line-clamp-2">{criterion}</span>
                    </li>
                  ))}
                  {trial.matchedCriteria.length > 4 && (
                    <li className="pl-5 font-medium text-muted-foreground text-xs">
                      {t.card.moreTemplate.replace(
                        "{count}",
                        String(trial.matchedCriteria.length - 4),
                      )}
                    </li>
                  )}
                </ul>
              </div>
            )}

            {trial.missingInformation.length > 0 && (
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 font-semibold text-amber-600 text-xs dark:text-amber-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  {t.card.missingInfo}
                </p>
                <ul className="space-y-1.5">
                  {trial.missingInformation.slice(0, 3).map((info) => (
                    <li
                      key={info}
                      className="flex items-start gap-2 text-muted-foreground text-xs"
                    >
                      <AlertCircleIcon className="mt-0.5 size-3 shrink-0 text-amber-500" />
                      <span className="line-clamp-2">{info}</span>
                    </li>
                  ))}
                  {trial.missingInformation.length > 3 && (
                    <li className="pl-5 font-medium text-muted-foreground text-xs">
                      {t.card.moreTemplate.replace(
                        "{count}",
                        String(trial.missingInformation.length - 3),
                      )}
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </CardContent>
      </button>

      {needsAssessment && (
        <div className="mt-auto border-t bg-muted/20 p-3">
          <Button
            variant="default"
            size="sm"
            disabled={isAssessing}
            onClick={(e) => {
              e.stopPropagation();
              onAssess();
            }}
            className="w-full gap-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            {isAssessing ? (
              <Loader2Icon
                className="size-3.5 animate-spin motion-reduce:animate-none"
                aria-hidden
              />
            ) : (
              <SparklesIcon className="size-3.5" aria-hidden />
            )}
            {isAssessing ? t.card.assessing : t.card.assessNow}
          </Button>
        </div>
      )}
    </Card>
  );
}

function TrialCardsGrid({
  trials,
  selectedTrialIds,
  onToggleTrial,
  onViewDetails,
  onAssessTrial,
  assessingTrialId,
  isJobRunning,
  t,
}: {
  trials: TrialMatch[];
  selectedTrialIds: Set<string>;
  onToggleTrial: (id: string) => void;
  onViewDetails: (trial: TrialMatch) => void;
  onAssessTrial: (trial: TrialMatch) => void;
  assessingTrialId: string | null;
  isJobRunning: boolean;
  t: ReturnType<typeof useTrialsTranslations>;
}) {
  if (trials.length === 0) {
    return (
      <div className="rounded-lg border border-border/60 border-dashed p-8 text-center text-muted-foreground">
        {t.filters.empty}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {trials.map((trial) => (
        <TrialCard
          key={trial.id}
          trial={trial}
          isSelected={selectedTrialIds.has(trial.id)}
          onToggle={() => onToggleTrial(trial.id)}
          onViewDetails={() => onViewDetails(trial)}
          onAssess={() => onAssessTrial(trial)}
          isAssessing={assessingTrialId === trial.id}
          isJobRunning={isJobRunning}
          t={t}
        />
      ))}
    </div>
  );
}

function TrialsGroupedGrid({
  groupedTrials,
  selectedTrialIds,
  onToggleTrial,
  onViewDetails,
  onAssessTrial,
  assessingTrialId,
  isJobRunning,
  t,
}: {
  groupedTrials: Record<
    "targeted" | "immunotherapy" | "cell" | "other",
    TrialMatch[]
  >;
  selectedTrialIds: Set<string>;
  onToggleTrial: (id: string) => void;
  onViewDetails: (trial: TrialMatch) => void;
  onAssessTrial: (trial: TrialMatch) => void;
  assessingTrialId: string | null;
  isJobRunning: boolean;
  t: ReturnType<typeof useTrialsTranslations>;
}) {
  type TrialGroupKey = keyof typeof groupedTrials;
  const initialVisiblePerGroup = 6;
  const revealStep = 6;

  const [visibleCounts, setVisibleCounts] = useState<
    Record<TrialGroupKey, number>
  >({
    targeted: initialVisiblePerGroup,
    immunotherapy: initialVisiblePerGroup,
    cell: initialVisiblePerGroup,
    other: initialVisiblePerGroup,
  });

  const groups = [
    {
      key: "targeted",
      label: t.grouping.targeted,
    },
    {
      key: "immunotherapy",
      label: t.grouping.immunotherapy,
    },
    { key: "cell", label: t.grouping.cell },
    { key: "other", label: t.grouping.other },
  ] as const;

  const hasTrials = groups.some(
    (group) => groupedTrials[group.key]?.length > 0,
  );
  if (!hasTrials) {
    return (
      <TrialCardsGrid
        trials={[]}
        selectedTrialIds={selectedTrialIds}
        onToggleTrial={onToggleTrial}
        onViewDetails={onViewDetails}
        onAssessTrial={onAssessTrial}
        assessingTrialId={assessingTrialId}
        isJobRunning={isJobRunning}
        t={t}
      />
    );
  }

  return (
    <div className="space-y-8">
      {groups.map((group) => {
        const bucket = groupedTrials[group.key];
        if (!bucket || bucket.length === 0) return null;

        const configuredVisible =
          visibleCounts[group.key] ?? initialVisiblePerGroup;
        const visibleCount = Math.max(
          0,
          Math.min(bucket.length, configuredVisible),
        );
        const remainingCount = bucket.length - visibleCount;
        const visibleTrials =
          remainingCount > 0 ? bucket.slice(0, visibleCount) : bucket;

        return (
          <section key={group.key} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-lg">{group.label}</h3>
              <Badge variant="outline" className="text-xs">
                {formatTemplate(t.grouping.trialCount, {
                  count: String(bucket.length),
                }).replace("{s}", bucket.length === 1 ? "" : "s")}
              </Badge>
            </div>
            <TrialCardsGrid
              trials={visibleTrials}
              selectedTrialIds={selectedTrialIds}
              onToggleTrial={onToggleTrial}
              onViewDetails={onViewDetails}
              onAssessTrial={onAssessTrial}
              assessingTrialId={assessingTrialId}
              isJobRunning={isJobRunning}
              t={t}
            />
            {remainingCount > 0 ? (
              <div className="flex justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setVisibleCounts((prev) => ({
                      ...prev,
                      [group.key]: Math.min(
                        bucket.length,
                        (prev[group.key] ?? initialVisiblePerGroup) +
                          revealStep,
                      ),
                    }));
                  }}
                >
                  {t.card.moreTemplate.replace(
                    "{count}",
                    String(remainingCount),
                  )}
                </Button>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

/**
 * Buckets trials by therapy focus for a clearer patient view.
 */
function deriveTherapyCategory(
  trial: TrialMatch,
): "targeted" | "immunotherapy" | "cell" | "other" {
  const text = (
    [
      trial.title,
      trial.decision,
      trial.rationale,
      ...trial.matchedCriteria,
    ].join(" ") || ""
  ).toLowerCase();

  if (text.match(/cell therapy|car[-\s]?t|t[-\s]?cell|til\b/)) {
    return "cell";
  }
  if (text.match(/immuno|checkpoint|pd-?l1|ctla-?4|tmb|msi/)) {
    return "immunotherapy";
  }
  if (text.match(/targeted|mutation|variant|her2|egfr|alk|braf|ros1|ret/)) {
    return "targeted";
  }

  return "other";
}

function areSetsEqual<T>(a: Set<T>, b: Set<T>) {
  if (a.size !== b.size) return false;
  for (const value of a) {
    if (!b.has(value)) {
      return false;
    }
  }
  return true;
}

function parseList(value: FormDataEntryValue | null): string[] {
  if (!value || typeof value !== "string") return [];
  return value
    .split(/[\n,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function stringOrNull(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function formatTemplate(
  template: string | undefined,
  replacements: Record<string, string>,
): string {
  if (!template) {
    return "";
  }
  return Object.entries(replacements).reduce((acc, [key, value]) => {
    const pattern = new RegExp(`\\{${key}\\}`, "g");
    return acc.replace(pattern, value);
  }, template);
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
