import { formatDistance, parseISO } from "date-fns";
import {
  BeakerIcon,
  CheckIcon,
  ClipboardIcon,
  CompassIcon,
  ExternalLinkIcon,
  FilterIcon,
  FlaskConicalIcon,
  SparklesIcon,
} from "lucide-react";
import type { ReactNode } from "react";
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
  useRouteLoaderData,
} from "react-router";
import { toast } from "sonner";

import { ProgressRing } from "~/components/patient/progress-ring";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import { Label } from "~/components/ui/label";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "~/components/ui/responsive-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Separator } from "~/components/ui/separator";
import { isPatientRole } from "~/lib/constants/roles";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import {
  buildTrialShareSummary,
  computeTrialEligibilityStats,
  getPatientTrialMatches,
  type TrialEligibilityStats,
  type TrialMatch,
} from "~/lib/services/clinical-trials.server";
import {
  clampTrialAssessmentLimit,
  MAX_TRIAL_ASSESSMENT_LIMIT,
} from "~/lib/services/trial-matching/constants";
import {
  getLatestTrialMatchingJob,
  type TrialMatchingJobSummary,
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

type DashboardLayoutLoaderData = {
  profile?: {
    preferredName: string | null;
  } | null;
};

type TrialFilters = {
  locations: string[];
  decisions: string[];
  statuses: string[];
};

type LoaderData = {
  trials: TrialMatch[];
  stats: TrialEligibilityStats;
  filters: TrialFilters;
  patient: {
    name: string | null;
  };
  job: TrialMatchingJobSummary | null;
};

const ASSISTANT_ROUTE_ID = "routes/dashboard/layout";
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

const RECRUITING_FILTER_VALUE = "open";

const WIZARD_STEPS = [
  {
    id: "eligibility",
    title: "Assess Eligibility",
    description: "Review your top matches and see how your profile aligns.",
  },
  {
    id: "filters",
    title: "Filter & Shortlist",
    description:
      "Use filters like location and trial phase to narrow your list.",
  },
  {
    id: "share",
    title: "Share Summary",
    description:
      "Generate a shareable summary for your doctor or support team.",
  },
] as const;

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
  const trials = await getPatientTrialMatches(user.id);
  const stats = computeTrialEligibilityStats(trials);

  const locations = Array.from(
    new Set(
      trials
        .map((trial) => trial.location?.trim())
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

  const statuses = Array.from(
    new Set(
      trials
        .map((trial) => trial.status?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ).sort((a, b) => a.localeCompare(b));

  const job = await getLatestTrialMatchingJob(user.id);

  return data<LoaderData>({
    trials,
    stats,
    filters: { locations, decisions, statuses },
    patient: {
      name: user.name ?? null,
    },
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
  const languageInput = formData.get("language");
  const language =
    typeof languageInput === "string" && isLanguageCode(languageInput)
      ? languageInput
      : DEFAULT_LANGUAGE;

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
        assessmentLimit,
        language,
      });
      return data({ success: true, jobId });
    } catch (error) {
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

  return data({ error: "Unsupported action." }, { status: 400 });
}

type TrialStep = (typeof WIZARD_STEPS)[number]["id"];

export default function TrialsRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const { trials, stats, filters, patient, job } = loaderData;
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
  const assessmentCopy = {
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
  const matchingCardTitle = matchingCopy?.title ?? "Trial Matching Engine";
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>(ASSISTANT_ROUTE_ID) ?? null;
  const preferredName =
    layoutData?.profile?.preferredName ?? patient.name ?? "there";

  const [currentStep, setCurrentStep] = useState<TrialStep>("eligibility");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [decisionFilter, setDecisionFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>(
    RECRUITING_FILTER_VALUE,
  );
  const [assessmentLimit, setAssessmentLimit] = useState<number>(() =>
    clampTrialAssessmentLimit(job?.assessmentLimit),
  );
  const [selectedTrialIds, setSelectedTrialIds] = useState<Set<string>>(() => {
    const top = trials.at(0);
    return new Set(top ? [top.id] : []);
  });
  const [summaryPreview, setSummaryPreview] = useState<string | null>(null);
  const [selectedTrialForDetails, setSelectedTrialForDetails] =
    useState<TrialMatch | null>(null);

  const shareFetcher = useFetcher<{ summary?: string; error?: string }>();
  const matchFetcher = useFetcher<{
    success?: boolean;
    error?: string;
    jobId?: string;
  }>();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const isMatchSubmitting = matchFetcher.state !== "idle";
  const wasMatchSubmitting = useRef(false);

  const filteredTrials = useMemo(() => {
    const normalizedStatusFilter = statusFilter.toLowerCase();
    return trials.filter((trial) => {
      const locationMatches =
        locationFilter === "all" ||
        (trial.location ?? "").toLowerCase() === locationFilter.toLowerCase();
      const decisionMatches =
        decisionFilter === "all" ||
        trial.decision?.toLowerCase() === decisionFilter.toLowerCase();
      const normalizedTrialStatus = (trial.status ?? "").toLowerCase();
      const statusMatches =
        statusFilter === "all"
          ? true
          : statusFilter === RECRUITING_FILTER_VALUE
            ? trial.isRecruiting
            : normalizedTrialStatus === normalizedStatusFilter;
      return locationMatches && decisionMatches && statusMatches;
    });
  }, [trials, locationFilter, decisionFilter, statusFilter]);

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

  const shareableTrials = useMemo(() => {
    const filteredIds = new Set(filteredTrials.map((trial) => trial.id));
    const preservedSelections = trials.filter(
      (trial) => selectedTrialIds.has(trial.id) && !filteredIds.has(trial.id),
    );
    if (preservedSelections.length === 0) {
      return filteredTrials;
    }
    return filteredTrials.concat(preservedSelections);
  }, [filteredTrials, selectedTrialIds, trials]);

  const topTrial = trials.at(0) ?? null;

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

  const handleSelectAllFiltered = useCallback(() => {
    setSelectedTrialIds(new Set(filteredTrials.map((trial) => trial.id)));
  }, [filteredTrials]);

  const handleClearSelection = useCallback(() => {
    setSelectedTrialIds(new Set());
  }, []);

  const handleAssessmentLimitChange = useCallback((value: string) => {
    const parsed = Number(value);
    if (Number.isNaN(parsed)) {
      return;
    }
    setAssessmentLimit(clampTrialAssessmentLimit(parsed));
  }, []);

  const handleViewTrialDetails = useCallback((trial: TrialMatch) => {
    setSelectedTrialForDetails(trial);
  }, []);

  const handleCloseTrialDetails = useCallback(() => {
    setSelectedTrialForDetails(null);
  }, []);

  useEffect(() => {
    if (shareFetcher.data?.summary) {
      const text = shareFetcher.data.summary;
      setSummaryPreview(text);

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
          "Trial matching started. We'll refresh results as soon as they're ready.",
        );
        revalidator.revalidate();
      } else if (matchFetcher.data?.error) {
        toast.error(matchFetcher.data.error);
      }
    }
    wasMatchSubmitting.current = isSubmitting;
  }, [matchFetcher.data, matchFetcher.state, revalidator]);

  useEffect(() => {
    if (job?.status === "queued" || job?.status === "processing") {
      const interval = setInterval(() => {
        revalidator.revalidate();
      }, 5000);
      return () => clearInterval(interval);
    }
    return undefined;
  }, [job?.status, revalidator]);

  const isJobRunning = job?.status === "queued" || job?.status === "processing";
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

  const matchingCard = (
    <Card className="border-primary/40 bg-primary/5">
      <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-lg">
            <SparklesIcon className="size-5 text-primary" aria-hidden />
            {matchingCardTitle}
          </CardTitle>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {jobDescription}
          </p>
        </div>
        <Badge variant="secondary" className="capitalize">
          {jobStatusLabel}
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="text-muted-foreground text-sm">
          <p>{jobMatchesDescription}</p>
          {jobTiming ? (
            <p className="text-xs">
              {formatTemplate(updatedLabelTemplate, {
                time: jobTiming,
              })}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-3 md:items-end">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <div className="space-y-1 text-sm">
              <p className="font-medium text-foreground">
                {assessmentCopy.label}
              </p>
              <p className="text-muted-foreground text-xs">
                {assessmentDescription}
              </p>
            </div>
            <Select
              value={String(assessmentLimit)}
              onValueChange={handleAssessmentLimitChange}
              disabled={matchingButtonDisabled}
            >
              <SelectTrigger
                className="w-[170px]"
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
          <matchFetcher.Form method="post" className="flex items-center gap-2">
            <input type="hidden" name="_intent" value="start-trial-matching" />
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
            >
              {isJobRunning
                ? buttonCopy.running
                : job
                  ? buttonCopy.rerun
                  : buttonCopy.start}
            </Button>
          </matchFetcher.Form>
        </div>
      </CardContent>
    </Card>
  );

  if (trials.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        {matchingCard}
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
    );
  }

  const selectionCount = selectedTrialIds.size;

  return (
    <div className="flex flex-col gap-6">
      {matchingCard}

      <Card className="border-primary/40 bg-primary/5">
        <CardHeader className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-xl">
            <FlaskConicalIcon className="size-5 text-primary" aria-hidden />
            {t.hero.title}
          </CardTitle>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {t.hero.descriptionTemplate.replace("{name}", preferredName)}
          </p>
        </CardHeader>
        <CardContent>
          <WizardProgress
            currentStep={currentStep}
            onStepChange={(step) => setCurrentStep(step)}
            t={t}
          />
        </CardContent>
      </Card>

      {currentStep === "eligibility" ? (
        <EligibilityStep
          topTrial={topTrial}
          stats={stats}
          totalTrials={trials.length}
          onNext={() => setCurrentStep("filters")}
          t={t}
        />
      ) : null}

      {currentStep === "filters" ? (
        <FilterStep
          trials={filteredTrials}
          rawTrialsCount={trials.length}
          filters={filters}
          activeFilters={{
            location: locationFilter,
            decision: decisionFilter,
            status: statusFilter,
          }}
          onFilterChange={({ location, decision, status }) => {
            if (location !== undefined) setLocationFilter(location);
            if (decision !== undefined) setDecisionFilter(decision);
            if (status !== undefined) setStatusFilter(status);
          }}
          selectedTrialIds={selectedTrialIds}
          onToggleTrial={handleToggleTrial}
          onSelectAll={handleSelectAllFiltered}
          onClearSelection={handleClearSelection}
          onNext={() => setCurrentStep("share")}
          onViewDetails={handleViewTrialDetails}
          t={t}
        />
      ) : null}

      {currentStep === "share" ? (
        <ShareStep
          shareableTrials={shareableTrials}
          selectedTrialIds={selectedTrialIds}
          onToggleTrial={handleToggleTrial}
          onBack={() => setCurrentStep("filters")}
          onPreviewShare={() => {
            if (selectionCount === 0) {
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
          }}
          shareFetcherState={shareFetcher.state}
          summaryPreview={summaryPreview}
          onNavigateAssistant={() => navigate("/dashboard/assistant")}
          onViewDetails={handleViewTrialDetails}
          t={t}
        />
      ) : null}

      <TrialDetailDialog
        trial={selectedTrialForDetails}
        open={selectedTrialForDetails !== null}
        onClose={handleCloseTrialDetails}
        t={t}
      />
    </div>
  );
}

function WizardProgress({
  currentStep,
  onStepChange,
  t,
}: {
  currentStep: TrialStep;
  onStepChange(step: TrialStep): void;
  t: ReturnType<typeof useTranslations>["dashboard"]["trials"];
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-3">
        {WIZARD_STEPS.map((step) => {
          const isActive = currentStep === step.id;
          const stepCopy =
            step.id === "eligibility"
              ? t?.wizard.eligibility
              : step.id === "filters"
                ? t?.wizard.filters
                : t?.wizard.share;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onStepChange(step.id)}
              className="flex flex-col gap-2 rounded-xl border border-border/70 bg-background px-4 py-3 text-left shadow-sm transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <span className="flex items-center gap-2 font-semibold text-sm">
                <span
                  className={`flex size-6 items-center justify-center rounded-full border ${
                    isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border/60 text-muted-foreground"
                  }`}
                >
                  {isActive ? (
                    <CheckIcon className="size-3.5" aria-hidden />
                  ) : (
                    WIZARD_STEPS.indexOf(step) + 1
                  )}
                </span>
                {stepCopy?.title ?? step.title}
              </span>
              <span className="text-muted-foreground text-xs leading-relaxed">
                {stepCopy?.description ?? step.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EligibilityStep({
  topTrial,
  stats,
  totalTrials,
  onNext,
  t,
}: {
  topTrial: TrialMatch | null;
  stats: TrialEligibilityStats;
  totalTrials: number;
  onNext(): void;
  t: ReturnType<typeof useTranslations>["dashboard"]["trials"];
}) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <SparklesIcon className="size-5 text-primary" aria-hidden />
            {t?.eligibility.headerTitle ?? "Your Top Matches"}
          </CardTitle>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {t?.eligibility.headerDescriptionTemplate?.replace(
              "{total}",
              String(totalTrials),
            ) ??
              `Polaris analyzed ${totalTrials} trials and highlighted these strong matches based on your unique health profile.`}
          </p>
        </div>
        <Button onClick={onNext} variant="default" className="mt-2 sm:mt-0">
          {t?.eligibility.continueToFilters ?? "Continue to filters"}
        </Button>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[280px,1fr]">
        <div className="flex flex-col items-center gap-4 rounded-xl border border-border/60 bg-muted/40 p-4">
          <ProgressRing
            value={stats.topScore ?? 0}
            label={"Top Match Score"}
            caption={`Average score for all matches: ${stats.averageScore}/100`}
            tone="emerald"
          />
          <div className="flex flex-col gap-2 text-muted-foreground text-xs">
            {Object.entries(stats.byDecision).map(([decision, count]) => (
              <span key={decision} className="flex items-center gap-2">
                <Badge variant="outline" className="capitalize">
                  {decision}
                </Badge>
                <span>
                  {count} trial{count === 1 ? "" : "s"}
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {topTrial ? (
            <div className="rounded-xl border border-border/70 bg-background p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-lg leading-tight">
                    {topTrial.title}
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    NCT {topTrial.nctId} &middot;{" "}
                    {topTrial.status ??
                      t?.eligibility.statusUnknown ??
                      "Status unknown"}
                  </p>
                </div>
                <Badge variant="secondary" className="capitalize">
                  {topTrial.source === "match"
                    ? (t?.eligibility.badge.recommendation ??
                      "Polaris recommendation")
                    : (t?.eligibility.badge.research ?? "Deep research")}
                </Badge>
              </div>

              <Separator className="my-4" />

              <div className="grid gap-3 md:grid-cols-2">
                <EligibilityDetail
                  icon={<CompassIcon className="size-4" aria-hidden />}
                  label={t?.eligibility.labels.location ?? "Location"}
                  value={topTrial.location ?? "Not specified"}
                />
                <EligibilityDetail
                  icon={<BeakerIcon className="size-4" aria-hidden />}
                  label={t?.eligibility.labels.score ?? "Score"}
                  value={`${topTrial.rankingScore}/100`}
                />
                <EligibilityDetail
                  icon={<FilterIcon className="size-4" aria-hidden />}
                  label={
                    t?.eligibility.labels.matchedCriteria ?? "Matched criteria"
                  }
                  value={
                    topTrial.matchedCriteria.length > 0
                      ? topTrial.matchedCriteria.join(", ")
                      : (t?.eligibility.labels.noCriteria ??
                        "No criteria listed")
                  }
                />
                <EligibilityDetail
                  icon={<ClipboardIcon className="size-4" aria-hidden />}
                  label={
                    t?.eligibility.labels.nextSteps ??
                    "Next Steps / Missing Info"
                  }
                  value={
                    topTrial.missingInformation.length > 0
                      ? topTrial.missingInformation.join(", ")
                      : (t?.eligibility.labels.nothingOutstanding ??
                        "Nothing outstanding")
                  }
                />
              </div>

              {topTrial.matchedAt ? (
                <p className="mt-4 text-muted-foreground text-xs">
                  {(
                    t?.eligibility.labels.matchedOn ?? "Matched {time}"
                  ).replace("{time}", formatRelative(topTrial.matchedAt))}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="rounded-xl border border-border/60 bg-muted/30 p-4 text-sm leading-relaxed">
            <p className="font-medium text-foreground">
              {t?.eligibility.infoTitle ?? "How Polaris Scores Your Matches"}
            </p>
            <p className="mt-1 text-muted-foreground">
              {t?.eligibility.infoDescription ??
                "Our scoring considers your biomarkers, condition stage, prior therapies, and location. Trials with a high score are often a strong fit and may require only a few more details to confirm eligibility."}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function FilterStep({
  trials,
  rawTrialsCount,
  filters,
  activeFilters,
  selectedTrialIds,
  onToggleTrial,
  onFilterChange,
  onSelectAll,
  onClearSelection,
  onNext,
  onViewDetails,
  t,
}: {
  trials: TrialMatch[];
  rawTrialsCount: number;
  filters: TrialFilters;
  activeFilters: {
    location: string;
    decision: string;
    status: string;
  };
  selectedTrialIds: Set<string>;
  onToggleTrial(trialId: string): void;
  onFilterChange(filters: {
    location?: string;
    decision?: string;
    status?: string;
  }): void;
  onSelectAll(): void;
  onClearSelection(): void;
  onNext(): void;
  onViewDetails(trial: TrialMatch): void;
  t: ReturnType<typeof useTranslations>["dashboard"]["trials"];
}) {
  const recruitingCount = trials.filter((trial) => trial.isRecruiting).length;
  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <FilterIcon className="size-5 text-primary" aria-hidden />
            {t?.filters.headerTitle ?? "Filter & Shortlist"}
          </CardTitle>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {(
              t?.filters.subtextTemplate ??
              "Showing {shown} of {total} matches. Select trials you want to include in your shareable summary."
            )
              .replace("{shown}", String(trials.length))
              .replace("{total}", String(rawTrialsCount))}
          </p>
          <p className="font-medium text-emerald-700 text-xs">
            {activeFilters.status === RECRUITING_FILTER_VALUE
              ? (
                  t?.filters.recruitingFocus ??
                  "Focusing on {count} trials currently recruiting."
                ).replace("{count}", String(recruitingCount))
              : (t?.filters.recruitingDisabled ??
                "Showing all statuses, including closed trials.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={onSelectAll}>
            {t?.filters.actions.selectAllFiltered ?? "Select All Filtered"}
          </Button>
          <Button variant="ghost" onClick={onClearSelection}>
            {t?.filters.actions.clearSelection ?? "Clear selection"}
          </Button>
          <Button onClick={onNext}>
            {t?.filters.actions.continueToShare ?? "Continue to share"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap gap-4">
          <FilterGroup label={t?.filters.groups.location ?? "Location"}>
            <FilterChip
              label={t?.filters.groups.all ?? "All"}
              active={activeFilters.location === "all"}
              onClick={() => onFilterChange({ location: "all" })}
            />
            {filters.locations.map((location) => (
              <FilterChip
                key={location}
                label={location}
                active={activeFilters.location === location}
                onClick={() => onFilterChange({ location })}
              />
            ))}
          </FilterGroup>

          <FilterGroup label={t?.filters.groups.decision ?? "Decision"}>
            <FilterChip
              label={t?.filters.groups.all ?? "All"}
              active={activeFilters.decision === "all"}
              onClick={() => onFilterChange({ decision: "all" })}
            />
            {filters.decisions.map((decision) => (
              <FilterChip
                key={decision}
                label={decision}
                active={activeFilters.decision === decision}
                onClick={() => onFilterChange({ decision })}
              />
            ))}
          </FilterGroup>

          <FilterGroup label={t?.filters.groups.status ?? "Status"}>
            <FilterChip
              label={t?.filters.groups.all ?? "All"}
              active={activeFilters.status === "all"}
              onClick={() => onFilterChange({ status: "all" })}
            />
            <FilterChip
              label={t?.filters.groups.recruiting ?? "Recruiting now"}
              active={activeFilters.status === RECRUITING_FILTER_VALUE}
              onClick={() =>
                onFilterChange({ status: RECRUITING_FILTER_VALUE })
              }
            />
            {filters.statuses.map((status) => (
              <FilterChip
                key={status}
                label={status}
                active={activeFilters.status === status}
                onClick={() => onFilterChange({ status })}
              />
            ))}
          </FilterGroup>
        </div>

        <p className="text-[11px] text-muted-foreground">
          {t?.filters.groups.statusHint ??
            "Recruiting filter shows trials actively enrolling new participants first."}
        </p>

        <div className="grid gap-4">
          {trials.map((trial) => {
            const isSelected = selectedTrialIds.has(trial.id);
            const assessedRelative = trial.matchedAt
              ? formatRelative(trial.matchedAt)
              : null;
            return (
              <div
                key={trial.id}
                className="flex flex-col gap-4 rounded-xl border border-border/60 bg-background p-5 shadow-sm transition hover:border-primary/40 md:flex-row md:items-start md:justify-between"
              >
                <button
                  type="button"
                  onClick={() => onViewDetails(trial)}
                  className="flex-1 space-y-3 text-left transition hover:opacity-80"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-base leading-tight">
                      {trial.title}
                    </h3>
                    <Badge variant="outline" className="capitalize">
                      {trial.source === "match"
                        ? (t?.filters.card.sourceRecommendation ??
                          "Recommendation")
                        : (t?.filters.card.sourceResearch ?? "Deep research")}
                    </Badge>
                    {trial.matchLevel ? (
                      <Badge variant="secondary">{trial.matchLevel}</Badge>
                    ) : null}
                    <Badge
                      variant={trial.isRecruiting ? "default" : "outline"}
                      className={`capitalize ${
                        trial.isRecruiting
                          ? "bg-emerald-600 text-emerald-50"
                          : ""
                      }`}
                    >
                      {trial.status ??
                        t?.filters.card.statusUnknown ??
                        "Status unknown"}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    NCT {trial.nctId}
                    {trial.phase
                      ? ` · ${(t?.filters.card.phasePrefix ?? "Phase {phase}").replace("{phase}", String(trial.phase))}`
                      : ""}
                    {assessedRelative
                      ? ` · ${(t?.filters.card.lastAssessed ?? "Last assessed {time}").replace("{time}", assessedRelative)}`
                      : ""}
                  </p>
                  {trial.originHint ? (
                    <p className="text-muted-foreground text-xs">
                      {(t?.filters.card.origin ?? "Source: {origin}").replace(
                        "{origin}",
                        trial.originHint,
                      )}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2 text-muted-foreground text-xs">
                    <Badge variant="secondary" className="capitalize">
                      {trial.decision}
                    </Badge>
                    <Badge variant="outline">
                      {trial.location ?? t?.filters.card.remote ?? "Remote"}
                    </Badge>
                    <Badge variant="outline">
                      {(t?.filters.card.scoreLabel ?? "Score {score}").replace(
                        "{score}",
                        String(Math.round(trial.rankingScore)),
                      )}
                    </Badge>
                  </div>

                  {trial.rationale ? (
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {trial.rationale}
                    </p>
                  ) : null}

                  {trial.matchedCriteria.length > 0 ? (
                    <div className="flex flex-wrap gap-2 text-xs">
                      {trial.matchedCriteria.map((criterion) => (
                        <Badge key={criterion} variant="outline">
                          {criterion}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </button>

                <div className="flex flex-col items-end gap-3">
                  <Label className="flex items-center gap-2 font-medium text-xs">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggleTrial(trial.id)}
                    />
                    {t?.filters.card.includeInSummary ?? "Include in summary"}
                  </Label>
                  <Button
                    variant={isSelected ? "default" : "outline"}
                    size="sm"
                    onClick={() => onToggleTrial(trial.id)}
                  >
                    {isSelected
                      ? (t?.filters.card.selected ?? "Selected")
                      : (t?.filters.card.addToSummary ?? "Add to summary")}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {trials.length === 0 ? (
          <div className="rounded-lg border border-border/60 border-dashed p-6 text-center text-muted-foreground text-sm">
            {t?.filters.empty ??
              "No trials match the current filters. Try broadening the criteria."}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function ShareStep({
  shareableTrials,
  selectedTrialIds,
  summaryPreview,
  shareFetcherState,
  onToggleTrial,
  onBack,
  onPreviewShare,
  onNavigateAssistant,
  onViewDetails,
  t,
}: {
  shareableTrials: TrialMatch[];
  selectedTrialIds: Set<string>;
  summaryPreview: string | null;
  shareFetcherState: "idle" | "loading" | "submitting";
  onToggleTrial(trialId: string): void;
  onBack(): void;
  onPreviewShare(): void;
  onNavigateAssistant(): void;
  onViewDetails(trial: TrialMatch): void;
  t: ReturnType<typeof useTranslations>["dashboard"]["trials"];
}) {
  const selectionCount = selectedTrialIds.size;
  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ClipboardIcon className="size-5 text-primary" aria-hidden />
            {t?.share.headerTitle ?? "Shareable Summary"}
          </CardTitle>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {t?.share.headerDescription ??
              "Select which trials to highlight and generate a clipboard-ready briefing for support team members or clinicians."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={onBack}>
            {t?.share.actions.back ?? "Back"}
          </Button>
          <Button
            onClick={onPreviewShare}
            disabled={selectionCount === 0 || shareFetcherState !== "idle"}
          >
            {shareFetcherState === "submitting"
              ? (t?.share.actions.preparing ?? "Preparing…")
              : (
                  t?.share.actions.copySummary ?? "Copy summary ({count})"
                ).replace("{count}", String(selectionCount))}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="rounded-xl border border-border/70 bg-muted/30 p-4 text-sm leading-relaxed">
          <p className="font-medium text-foreground">
            {t?.share.info.title ?? "Why Share This Summary?"}
          </p>
          <p className="mt-1 text-muted-foreground">
            {t?.share.info.description ?? ""}
          </p>
          <Button variant="link" className="px-0" onClick={onNavigateAssistant}>
            {t?.share.info.openAssistant ?? "Open assistant workspace"}
          </Button>
        </div>

        <div className="space-y-3">
          <p className="font-medium text-sm">
            {t?.share.selectedTrials ?? "Selected trials"}
          </p>
          <div className="grid gap-3">
            {shareableTrials.map((trial) => {
              const isSelected = selectedTrialIds.has(trial.id);
              const assessedRelative = trial.matchedAt
                ? formatRelative(trial.matchedAt)
                : null;
              const checkboxId = `trial-share-${trial.id}`;
              const descriptionId = `trial-share-desc-${trial.id}`;
              return (
                <div
                  key={trial.id}
                  className="flex items-start gap-3 rounded-xl border border-border/60 bg-background p-4 shadow-sm transition hover:border-primary/40"
                >
                  <Checkbox
                    id={checkboxId}
                    aria-describedby={descriptionId}
                    checked={isSelected}
                    onCheckedChange={() => onToggleTrial(trial.id)}
                    className="mt-1"
                  />
                  <button
                    type="button"
                    onClick={() => onViewDetails(trial)}
                    className="flex-1 space-y-1 text-left transition hover:opacity-80"
                  >
                    <Label
                      htmlFor={checkboxId}
                      className="font-medium text-sm leading-tight"
                    >
                      {trial.title}
                    </Label>
                    <p
                      id={descriptionId}
                      className="text-muted-foreground text-xs"
                    >
                      NCT {trial.nctId}
                      {trial.location
                        ? ` · ${trial.location}`
                        : ` · ${t?.filters.card.remote ?? "Remote"}`}
                      {assessedRelative
                        ? ` · ${(t?.filters.card.lastAssessed ?? "Last assessed {time}").replace("{time}", assessedRelative)}`
                        : ""}
                    </p>
                    <div className="flex flex-wrap gap-2 text-[11px]">
                      <Badge
                        variant={trial.isRecruiting ? "default" : "outline"}
                        className={
                          trial.isRecruiting
                            ? "bg-emerald-600 text-emerald-50"
                            : ""
                        }
                      >
                        {trial.status ??
                          t?.filters.card.statusUnknown ??
                          "Status unknown"}
                      </Badge>
                      <Badge variant="outline" className="capitalize">
                        {trial.decision}
                      </Badge>
                      {trial.originHint ? (
                        <Badge variant="outline">
                          {(
                            t?.filters.card.origin ?? "Source: {origin}"
                          ).replace("{origin}", trial.originHint)}
                        </Badge>
                      ) : null}
                    </div>
                    {trial.rationale ? (
                      <p className="text-muted-foreground text-xs leading-relaxed">
                        {trial.rationale}
                      </p>
                    ) : null}
                  </button>
                </div>
              );
            })}
          </div>
          {shareableTrials.length === 0 ? (
            <p className="rounded-lg border border-border/60 border-dashed p-4 text-center text-muted-foreground text-xs">
              {t?.share.adjustFilters ??
                "Adjust filters to see trials you can include in the summary."}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="font-medium text-sm">
              {t?.share.summaryPreview ?? "Summary preview"}
            </p>
            {summaryPreview ? (
              <Badge variant="secondary">
                {t?.share.readyBadge ?? "Ready to share"}
              </Badge>
            ) : null}
          </div>
          <textarea
            readOnly
            value={
              summaryPreview ??
              t?.share.placeholder ??
              "Select trials and choose “Copy summary” to generate a shareable briefing."
            }
            className="h-48 w-full resize-none rounded-lg border border-border/70 bg-muted/40 p-4 text-sm leading-relaxed"
          />
        </div>
      </CardContent>
    </Card>
  );
}

function EligibilityDetail({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border/50 bg-muted/30 p-3 text-sm">
      <span className="mt-1 text-muted-foreground">{icon}</span>
      <div className="space-y-1">
        <p className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
          {label}
        </p>
        <p className="text-foreground text-sm leading-relaxed">{value}</p>
      </div>
    </div>
  );
}

function FilterGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick(): void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1 font-medium text-xs transition ${
        active
          ? "border-primary bg-primary text-primary-foreground shadow-sm"
          : "border-border/60 bg-background hover:border-primary/40"
      }`}
    >
      {label}
    </button>
  );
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

function TrialDetailDialog({
  trial,
  open,
  onClose,
  t,
}: {
  trial: TrialMatch | null;
  open: boolean;
  onClose(): void;
  t: ReturnType<typeof useTranslations>["dashboard"]["trials"];
}) {
  if (!trial) return null;

  const detailT = t?.detailModal;
  const ctgovUrl = `https://clinicaltrials.gov/study/${trial.nctId}`;

  return (
    <ResponsiveDialog open={open} onOpenChange={onClose}>
      <ResponsiveDialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle className="flex items-center justify-between gap-4">
            <span>{detailT?.title ?? "Trial Details"}</span>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="capitalize">
                {trial.source === "match"
                  ? (t?.eligibility.badge.recommendation ??
                    "Polaris recommendation")
                  : (t?.eligibility.badge.research ?? "Deep research")}
              </Badge>
              <Badge
                variant={trial.isRecruiting ? "default" : "outline"}
                className={
                  trial.isRecruiting ? "bg-emerald-600 text-emerald-50" : ""
                }
              >
                {trial.status ??
                  detailT?.labels.notSpecified ??
                  "Status unknown"}
              </Badge>
            </div>
          </ResponsiveDialogTitle>
        </ResponsiveDialogHeader>

        <div className="space-y-6">
          {/* Overview Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-base">
              {detailT?.sections.overview ?? "Overview"}
            </h3>

            <div className="space-y-3">
              <DetailRow
                label={detailT?.labels.title ?? "Title"}
                value={trial.title}
              />

              <DetailRow
                label={detailT?.labels.nctId ?? "NCT ID"}
                value={
                  <a
                    href={ctgovUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                  >
                    {trial.nctId}
                    <ExternalLinkIcon className="size-3" aria-hidden />
                  </a>
                }
              />

              <DetailRow
                label={detailT?.labels.status ?? "Status"}
                value={
                  trial.status ??
                  detailT?.labels.notSpecified ??
                  "Not specified"
                }
              />

              {trial.phase ? (
                <DetailRow
                  label={detailT?.labels.phase ?? "Phase"}
                  value={trial.phase}
                />
              ) : null}

              <DetailRow
                label={detailT?.labels.location ?? "Location"}
                value={
                  trial.location ??
                  detailT?.labels.notSpecified ??
                  "Not specified"
                }
              />

              {trial.sponsor ? (
                <DetailRow
                  label={detailT?.labels.sponsor ?? "Sponsor"}
                  value={trial.sponsor}
                />
              ) : null}

              {trial.originHint ? (
                <DetailRow
                  label={detailT?.labels.origin ?? "Matched via"}
                  value={trial.originHint}
                />
              ) : null}

              <DetailRow
                label={detailT?.labels.score ?? "Score"}
                value={`${Math.round(trial.rankingScore)}/100`}
              />

              {trial.matchLevel ? (
                <DetailRow
                  label={detailT?.labels.matchLevel ?? "Match Level"}
                  value={
                    <Badge variant="secondary" className="capitalize">
                      {trial.matchLevel}
                    </Badge>
                  }
                />
              ) : null}

              {trial.matchedAt ? (
                <DetailRow
                  label={detailT?.labels.matchedOn ?? "Matched on"}
                  value={formatRelative(trial.matchedAt)}
                />
              ) : null}
            </div>
          </div>

          <Separator />

          {/* Eligibility Assessment Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-base">
              {detailT?.sections.eligibility ?? "Eligibility Assessment"}
            </h3>

            <DetailRow
              label={detailT?.labels.decision ?? "Decision"}
              value={
                <Badge variant="secondary" className="capitalize">
                  {trial.decision}
                </Badge>
              }
            />

            {trial.rationale ? (
              <DetailRow
                label={detailT?.labels.rationale ?? "Rationale"}
                value={
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {trial.rationale}
                  </p>
                }
              />
            ) : null}
          </div>

          {trial.matchedCriteria.length > 0 ? (
            <>
              <Separator />
              <div className="space-y-4">
                <h3 className="font-semibold text-base">
                  {detailT?.sections.criteria ?? "Matched Criteria"}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {trial.matchedCriteria.map((criterion) => (
                    <Badge key={criterion} variant="outline">
                      {criterion}
                    </Badge>
                  ))}
                </div>
              </div>
            </>
          ) : null}

          {trial.missingInformation.length > 0 ? (
            <>
              <Separator />
              <div className="space-y-4">
                <h3 className="font-semibold text-base">
                  {detailT?.sections.missingInfo ?? "Missing Information"}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {trial.missingInformation.map((info) => (
                    <Badge
                      key={info}
                      variant="outline"
                      className="bg-amber-50 dark:bg-amber-950"
                    >
                      {info}
                    </Badge>
                  ))}
                </div>
              </div>
            </>
          ) : null}

          <Separator />

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="default">
              <a
                href={ctgovUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2"
              >
                <ExternalLinkIcon className="size-4" aria-hidden />
                {detailT?.viewOnCtGov ?? "View on ClinicalTrials.gov"}
              </a>
            </Button>
            <Button variant="ghost" onClick={onClose}>
              {detailT?.close ?? "Close"}
            </Button>
          </div>
        </div>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:gap-4">
      <dt className="font-medium text-muted-foreground text-sm sm:w-36">
        {label}
      </dt>
      <dd className="text-foreground text-sm sm:flex-1">
        {typeof value === "string" ? value : value}
      </dd>
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
