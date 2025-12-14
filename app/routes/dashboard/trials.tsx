import { formatDistance, parseISO } from "date-fns";
import {
  AlertCircleIcon,
  BeakerIcon,
  ClipboardIcon,
  CompassIcon,
  Loader2Icon,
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
import {
  CREDITS_PER_ANALYSIS,
  getRunsFromCredits,
} from "~/lib/constants/credits";
import { isPatientRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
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
const DEFAULT_ASSESSMENT_HINTS: Record<AssessmentHintKey, string> = {
  fastest: "Fastest run (~15s).",
  balanced: "Balanced depth (~30-45s).",
  deeper: "Deeper review (~1 min).",
  thorough: "Thorough review (~2+ min).",
};

const DEFAULT_JOB_STATUS_LABELS: Record<
  TrialMatchingJobSummary["status"] | "idle",
  string
> = {
  pending: "Pending",
  queued: "Queued",
  processing: "Processing",
  completed: "Completed",
  failed: "Failed",
  idle: "Matching not started",
};
const DEFAULT_MATCHING_DESCRIPTIONS = {
  recently: "recently",
  completed: "Last completed {time}.",
  failed: "Last attempt {time} failed.",
  failedWithError: "Last attempt {time} failed: {error}",
  processing: "Matching is in progress—this may take a couple of minutes.",
  queued: "Waiting for the queue to run the latest matching request.",
  idle: "Run trial matching to generate clinical trial recommendations.",
};
const DEFAULT_MATCHING_MATCHES = {
  singular: "{count} trial saved from the last run.",
  plural: "{count} trials saved from the last run.",
  none: "No trials saved yet.",
};
const DEFAULT_MATCHING_UPDATED_LABEL = "Updated {time}";
const DEFAULT_ASSESSMENT_COPY = {
  label: "Assessment depth",
  descriptionTemplate:
    "We'll deeply review the first {limit} trials (up to {max}). {hint}",
  selectAria: "Assessment depth selector",
  placeholder: "Select depth",
  optionTemplate: "Top {count} trials",
};
type AssessmentCopy = typeof DEFAULT_ASSESSMENT_COPY & {
  hints?: Record<AssessmentHintKey, string>;
};
const DEFAULT_BUTTON_COPY = {
  running: "Matching in progress...",
  rerun: "Re-run matching",
  start: "Start matching",
};

export const meta: MetaFunction = () => [{ title: "Clinical Trial Discovery" }];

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
      return data(
        { error: "Select at least one trial to build a share summary." },
        { status: 400 },
      );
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
        ? "Your selected trials are no longer available. Refresh and try again."
        : "We couldn't build your summary. Please try again.";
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
          error: "Cloudflare environment unavailable.",
        },
        { status: 500 },
      );
    }

    const assessmentLimitRaw = Number(formData.get("assessmentLimit"));
    const assessmentLimit = Number.isFinite(assessmentLimitRaw)
      ? assessmentLimitRaw
      : undefined;

    try {
      const { jobId } = await triggerTrialMatchingJob(env, {
        patientId: user.id,
        requestedBy: user.id,
        userRole: user.role,
        assessmentLimit,
        language,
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
              : "Unable to start trial matching. Please try again.",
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
          error: "Cloudflare environment unavailable.",
        },
        { status: 500 },
      );
    }

    const trialId = formData.get("trialId");
    const nctId = formData.get("nctId");

    if (typeof trialId !== "string" || !trialId) {
      return data({ error: "Trial ID is required" }, { status: 400 });
    }

    if (typeof nctId !== "string" || !nctId) {
      return data({ error: "NCT ID is required" }, { status: 400 });
    }

    const normalizedNctId = nctId.trim().toUpperCase();
    const match = await getPatientTrialMatchById(user.id, trialId);
    const matchNctId = match?.nctId?.trim().toUpperCase();
    if (!match || matchNctId !== normalizedNctId) {
      return data({ error: "Trial not found" }, { status: 404 });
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
          error:
            error instanceof Error
              ? error.message
              : "Unable to assess trial. Please try again.",
        },
        { status: 500 },
      );
    }
  }

  return data({ error: "Unsupported action." }, { status: 400 });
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
  const statusLabels = {
    ...DEFAULT_JOB_STATUS_LABELS,
    ...(matchingCopy?.statusLabels ?? {}),
  };
  const descriptionCopy = {
    ...DEFAULT_MATCHING_DESCRIPTIONS,
    ...(matchingCopy?.descriptions ?? {}),
  };
  const matchesCopy = {
    ...DEFAULT_MATCHING_MATCHES,
    ...(matchingCopy?.matches ?? {}),
  };
  const assessmentCopy: AssessmentCopy = {
    ...DEFAULT_ASSESSMENT_COPY,
    ...(matchingCopy?.assessment ?? {}),
  };
  const assessmentHints: Record<AssessmentHintKey, string> = {
    ...DEFAULT_ASSESSMENT_HINTS,
    ...(matchingCopy?.assessment?.hints ?? {}),
  };
  const buttonCopy = {
    ...DEFAULT_BUTTON_COPY,
    ...(matchingCopy?.buttons ?? {}),
  };
  const updatedLabelTemplate =
    matchingCopy?.updatedLabel ?? DEFAULT_MATCHING_UPDATED_LABEL;

  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [decisionFilter, setDecisionFilter] = useState<string>("all");
  const [phaseFilter, setPhaseFilter] = useState<string>("all");
  const [assessmentLimit, setAssessmentLimit] = useState<number>(() =>
    clampTrialAssessmentLimit(job?.assessmentLimit),
  );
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
        toast.success(
          t.toasts?.assessmentStarted ??
            "Assessment started. The results will appear shortly.",
        );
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
    t.toasts?.assessmentStarted,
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
      toast.error(
        shareFetcher.data.error ||
          "Unable to prepare the share summary. Please try again.",
      );
    }
  }, [
    shareFetcher.data,
    t.share.toasts.copied,
    t.share.toasts.readyDescription,
    t.share.toasts.readyTitle,
  ]);

  useEffect(() => {
    const isSubmitting = matchFetcher.state !== "idle";
    if (wasMatchSubmitting.current && !isSubmitting) {
      if (matchFetcher.data?.success) {
        toast.success(
          t.toasts?.matchingStarted ??
            "Trial matching started. We'll refresh results as soon as they're ready.",
        );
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
    t.toasts?.matchingStarted,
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
    ? formatTemplate(
        t.payment?.freeRunsLeft ??
          "{runs} free run{s_runs} left ({credits} free trial credit{s_credits})",
        {
          runs: String(paymentFreeTrialRunsRemaining),
          credits: String(paymentData.freeTrialRemaining),
          s_runs: freeTrialRunSuffix,
          s_credits: freeTrialCreditSuffix,
        },
      )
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
          {t.payment?.creditsRequiredTitle ?? "Credits Required"}
        </AlertTitle>
        <AlertDescription className="text-amber-700 dark:text-amber-300">
          <p className="mb-3">
            {formatTemplate(
              t.payment?.creditsRequiredDesc ??
                "You don't have enough credits to run trial matching. Each analysis costs {credits} credits.",
              { credits: String(CREDITS_PER_ANALYSIS) },
            )}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {paymentData.creditBalance > 0 && (
              <span>
                {formatTemplate(
                  t.payment?.availableCredits ?? "{count} credit{s} available",
                  { count: String(paymentData.creditBalance) },
                ).replace("{s}", paymentData.creditBalance !== 1 ? "s" : "")}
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
              {t.payment?.purchaseButton ?? "Purchase Credits"}
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    ) : null;

  useEffect(() => {
    if (!paymentRequired) return;
    setShowPurchaseDialog(true);
    toast.error(
      t?.matching?.paymentRequiredToast ??
        "Add credits to run trial matching or assessments.",
    );
  }, [paymentRequired, t?.matching?.paymentRequiredToast]);

  const isJobRunning = job?.status === "queued" || job?.status === "processing";
  const showJobProgress =
    job?.status === "queued" ||
    job?.status === "processing" ||
    job?.status === "pending";
  const jobProgress =
    showJobProgress && job ? getTrialJobProgress(job.status) : null;
  const jobStatusLabel = job
    ? statusLabels[job.status]
    : (statusLabels.idle ?? "Matching not started");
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
  buttonCopy: Record<string, string>;
  language: string;
  ASSESSMENT_LIMIT_OPTIONS: readonly number[];
  matchFetcher: ReturnType<typeof useFetcher>;
}) {
  return (
    <Card className="overflow-hidden border-slate-200 bg-gradient-to-br from-indigo-50 via-white to-sky-50 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 font-semibold text-indigo-800 text-xs shadow-sm ring-1 ring-indigo-100 dark:bg-slate-800/70 dark:text-indigo-100 dark:ring-slate-700">
              <SparklesIcon className="h-4 w-4" />
              {t.matching?.title ?? "Trial Matching Engine"}
            </div>
            <CardTitle className="text-2xl sm:text-3xl">
              {t.matching?.title ?? "Clinical Trial Discovery"}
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
                  {t.matching?.progressLabel ?? "Matching progress"}
                </p>
                <Progress
                  value={jobProgress}
                  className="h-2"
                  aria-label="Trial matching progress"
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

            <matchFetcher.Form method="post" className="w-full">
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
  const allLabel = t?.filterBar?.all ?? "All";
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border/60 bg-muted/20 p-4">
      {/* Trial count indicator */}
      <p className="font-medium text-sm">
        {(t?.filterBar?.showingTemplate ?? "{count} trials").replace(
          "{count}",
          String(filteredCount),
        )}
      </p>

      <Separator orientation="vertical" className="hidden h-6 sm:block" />

      <div className="flex flex-wrap items-center gap-3">
        {/* Country Select - Most important filter */}
        <div className="flex items-center gap-2">
          <Label className="font-medium text-muted-foreground text-sm">
            {t?.filterBar?.country ?? "Country"}
          </Label>
          <Select
            value={activeFilters.country}
            onValueChange={(v) => onFilterChange({ country: v })}
          >
            <SelectTrigger className="w-[160px]">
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
        <div className="flex items-center gap-2">
          <Label className="font-medium text-muted-foreground text-sm">
            {t?.filterBar?.decision ?? "Decision"}
          </Label>
          <Select
            value={activeFilters.decision}
            onValueChange={(v) => onFilterChange({ decision: v })}
          >
            <SelectTrigger className="w-[140px]">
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
        <div className="flex items-center gap-2">
          <Label className="font-medium text-muted-foreground text-sm">
            {t?.filterBar?.phase ?? "Phase"}
          </Label>
          <Select
            value={activeFilters.phase}
            onValueChange={(v) => onFilterChange({ phase: v })}
          >
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder={allLabel} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{allLabel}</SelectItem>
              {filters.phases.map((phase) => (
                <SelectItem key={phase} value={phase}>
                  {phase}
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
        className="gap-2"
      >
        <ClipboardIcon className="size-4" aria-hidden />
        {isCopying
          ? (t?.share?.actions?.preparing ?? "Preparing...")
          : (t?.filterBar?.copySelected ?? "Copy selected ({count})").replace(
              "{count}",
              String(selectedCount),
            )}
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
  t,
}: {
  trial: TrialMatch;
  isSelected: boolean;
  onToggle: () => void;
  onViewDetails: () => void;
  onAssess: () => void;
  isAssessing: boolean;
  t: ReturnType<typeof useTrialsTranslations>;
}) {
  // Check if trial needs assessment (has "Manual review required" in rationale)
  const needsAssessment = trial.rationale?.includes("Manual review required");

  return (
    <Card
      className={cn(
        "cursor-pointer transition hover:border-primary/40 hover:shadow-md",
        isSelected && "border-primary ring-1 ring-primary/20",
      )}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start gap-3">
          <Checkbox
            checked={isSelected}
            onCheckedChange={onToggle}
            onClick={(e) => e.stopPropagation()}
            className="mt-1"
            aria-label={formatTemplate(t.card?.selectAria ?? "Select {title}", {
              title: trial.title,
            })}
          />
          <button
            type="button"
            className="flex-1 text-left"
            onClick={onViewDetails}
          >
            <CardTitle className="line-clamp-2 text-base leading-tight">
              {trial.title}
            </CardTitle>
            <p className="mt-1 text-muted-foreground text-sm">
              NCT {trial.nctId}
              {trial.phase && ` · ${trial.phase}`}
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
              {(t.card?.score ?? "Score {score}").replace(
                "{score}",
                String(Math.round(trial.rankingScore)),
              )}
            </Badge>
            <Badge variant="default" className="bg-emerald-600 text-emerald-50">
              {trial.status ??
                t?.filters?.card?.statusUnknown ??
                t.card?.recruiting ??
                "Recruiting"}
            </Badge>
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
                {t?.card?.matchedCriteria ?? "Matched Criteria"}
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
                    {(t?.card?.moreTemplate ?? "+{count} more").replace(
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
                {t?.card?.missingInfo ?? "Missing Information"}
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
                    {(t?.card?.moreTemplate ?? "+{count} more").replace(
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
              size="sm"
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
              {isAssessing
                ? (t.card?.assessing ?? "Assessing...")
                : (t.card?.assessNow ?? "Assess Now")}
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
  t,
}: {
  trials: TrialMatch[];
  selectedTrialIds: Set<string>;
  onToggleTrial: (id: string) => void;
  onViewDetails: (trial: TrialMatch) => void;
  onAssessTrial: (trial: TrialMatch) => void;
  assessingTrialId: string | null;
  t: ReturnType<typeof useTrialsTranslations>;
}) {
  if (trials.length === 0) {
    return (
      <div className="rounded-lg border border-border/60 border-dashed p-8 text-center text-muted-foreground">
        {t?.filters?.empty ??
          "No trials match the current filters. Try broadening the criteria."}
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
  t: ReturnType<typeof useTrialsTranslations>;
}) {
  const groupingCopy =
    t?.grouping ??
    ({
      targeted: undefined,
      immunotherapy: undefined,
      cell: undefined,
      other: undefined,
    } satisfies Record<
      "targeted" | "immunotherapy" | "cell" | "other",
      string | undefined
    >);
  const groups = [
    {
      key: "targeted",
      label: groupingCopy.targeted ?? "Targeted therapy",
    },
    {
      key: "immunotherapy",
      label: groupingCopy.immunotherapy ?? "Immunotherapy",
    },
    { key: "cell", label: groupingCopy.cell ?? "Cell therapy" },
    { key: "other", label: groupingCopy.other ?? "Other trials" },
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
                {formatTemplate(t.grouping?.trialCount ?? "{count} trial{s}", {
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
  if (cleaned === "1" || cleaned === "i") return "Phase I";
  if (cleaned === "2" || cleaned === "ii") return "Phase II";
  if (cleaned === "3" || cleaned === "iii") return "Phase III";
  if (cleaned === "4" || cleaned === "iv") return "Phase IV";
  if (/1.*2|i.*ii/i.test(cleaned)) return "Phase I/II";
  if (/2.*3|ii.*iii/i.test(cleaned)) return "Phase II/III";
  if (/3.*4|iii.*iv/i.test(cleaned)) return "Phase III/IV";

  // Return original with proper casing if no match
  return phase;
}

/**
 * Comparator for sorting phases in order I, I/II, II, II/III, III, III/IV, IV
 */
function phaseComparator(a: string, b: string): number {
  const order = [
    "Phase I",
    "Phase I/II",
    "Phase II",
    "Phase II/III",
    "Phase III",
    "Phase III/IV",
    "Phase IV",
  ];
  const aIndex = order.indexOf(a);
  const bIndex = order.indexOf(b);
  if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
  if (aIndex === -1) return 1;
  if (bIndex === -1) return -1;
  return aIndex - bIndex;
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
  return hints[hint.key] ?? DEFAULT_ASSESSMENT_HINTS[hint.key];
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
