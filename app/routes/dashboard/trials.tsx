import { formatDistance, parseISO } from "date-fns";
import {
  BeakerIcon,
  ClipboardIcon,
  CompassIcon,
  ExternalLinkIcon,
  SparklesIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { data, redirect, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";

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
  getPatientTrialMatches,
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
  const [selectedTrialForDetails, setSelectedTrialForDetails] =
    useState<TrialMatch | null>(null);

  const shareFetcher = useFetcher<{ summary?: string; error?: string }>();
  const matchFetcher = useFetcher<{
    success?: boolean;
    error?: string;
    jobId?: string;
  }>();
  const revalidator = useRevalidator();
  const isMatchSubmitting = matchFetcher.state !== "idle";
  const wasMatchSubmitting = useRef(false);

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

  const handleViewTrialDetails = useCallback((trial: TrialMatch) => {
    setSelectedTrialForDetails(trial);
  }, []);

  const handleCloseTrialDetails = useCallback(() => {
    setSelectedTrialForDetails(null);
  }, []);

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

  return (
    <div className="flex flex-col gap-6">
      {matchingCard}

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
        <TrialCardsGrid
          trials={filteredTrials}
          selectedTrialIds={selectedTrialIds}
          onToggleTrial={handleToggleTrial}
          onViewDetails={handleViewTrialDetails}
          t={t}
        />
      )}

      <TrialDetailDialog
        trial={selectedTrialForDetails}
        open={selectedTrialForDetails !== null}
        onClose={handleCloseTrialDetails}
        t={t}
      />
    </div>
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
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border/60 bg-muted/20 p-4">
      {/* Trial count indicator */}
      <p className="font-medium text-sm">
        {(
          t?.filterBar?.showingTemplate ?? "Showing {count} recruiting trials"
        ).replace("{count}", String(filteredCount))}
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
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {t?.filters?.groups?.all ?? "All"}
              </SelectItem>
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
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {t?.filters?.groups?.all ?? "All"}
              </SelectItem>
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
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {t?.filters?.groups?.all ?? "All"}
              </SelectItem>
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

function TrialCard({
  trial,
  isSelected,
  onToggle,
  onViewDetails,
  t,
}: {
  trial: TrialMatch;
  isSelected: boolean;
  onToggle: () => void;
  onViewDetails: () => void;
  t: ReturnType<typeof useTrialsTranslations>;
}) {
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
            aria-label={`Select ${trial.title}`}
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
          className="w-full text-left"
          onClick={onViewDetails}
        >
          {/* Badges row: Decision, Score, Status */}
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="capitalize">
              {trial.decision}
            </Badge>
            <Badge variant="outline">
              {(t?.filters?.card?.scoreLabel ?? "Score {score}").replace(
                "{score}",
                String(Math.round(trial.rankingScore)),
              )}
            </Badge>
            <Badge variant="default" className="bg-emerald-600 text-emerald-50">
              {trial.status ?? t?.filters?.card?.statusUnknown ?? "Recruiting"}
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
              <div className="flex flex-wrap gap-1.5">
                {trial.matchedCriteria.slice(0, 5).map((criterion) => (
                  <Badge key={criterion} variant="outline" className="text-xs">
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
              <div className="flex flex-wrap gap-1.5">
                {trial.missingInformation.slice(0, 4).map((info) => (
                  <Badge
                    key={info}
                    variant="outline"
                    className="border-amber-200 bg-amber-50 text-amber-800 text-xs dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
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
      </CardContent>
    </Card>
  );
}

function TrialCardsGrid({
  trials,
  selectedTrialIds,
  onToggleTrial,
  onViewDetails,
  t,
}: {
  trials: TrialMatch[];
  selectedTrialIds: Set<string>;
  onToggleTrial: (id: string) => void;
  onViewDetails: (trial: TrialMatch) => void;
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
          t={t}
        />
      ))}
    </div>
  );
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
