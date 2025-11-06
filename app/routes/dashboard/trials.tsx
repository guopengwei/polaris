import { formatDistance, parseISO } from "date-fns";
import {
  BeakerIcon,
  CheckIcon,
  ClipboardIcon,
  CompassIcon,
  FilterIcon,
  FlaskConicalIcon,
  SparklesIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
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
import { Separator } from "~/components/ui/separator";
import { isPatientRole } from "~/lib/constants/roles";
import {
  buildTrialShareSummary,
  computeTrialEligibilityStats,
  getPatientTrialMatches,
  type TrialEligibilityStats,
  type TrialMatch,
} from "~/lib/services/clinical-trials.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";

export const middleware = [requireAuth];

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
};

const ASSISTANT_ROUTE_ID = "routes/dashboard/layout";
const TRIALS_ROUTE = "/dashboard/trials" as const;

const WIZARD_STEPS = [
  {
    id: "eligibility",
    title: "Assess eligibility",
    description: "Review top matches and criteria confidence.",
  },
  {
    id: "filters",
    title: "Filter & shortlist",
    description: "Apply location and readiness filters to refine results.",
  },
  {
    id: "share",
    title: "Share summary",
    description:
      "Generate a briefing you can send to support team members or clinicians.",
  },
] as const;

export const meta: MetaFunction = () => [{ title: "Clinical trial discovery" }];

export const handle = {
  breadcrumb: () => ({
    label: "Trials",
    to: TRIALS_ROUTE,
  }),
};

