import { formatDistance, parseISO } from "date-fns";
import {
  Activity,
  AlertCircleIcon,
  BeakerIcon,
  ClipboardIcon,
  CompassIcon,
  Dna,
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
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { PurchaseCreditsDialog } from "~/components/billing";

import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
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
import { Checkbox } from "~/components/ui/checkbox";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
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
import {
  CREDITS_PER_ANALYSIS,
  getRunsFromCredits,
} from "~/lib/constants/credits";
import { isPatientRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  buildTrialShareSummary,
  getPatientTrialMatchById,
  getPatientTrialMatches,
  type TrialMatch,
} from "~/lib/services/clinical-trials.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import {
  clampTrialAssessmentLimit,
  MAX_TRIAL_ASSESSMENT_LIMIT,
} from "~/lib/services/trial-matching/constants";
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
};

type PaymentGateErrorResponse = {
  success: false;
  error: "payment_required";
  creditBalance: number;
  freeTrialRemaining: number;
  intent?: string;
};

const TRIALS_ROUTE = "/dashboard/trials" as const;
const ASSESSMENT_LIMIT_OPTIONS = [1, 2, 3, 5, 8, 10, 15, 20, 25] as const;
const ASSESSMENT_SPEED_HINTS = [
  { max: 2, key: "fastest" },
  { max: 5, key: "balanced" },
  { max: 10, key: "deeper" },
  { max: Number.POSITIVE_INFINITY, key: "thorough" },
] as const;
type AssessmentHintKey = (typeof ASSESSMENT_SPEED_HINTS)[number]["key"];
type AssessmentCopy = ReturnType<
  typeof useTrialsTranslations
>["matching"]["assessment"];
type ButtonCopy = ReturnType<
  typeof useTrialsTranslations
>["matching"]["buttons"];