export async function loader(_: LoaderFunctionArgs) {
  const { user } = requireUser();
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

  return data<LoaderData>({
    trials,
    stats,
    filters: { locations, decisions, statuses },
    patient: {
      name: user.name ?? null,
    },
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const { user } = requireUser();
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const formData = await request.formData();
  const intent = formData.get("_intent");

  if (intent === "share-summary") {
    const selectedIds = formData.getAll("trialId").flatMap((value) =>
      String(value)
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean),
    );

    if (selectedIds.length === 0) {
      return data(
        { error: "Select at least one trial to share." },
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
      return data(
        { error: "We couldn't prepare that summary. Please try again." },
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
  const { trials, stats, filters, patient } = loaderData;
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>(ASSISTANT_ROUTE_ID) ?? null;
  const preferredName =
    layoutData?.profile?.preferredName ?? patient.name ?? "there";

  const [currentStep, setCurrentStep] = useState<TrialStep>("eligibility");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [decisionFilter, setDecisionFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedTrialIds, setSelectedTrialIds] = useState<Set<string>>(() => {
    const top = trials.at(0);
    return new Set(top ? [top.id] : []);
  });
  const [summaryPreview, setSummaryPreview] = useState<string | null>(null);

  const shareFetcher = useFetcher<{ summary?: string; error?: string }>();
  const navigate = useNavigate();

  const filteredTrials = useMemo(() => {
    return trials.filter((trial) => {
      const locationMatches =
        locationFilter === "all" ||
        trial.location?.toLowerCase() === locationFilter.toLowerCase();
      const decisionMatches =
        decisionFilter === "all" ||
        trial.decision?.toLowerCase() === decisionFilter.toLowerCase();
      const statusMatches =
        statusFilter === "all" ||
        trial.status?.toLowerCase() === statusFilter.toLowerCase();
      return locationMatches && decisionMatches && statusMatches;
    });
  }, [trials, locationFilter, decisionFilter, statusFilter]);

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

  useEffect(() => {
    if (shareFetcher.data?.summary) {
      const text = shareFetcher.data.summary;
      setSummaryPreview(text);

      if (navigator.clipboard) {
        navigator.clipboard
          .writeText(text)
          .then(() => {
            toast.success("Summary copied to clipboard.");
          })
          .catch(() => {
            toast.message("Summary ready", {
              description: "Copy manually from the preview below.",
            });
          });
      } else {
        toast.message("Summary ready", {
          description: "Copy manually from the preview below.",
        });
      }
    } else if (shareFetcher.data?.error) {
      toast.error(shareFetcher.data.error);
    }
  }, [shareFetcher.data]);

  if (trials.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <WorkspaceActionCard
          title="No trial recommendations yet"
          description="Once Polaris analyses your records and matches criteria, potential trials will appear here with eligibility details."
          icon={<BeakerIcon className="size-5" aria-hidden />}
          cta={{
            label: "Return to documents",
            to: "/dashboard/documents",
          }}
        />
      </div>
    );
  }

  const selectionCount = selectedTrialIds.size;

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-primary/40 bg-primary/5">
        <CardHeader className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-xl">
            <FlaskConicalIcon className="size-5 text-primary" aria-hidden />
            Clinical trial discovery wizard
          </CardTitle>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {preferredName}, these matches blend Polaris recommendations with
            deep research. Walk through eligibility, apply filters, and create a
            summary you can share confidently.
          </p>
        </CardHeader>
        <CardContent>
          <WizardProgress
            currentStep={currentStep}
            onStepChange={(step) => setCurrentStep(step)}
          />
        </CardContent>
      </Card>

      {currentStep === "eligibility" ? (
        <EligibilityStep
          topTrial={topTrial}
          stats={stats}
          totalTrials={trials.length}
          onNext={() => setCurrentStep("filters")}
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
        />
      ) : null}

      {currentStep === "share" ? (
        <ShareStep
          filteredTrials={filteredTrials}
          selectedTrialIds={selectedTrialIds}
          onToggleTrial={handleToggleTrial}
          onBack={() => setCurrentStep("filters")}
          onPreviewShare={() => {
            if (selectionCount === 0) {
              toast.error("Select at least one trial to include.");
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
        />
      ) : null}
    </div>
  );
}

function WizardProgress({
  currentStep,
  onStepChange,
}: {
  currentStep: TrialStep;
  onStepChange(step: TrialStep): void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-3">
        {WIZARD_STEPS.map((step) => {
          const isActive = currentStep === step.id;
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
                {step.title}
              </span>
              <span className="text-muted-foreground text-xs leading-relaxed">
                {step.description}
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
}: {
  topTrial: TrialMatch | null;
  stats: TrialEligibilityStats;
  totalTrials: number;
  onNext(): void;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <SparklesIcon className="size-5 text-primary" aria-hidden />
            Eligibility overview
          </CardTitle>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Polaris analysed {totalTrials} trials and highlighted the strongest
            matches based on biomarkers, stage, and documented preferences.
          </p>
        </div>
        <Button onClick={onNext} variant="default" className="mt-2 sm:mt-0">
          Continue to filters
        </Button>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[280px,1fr]">
        <div className="flex flex-col items-center gap-4 rounded-xl border border-border/60 bg-muted/40 p-4">
          <ProgressRing
            value={stats.topScore ?? 0}
            label="Top match readiness"
            caption={
              stats.averageScore
                ? `Average cohort score ${stats.averageScore}/100`
                : undefined
            }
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
                    {topTrial.status ?? "Status unknown"}
                  </p>
                </div>
                <Badge variant="secondary" className="capitalize">
                  {topTrial.source === "match"
                    ? "Polaris recommendation"
                    : "Deep research"}
                </Badge>
              </div>

              <Separator className="my-4" />

              <div className="grid gap-3 md:grid-cols-2">
                <EligibilityDetail
                  icon={<CompassIcon className="size-4" aria-hidden />}
                  label="Location"
                  value={topTrial.location ?? "Not specified"}
                />
                <EligibilityDetail
                  icon={<BeakerIcon className="size-4" aria-hidden />}
                  label="Score"
                  value={`${topTrial.rankingScore}/100`}
                />
                <EligibilityDetail
                  icon={<FilterIcon className="size-4" aria-hidden />}
                  label="Matched criteria"
                  value={
                    topTrial.matchedCriteria.length > 0
                      ? topTrial.matchedCriteria.join(", ")
                      : "No criteria listed"
                  }
                />
                <EligibilityDetail
                  icon={<ClipboardIcon className="size-4" aria-hidden />}
                  label="Information still needed"
                  value={
                    topTrial.missingInformation.length > 0
                      ? topTrial.missingInformation.join(", ")
                      : "Nothing outstanding"
                  }
                />
              </div>

              {topTrial.matchedAt ? (
                <p className="mt-4 text-muted-foreground text-xs">
                  Matched {formatRelative(topTrial.matchedAt)}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="rounded-xl border border-border/60 bg-muted/30 p-4 text-sm leading-relaxed">
            <p className="font-medium text-foreground">
              How Polaris scores trials
            </p>
            <p className="mt-1 text-muted-foreground">
              Factors include molecular criteria, stage, prior therapies, and
              geographic fit. Trials flagged as “high readiness” typically
              require only one or two additional data points before you can
              apply.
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
}) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <FilterIcon className="size-5 text-primary" aria-hidden />
            Filter & shortlist
          </CardTitle>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Showing {trials.length} of {rawTrialsCount} matches. Select trials
            you want to include in your shareable summary.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={onSelectAll}>
            Select filtered
          </Button>
          <Button variant="ghost" onClick={onClearSelection}>
            Clear selection
          </Button>
          <Button onClick={onNext}>Continue to share</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap gap-4">
          <FilterGroup label="Location">
            <FilterChip
              label="All"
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

          <FilterGroup label="Decision">
            <FilterChip
              label="All"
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

          <FilterGroup label="Status">
            <FilterChip
              label="All"
              active={activeFilters.status === "all"}
              onClick={() => onFilterChange({ status: "all" })}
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

        <div className="grid gap-4">
          {trials.map((trial) => {
            const isSelected = selectedTrialIds.has(trial.id);
            return (
              <div
                key={trial.id}
                className="flex flex-col gap-4 rounded-xl border border-border/60 bg-background p-5 shadow-sm transition hover:border-primary/40 md:flex-row md:items-start md:justify-between"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-base leading-tight">
                      {trial.title}
                    </h3>
                    <Badge variant="outline" className="capitalize">
                      {trial.source === "match"
                        ? "Recommendation"
                        : "Deep research"}
                    </Badge>
                    {trial.matchLevel ? (
                      <Badge variant="secondary">{trial.matchLevel}</Badge>
                    ) : null}
                  </div>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    NCT {trial.nctId} &middot;{" "}
                    {trial.status ?? "Status unknown"}
                    {trial.phase ? ` &middot; Phase ${trial.phase}` : ""}
                  </p>

                  <div className="flex flex-wrap gap-2 text-muted-foreground text-xs">
                    <Badge variant="secondary" className="capitalize">
                      {trial.decision}
                    </Badge>
                    <Badge variant="outline">
                      {trial.location ?? "Remote"}
                    </Badge>
                    <Badge variant="outline">
                      Score {Math.round(trial.rankingScore)}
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
                </div>

                <div className="flex flex-col items-end gap-3">
                  <Label className="flex items-center gap-2 font-medium text-xs">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggleTrial(trial.id)}
                    />
                    Include in summary
                  </Label>
                  <Button
                    variant={isSelected ? "default" : "outline"}
                    size="sm"
                    onClick={() => onToggleTrial(trial.id)}
                  >
                    {isSelected ? "Selected" : "Add to summary"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {trials.length === 0 ? (
          <div className="rounded-lg border border-border/60 border-dashed p-6 text-center text-muted-foreground text-sm">
            No trials match the current filters. Try broadening the criteria.
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function ShareStep({
  filteredTrials,
  selectedTrialIds,
  summaryPreview,
  shareFetcherState,
  onToggleTrial,
  onBack,
  onPreviewShare,
  onNavigateAssistant,
}: {
  filteredTrials: TrialMatch[];
  selectedTrialIds: Set<string>;
  summaryPreview: string | null;
  shareFetcherState: "idle" | "loading" | "submitting";
  onToggleTrial(trialId: string): void;
  onBack(): void;
  onPreviewShare(): void;
  onNavigateAssistant(): void;
}) {
  const selectionCount = selectedTrialIds.size;
  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ClipboardIcon className="size-5 text-primary" aria-hidden />
            Shareable summary
          </CardTitle>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Select which trials to highlight and generate a clipboard-ready
            briefing for support team members or clinicians.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={onBack}>
            Back
          </Button>
          <Button
            onClick={onPreviewShare}
            disabled={selectionCount === 0 || shareFetcherState !== "idle"}
          >
            {shareFetcherState === "submitting"
              ? "Preparing…"
              : `Copy summary (${selectionCount})`}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="rounded-xl border border-border/70 bg-muted/30 p-4 text-sm leading-relaxed">
          <p className="font-medium text-foreground">Why share summaries?</p>
          <p className="mt-1 text-muted-foreground">
            Polaris bundles trial highlights, readiness scores, and missing
            information so your care team can respond quickly. You can also hand
            this summary to the assistant for tailored next steps.
          </p>
          <Button variant="link" className="px-0" onClick={onNavigateAssistant}>
            Open assistant workspace
          </Button>
        </div>

        <div className="space-y-3">
          <p className="font-medium text-sm">Selected trials</p>
          <div className="grid gap-3">
            {filteredTrials.map((trial) => {
              const isSelected = selectedTrialIds.has(trial.id);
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
                  <div className="space-y-1">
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
                      NCT {trial.nctId} &middot;{" "}
                      {trial.status ?? "Status unknown"}
                    </p>
                    {trial.rationale ? (
                      <p className="text-muted-foreground text-xs leading-relaxed">
                        {trial.rationale}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
          {filteredTrials.length === 0 ? (
            <p className="rounded-lg border border-border/60 border-dashed p-4 text-center text-muted-foreground text-xs">
              Adjust filters to see trials you can include in the summary.
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="font-medium text-sm">Summary preview</p>
            {summaryPreview ? (
              <Badge variant="secondary">Ready to share</Badge>
            ) : null}
          </div>
          <textarea
            readOnly
            value={
              summaryPreview ??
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

function formatRelative(input: string) {
  try {
    return formatDistance(parseISO(input), new Date(), { addSuffix: true });
  } catch {
    return input;
  }
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