export const meta: MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).dashboard.trials.pageTitle },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.trials.breadcrumb"),
    to: TRIALS_ROUTE,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const allTrials = await getPatientTrialMatches(user.id);

  // HARD FILTER: Only show recruiting trials
  const trials = allTrials.filter((trial) => trial.isRecruiting);

  // Extract countries from locations
  const countries = Array.from(
    new Set(
      trials
        .map((trial) => extractCountry(trial.location))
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
        .map((trial) => normalizePhase(trial.phase))
        .filter((value): value is string => Boolean(value)),
    ),
  ).sort(phaseComparator);

  const job = await getLatestTrialMatchingJob(user.id);

  return data<LoaderData>({
    trials,
    filters: { countries, decisions, phases },
    job,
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
  const { user } = await requireUser(request.headers);

  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }

  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const actionsT = getMergedDictionary(uiLanguage).dashboard.trials.actions;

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
        trials,
        selectedIds,
      });
      return data({ summary });
    } catch (error) {
      console.error("Trial summary generation error", error);
      const selectionMismatch =
        error instanceof Error &&
        /At least one trial must be selected/.test(error.message);
      const message = selectionMismatch
        ? actionsT.shareSummaryMismatch
        : actionsT.shareSummaryBuildError;
      return data(
        { error: message },
        { status: selectionMismatch ? 400 : 500 },
      );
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

    const assessmentLimitRaw = Number(formData.get("assessmentLimit"));
    const assessmentLimit = Number.isFinite(assessmentLimitRaw)
      ? assessmentLimitRaw
      : undefined;
    const overrideCondition = stringOrNull(formData.get("overrideCondition"));
    const overrideBiomarkers = parseList(formData.get("overrideBiomarkers"));
    const overrideMutations = parseList(formData.get("overrideMutations"));
    const overrideKeywords = parseList(formData.get("overrideKeywords"));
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
            location: overrideLocation ?? undefined,
            therapyFocus,
          }
        : undefined;

    try {
      const { jobId } = await triggerTrialMatchingJob(env, {
        patientId: user.id,
        requestedBy: user.id,
        userRole: user.role,
        assessmentLimit,
        language,
        searchOverrides,
        strictLocation,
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
  const { trials, filters, job } = loaderData;
  const t = useTrialsTranslations();
  const { language } = useI18n();
  const matchingCopy = t.matching;
  const statusLabels = matchingCopy.statusLabels;
  const descriptionCopy = matchingCopy.descriptions;
  const matchesCopy = matchingCopy.matches;
  const assessmentCopy = matchingCopy.assessment;
  const assessmentHints: Record<AssessmentHintKey, string> =
    matchingCopy.assessment.hints;
  const buttonCopy = matchingCopy.buttons;
  const updatedLabelTemplate = matchingCopy.updatedLabel;

  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [decisionFilter, setDecisionFilter] = useState<string>("all");
  const [phaseFilter, setPhaseFilter] = useState<string>("all");
  const [assessmentLimit, setAssessmentLimit] = useState<number>(() =>
    clampTrialAssessmentLimit(job?.assessmentLimit),
  );
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedTrialIds, setSelectedTrialIds] = useState<Set<string>>(() => {
    const top = trials.at(0);
    return new Set(top ? [top.id] : []);
  });
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);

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
  const isMatchSubmitting = matchFetcher.state !== "idle";
  const wasMatchSubmitting = useRef(false);
  const [assessingTrialId, setAssessingTrialId] = useState<string | null>(null);
  const wasAssessing = useRef(false);

  const filteredTrials = useMemo(() => {
    return trials
      .filter((trial) => {
        // Country filter
        const trialCountry = extractCountry(trial.location);
        const countryMatches =
          countryFilter === "all" ||
          trialCountry?.toLowerCase() === countryFilter.toLowerCase();

        // Decision filter
        const decisionMatches =
          decisionFilter === "all" ||
          trial.decision?.toLowerCase() === decisionFilter.toLowerCase();

        // Phase filter
        const trialPhase = normalizePhase(trial.phase);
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
      action: TRIALS_ROUTE,
    });
  }, [selectedTrialIds, shareFetcher, t]);

  const handleAssessmentLimitChange = useCallback((value: string) => {
    const parsed = Number(value);
    if (Number.isNaN(parsed)) {
      return;
    }
    setAssessmentLimit(clampTrialAssessmentLimit(parsed));
  }, []);

  const handleViewTrialDetails = useCallback(
    (trial: TrialMatch) => {
      navigate(`/dashboard/trials/${trial.nctId}`);
    },
    [navigate],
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
        action: TRIALS_ROUTE,
      });
    },
    [assessFetcher, language],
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
    if (job?.status === "queued" || job?.status === "processing") {
      const interval = setInterval(() => {
        revalidator.revalidate();
      }, 5000);
      return () => clearInterval(interval);
    }
    return undefined;
  }, [job?.status, revalidator]);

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

  const isJobRunning = job?.status === "queued" || job?.status === "processing";
  const showJobProgress =
    job?.status === "queued" ||
    job?.status === "processing" ||
    job?.status === "pending";
  const jobProgress =
    showJobProgress && job ? getTrialJobProgress(job.status) : null;
  const jobStatusLabel = job ? statusLabels[job.status] : statusLabels.idle;
  const jobTimingSource =
    job?.completedAt ?? job?.updatedAt ?? job?.createdAt ?? null;
  const jobTiming = jobTimingSource ? formatRelative(jobTimingSource) : null;
  const relativeTime = jobTiming ?? descriptionCopy.recently;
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
  const assessmentDescription = formatTemplate(
    assessmentCopy.descriptionTemplate,
    {
      limit: String(assessmentLimit),
      max: String(MAX_TRIAL_ASSESSMENT_LIMIT),
      hint: getAssessmentHint(assessmentLimit, assessmentHints),
    },
  );

  if (trials.length === 0) {
    return (
      <>
        <div className="flex flex-col gap-8">
          <TrialsHero
            t={t}
            job={job}
            jobDescription={jobDescription}
            jobStatusLabel={jobStatusLabel}
            jobMatchesDescription={jobMatchesDescription}
            jobTiming={jobTiming}
            updatedLabelTemplate={updatedLabelTemplate}
            showJobProgress={showJobProgress}
            jobProgress={jobProgress}
            assessmentCopy={assessmentCopy}
            assessmentDescription={assessmentDescription}
            assessmentLimit={assessmentLimit}
            handleAssessmentLimitChange={handleAssessmentLimitChange}
            matchingButtonDisabled={matchingButtonDisabled}
            isJobRunning={isJobRunning}
            isMatchSubmitting={isMatchSubmitting}
            buttonCopy={buttonCopy}
            showAdvanced={showAdvanced}
            onToggleAdvanced={() => setShowAdvanced((prev) => !prev)}
            language={language}
            ASSESSMENT_LIMIT_OPTIONS={ASSESSMENT_LIMIT_OPTIONS}
            matchFetcher={matchFetcher}
          />
          {paymentAlert}
          <WorkspaceActionCard
            title={t.empty.title}
            description={t.empty.description}
            icon={<BeakerIcon className="size-5" aria-hidden />}
            cta={{
              label: t.empty.ctaLabel,
              to: "/dashboard/documents",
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
      <div className="flex flex-col gap-8">
        <TrialsHero
          t={t}
          job={job}
          jobDescription={jobDescription}
          jobStatusLabel={jobStatusLabel}
          jobMatchesDescription={jobMatchesDescription}
          jobTiming={jobTiming}
          updatedLabelTemplate={updatedLabelTemplate}
          showJobProgress={showJobProgress}
          jobProgress={jobProgress}
          assessmentCopy={assessmentCopy}
          assessmentDescription={assessmentDescription}
          assessmentLimit={assessmentLimit}
          handleAssessmentLimitChange={handleAssessmentLimitChange}
          matchingButtonDisabled={matchingButtonDisabled}
          isJobRunning={isJobRunning}
          isMatchSubmitting={isMatchSubmitting}
          buttonCopy={buttonCopy}
          showAdvanced={showAdvanced}
          onToggleAdvanced={() => setShowAdvanced((prev) => !prev)}
          language={language}
          ASSESSMENT_LIMIT_OPTIONS={ASSESSMENT_LIMIT_OPTIONS}
          matchFetcher={matchFetcher}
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
            isCopying={shareFetcher.state !== "idle"}
            t={t}
          />
        )}

        {trials.length > 0 && (
          <TrialsGroupedGrid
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

      <PurchaseCreditsDialog
        open={showPurchaseDialog}
        onOpenChange={setShowPurchaseDialog}
      />
    </>
  );
}

function TrialsHero({
  t,
  job,
  jobDescription,
  jobStatusLabel,
  jobMatchesDescription,
  jobTiming,
  updatedLabelTemplate,
  showJobProgress,
  jobProgress,
  assessmentCopy,
  assessmentDescription,
  assessmentLimit,
  handleAssessmentLimitChange,
  matchingButtonDisabled,
  isJobRunning,
  isMatchSubmitting,
  buttonCopy,
  showAdvanced,
  onToggleAdvanced,
  language,
  ASSESSMENT_LIMIT_OPTIONS,
  matchFetcher,
}: {
  t: ReturnType<typeof useTrialsTranslations>;
  job: TrialMatchingJobSummary | null;
  jobDescription: string;
  jobStatusLabel: string;
  jobMatchesDescription: string;
  jobTiming: string | null;
  updatedLabelTemplate: string;
  showJobProgress: boolean;
  jobProgress: number | null;
  assessmentCopy: AssessmentCopy;
  assessmentDescription: string;
  assessmentLimit: number;
  handleAssessmentLimitChange: (value: string) => void;
  matchingButtonDisabled: boolean;
  isJobRunning: boolean;
  isMatchSubmitting: boolean;
  buttonCopy: ButtonCopy;
  showAdvanced: boolean;
  onToggleAdvanced: () => void;
  language: string;
  ASSESSMENT_LIMIT_OPTIONS: readonly number[];
  matchFetcher: ReturnType<typeof useFetcher>;
}) {
  const [therapyFocusValue, setTherapyFocusValue] = useState<string>("");
  const [strictLocation, setStrictLocation] = useState<boolean>(false);
  return (
    <Card className="overflow-hidden border-slate-200 bg-gradient-to-br from-indigo-50 via-white to-sky-50 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 font-semibold text-indigo-800 text-xs shadow-sm ring-1 ring-indigo-100 dark:bg-slate-800/70 dark:text-indigo-100 dark:ring-slate-700">
              <SparklesIcon className="h-4 w-4" />
              {t.matching.title}
            </div>
            <CardTitle className="text-2xl sm:text-3xl">
              {t.pageTitle}
            </CardTitle>
            <CardDescription className="max-w-3xl text-base text-slate-800 leading-relaxed dark:text-slate-200">
              {jobDescription}
            </CardDescription>
          </div>
          <Badge variant="outline" className="self-start text-xs capitalize">
            {jobStatusLabel}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[1fr_auto]">
        <div className="space-y-4 rounded-xl border border-white/60 bg-white/70 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-muted-foreground text-sm">
            <p className="font-medium text-slate-900 dark:text-slate-100">
              {jobMatchesDescription}
            </p>
            {jobTiming ? (
              <p className="text-xs">
                {formatTemplate(updatedLabelTemplate, {
                  time: jobTiming,
                })}
              </p>
            ) : null}
            {showJobProgress && jobProgress !== null && (
              <div className="mt-3 space-y-1">
                <p className="font-semibold text-xs uppercase tracking-wide">
                  {t.matching.progressLabel}
                </p>
                <Progress
                  value={jobProgress}
                  className="h-2"
                  aria-label={t.matching.progressLabel}
                  aria-valuenow={jobProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
                <p className="text-right text-muted-foreground text-xs">
                  {jobProgress}%
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-white/60 bg-white/90 p-5 shadow-sm backdrop-blur lg:min-w-[400px] dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex flex-col gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="assessment-limit"
                  className="font-semibold text-foreground text-sm"
                >
                  {assessmentCopy.label}
                </label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onToggleAdvanced}
                  className="h-6 gap-1 px-2 text-xs hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-800"
                >
                  <Settings2 className="size-3.5" />
                  {showAdvanced ? "Simple" : "Advanced"}
                </Button>
              </div>
              <div className="flex gap-2">
                <Select
                  value={String(assessmentLimit)}
                  onValueChange={handleAssessmentLimitChange}
                  disabled={matchingButtonDisabled}
                >
                  <SelectTrigger
                    id="assessment-limit"
                    className="w-full"
                    aria-label={assessmentCopy.selectAria}
                  >
                    <SelectValue placeholder={assessmentCopy.placeholder} />
                  </SelectTrigger>
                  <SelectContent>
                    {ASSESSMENT_LIMIT_OPTIONS.map((option) => (
                      <SelectItem key={option} value={String(option)}>
                        {formatTemplate(assessmentCopy.optionTemplate, {
                          count: String(option),
                        })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-muted-foreground text-xs">
                {assessmentDescription}
              </p>
            </div>

            <matchFetcher.Form method="post" className="w-full space-y-4">
              <input
                type="hidden"
                name="_intent"
                value="start-trial-matching"
              />
              <input
                type="hidden"
                name="assessmentLimit"
                value={assessmentLimit}
              />
              <input type="hidden" name="language" value={language} />

              {showAdvanced && (
                <div className="fade-in slide-in-from-top-2 animate-in space-y-4 rounded-lg border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                  <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-100">
                    <Settings2 className="size-4" />
                    <p className="font-semibold text-sm">Advanced Search</p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="overrideCondition"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <Activity className="size-3.5 text-muted-foreground" />
                        Condition
                      </Label>
                      <Input
                        id="overrideCondition"
                        name="overrideCondition"
                        placeholder="e.g. Metastatic melanoma"
                        className="h-8 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="overrideLocation"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <MapPin className="size-3.5 text-muted-foreground" />
                        Location
                      </Label>
                      <Input
                        id="overrideLocation"
                        name="overrideLocation"
                        placeholder="City/State/Country"
                        className="h-8 bg-white dark:bg-slate-950"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label
                        htmlFor="overrideBiomarkers"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <Dna className="size-3.5 text-muted-foreground" />
                        Biomarkers
                      </Label>
                      <Textarea
                        id="overrideBiomarkers"
                        name="overrideBiomarkers"
                        placeholder="e.g. PD-L1 positive, TMB-high, MSI-H"
                        rows={2}
                        className="min-h-[60px] resize-none bg-white text-sm dark:bg-slate-950"
                      />
                      <p className="text-[10px] text-muted-foreground">
                        Comma-separated values
                      </p>
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label
                        htmlFor="overrideMutations"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <Dna className="size-3.5 text-muted-foreground" />
                        Mutations
                      </Label>
                      <Textarea
                        id="overrideMutations"
                        name="overrideMutations"
                        placeholder="e.g. KRAS G12C, BRAF V600E"
                        rows={2}
                        className="min-h-[60px] resize-none bg-white text-sm dark:bg-slate-950"
                      />
                      <p className="text-[10px] text-muted-foreground">
                        Comma-separated values
                      </p>
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label
                        htmlFor="overrideKeywords"
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <Search className="size-3.5 text-muted-foreground" />
                        Keywords
                      </Label>
                      <Textarea
                        id="overrideKeywords"
                        name="overrideKeywords"
                        placeholder="Additional terms, synonyms, staging info..."
                        rows={2}
                        className="min-h-[60px] resize-none bg-white text-sm dark:bg-slate-950"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="therapyFocus" className="text-xs">
                        Therapy Focus
                      </Label>
                      <Select
                        value={therapyFocusValue}
                        onValueChange={setTherapyFocusValue}
                      >
                        <SelectTrigger
                          id="therapyFocus"
                          className="h-8 w-[180px] bg-white dark:bg-slate-950"
                        >
                          <SelectValue placeholder="Auto" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Auto (Recommended)</SelectItem>
                          <SelectItem value="targeted">
                            Targeted Therapy
                          </SelectItem>
                          <SelectItem value="immunotherapy">
                            Immunotherapy
                          </SelectItem>
                          <SelectItem value="cell">Cell Therapy</SelectItem>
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
                        aria-label="Strict location"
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
                        Strict location matching
                      </Label>
                    </div>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                disabled={matchingButtonDisabled}
                aria-busy={isMatchSubmitting}
                className="w-full"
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
  isCopying: boolean;
  t: ReturnType<typeof useTrialsTranslations>;
}) {
  const allLabel = t.filterBar.all;
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border/60 bg-muted/20 p-4 sm:flex-row sm:items-center">
      {/* Trial count indicator */}
      <p className="font-medium text-sm">
        {t.filterBar.showingTemplate.replace("{count}", String(filteredCount))}
      </p>

      <Separator orientation="vertical" className="hidden h-6 sm:block" />

      <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center">
        {/* Country Select - Most important filter */}
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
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

        {/* Decision Select */}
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

        {/* Phase Select */}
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
                  {formatPhaseLabel(phase, t.filters.card.phasePrefix)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex-1" />

      {/* Copy Selected Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={onCopySelected}
        disabled={selectedCount === 0 || isCopying}
        className="w-full gap-2 sm:w-auto"
      >
        <ClipboardIcon className="size-4" aria-hidden />
        {isCopying
          ? t.share.actions.preparing
          : t.filterBar.copySelected.replace("{count}", String(selectedCount))}
      </Button>
    </div>
  );
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

function getTrialJobProgress(
  status: TrialMatchingJobSummary["status"],
): number {
  switch (status) {
    case "pending":
      return 5;
    case "queued":
      return 15;
    case "processing":
      return 65;
    case "completed":
      return 100;
    default:
      return 0;
  }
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
  const normalizedPhase = trial.phase ? normalizePhase(trial.phase) : null;
  const phaseLabel = normalizedPhase
    ? formatPhaseLabel(normalizedPhase, t.filters.card.phasePrefix)
    : null;

  return (
    <Card
      className={cn(
        "cursor-pointer transition hover:border-primary/40 hover:shadow-md",
        isSelected && "border-primary ring-1 ring-primary/20",
      )}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start gap-3">
          {/* biome-ignore lint/a11y/noStaticElementInteractions: hit area extender */}
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: hit area extender */}
          <div
            className="-ml-2 -mt-2 p-3"
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
          >
            {" "}
            <Checkbox
              checked={isSelected}
              onCheckedChange={onToggle}
              aria-label={formatTemplate(t.card.selectAria, {
                title: trial.title,
              })}
            />
          </div>
          <button
            type="button"
            className="flex-1 text-left"
            onClick={onViewDetails}
          >
            <CardTitle className="line-clamp-2 text-base leading-tight">
              {trial.title}
            </CardTitle>
            <p className="mt-1 text-muted-foreground text-sm">
              {t.card.nctPrefix} {trial.nctId}
              {phaseLabel ? ` · ${phaseLabel}` : ""}
            </p>
          </button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-0">
        <button
          type="button"
          className="w-full overflow-hidden text-left"
          onClick={onViewDetails}
        >
          {/* Badges row: Decision, Score, Status */}
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="capitalize">
              {trial.decision}
            </Badge>
            <Badge variant="outline">
              {t.card.score.replace(
                "{score}",
                String(Math.round(trial.rankingScore)),
              )}
            </Badge>
            <Badge variant="default" className="bg-emerald-600 text-emerald-50">
              {trial.status ?? t.card.recruiting}
            </Badge>
            {isJobRunning && needsAssessment && (
              <Badge variant="outline" className="gap-1 text-xs">
                <Loader2Icon className="size-3 animate-spin" aria-hidden />
                {t.matching.progressLabel}
              </Badge>
            )}
          </div>

          {/* Location */}
          {trial.location && (
            <p className="flex items-center gap-1.5 text-muted-foreground text-sm">
              <CompassIcon className="size-3.5" aria-hidden />
              {trial.location}
            </p>
          )}

          {/* Rationale (eligibility reasoning) - Full display */}
          {trial.rationale && (
            <p className="text-muted-foreground text-sm leading-relaxed">
              {trial.rationale}
            </p>
          )}

          {/* Matched Criteria Badges */}
          {trial.matchedCriteria.length > 0 && (
            <div className="space-y-1.5">
              <p className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
                {t.card.matchedCriteria}
              </p>
              <div className="flex flex-wrap gap-1.5 overflow-hidden">
                {trial.matchedCriteria.slice(0, 5).map((criterion) => (
                  <Badge
                    key={criterion}
                    variant="outline"
                    className="h-auto whitespace-normal text-xs"
                  >
                    {criterion}
                  </Badge>
                ))}
                {trial.matchedCriteria.length > 5 && (
                  <Badge variant="outline" className="text-xs">
                    {t.card.moreTemplate.replace(
                      "{count}",
                      String(trial.matchedCriteria.length - 5),
                    )}
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Missing Information Badges - Different styling */}
          {trial.missingInformation.length > 0 && (
            <div className="space-y-1.5">
              <p className="font-medium text-amber-700 text-xs uppercase tracking-wide dark:text-amber-400">
                {t.card.missingInfo}
              </p>
              <div className="flex flex-wrap gap-1.5 overflow-hidden">
                {trial.missingInformation.slice(0, 4).map((info) => (
                  <Badge
                    key={info}
                    variant="outline"
                    className="h-auto whitespace-normal border-amber-200 bg-amber-50 text-amber-800 text-xs dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
                  >
                    {info}
                  </Badge>
                ))}
                {trial.missingInformation.length > 4 && (
                  <Badge
                    variant="outline"
                    className="border-amber-200 bg-amber-50 text-amber-800 text-xs dark:bg-amber-950"
                  >
                    {t.card.moreTemplate.replace(
                      "{count}",
                      String(trial.missingInformation.length - 4),
                    )}
                  </Badge>
                )}
              </div>
            </div>
          )}
        </button>

        {/* Assess Now button - only shown for non-assessed trials */}
        {needsAssessment && (
          <div className="pt-2">
            <Button
              variant="outline"
              disabled={isAssessing}
              onClick={(e) => {
                e.stopPropagation();
                onAssess();
              }}
              className="gap-2"
            >
              {isAssessing ? (
                <Loader2Icon className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <SparklesIcon className="size-3.5" aria-hidden />
              )}
              {isAssessing ? t.card.assessing : t.card.assessNow}
            </Button>
          </div>
        )}
      </CardContent>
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
              trials={bucket}
              selectedTrialIds={selectedTrialIds}
              onToggleTrial={onToggleTrial}
              onViewDetails={onViewDetails}
              onAssessTrial={onAssessTrial}
              assessingTrialId={assessingTrialId}
              isJobRunning={isJobRunning}
              t={t}
            />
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

/**
 * Extracts country from location string.
 * Locations are typically formatted as "City, State, Country" or "City, Country"
 */
function extractCountry(location: string | null): string | null {
  if (!location) return null;
  const parts = location.split(",").map((p) => p.trim());
  // Return the last non-empty part as country
  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i];
    if (part) return part;
  }
  return null;
}

/**
 * Normalizes phase strings to consistent format
 */
function normalizePhase(phase: string | null | undefined): string | null {
  if (!phase) return null;
  const lower = phase.toLowerCase().trim();

  // Handle "Phase X" or just "X" formats
  const cleaned = lower.replace(/^phase\s*/i, "");

  // Map to standard format
  if (cleaned === "1" || cleaned === "i") return "I";
  if (cleaned === "2" || cleaned === "ii") return "II";
  if (cleaned === "3" || cleaned === "iii") return "III";
  if (cleaned === "4" || cleaned === "iv") return "IV";
  if (/1.*2|i.*ii/i.test(cleaned)) return "I/II";
  if (/2.*3|ii.*iii/i.test(cleaned)) return "II/III";
  if (/3.*4|iii.*iv/i.test(cleaned)) return "III/IV";

  // Return original with proper casing if no match
  return phase;
}

const PHASE_SORT_ORDER = [
  "I",
  "I/II",
  "II",
  "II/III",
  "III",
  "III/IV",
  "IV",
] as const;

type NormalizedPhase = (typeof PHASE_SORT_ORDER)[number];

function isNormalizedPhase(value: string): value is NormalizedPhase {
  return (PHASE_SORT_ORDER as readonly string[]).includes(value);
}

/**
 * Comparator for sorting phases in order I, I/II, II, II/III, III, III/IV, IV
 */
function phaseComparator(a: string, b: string): number {
  const aIndex = PHASE_SORT_ORDER.indexOf(a as NormalizedPhase);
  const bIndex = PHASE_SORT_ORDER.indexOf(b as NormalizedPhase);
  if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
  if (aIndex === -1) return 1;
  if (bIndex === -1) return -1;
  return aIndex - bIndex;
}

function formatPhaseLabel(phase: string, phasePrefixTemplate: string): string {
  if (!isNormalizedPhase(phase)) {
    return phase;
  }
  return formatTemplate(phasePrefixTemplate, { phase });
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

function formatRelative(input: string) {
  try {
    return formatDistance(parseISO(input), new Date(), { addSuffix: true });
  } catch {
    return input;
  }
}

function getAssessmentHint(
  limit: number,
  hints: Record<AssessmentHintKey, string>,
): string {
  const hint = ASSESSMENT_SPEED_HINTS.find(({ max }) => limit <= max);
  if (!hint) {
    return "";
  }
  return hints[hint.key] ?? "";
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
